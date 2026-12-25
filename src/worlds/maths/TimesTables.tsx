// src/worlds/maths/TimesTables.tsx — The Times tables screen (Kestrel, mw-g2cslw4): the tables ×0 to ×12 in a list, each solid, learning or locked, and Learn on
// one table. What is open is the grown-up's: a table he has ticked (Grown-ups > Math: Times tables) is open, and the next opens by itself when the newest is
// solid; a table that is not open says what it waits for ("Opens when x3 is solid"). Tries are kept for a table, not a fact (maths-store.ts), so the chips
// (Any, Solid and frontier, Solid only) work on the list of tables, and every row of a table shares its standing. Learn opens on cards, a sitting of two new facts and one big card at a
// time (learn-cards.tsx, mw-r3lxnc9.15); the study chart, the 13 facts of a table with their products, a tap on a row says it out loud (the Governor's decision, 2026-12-03: Learn
// shows the products, and every tutor link lands in Drill), is one tap away, and is what Learn opens on for lit rows, for a table with nothing left to learn and after the day's sittings.
// What a sitting of cards keeps and pays is learn-keep.ts's (mw-r3lxnc9.16).
// "Playground" at the end of the list's heading row is the second door into the playground (docs/times-tables-playground.md), with no miss to earn it.
// The standing of a table is learn-kit/table's (standingOf over the levels levelsOf reads from the keep); nothing new is stored.
// It is the screen of any table family (TableFamilyScreen; docs/kestrel-home.md, One screen for any family): the family's tables, rows, signs and words are its data, its
// progress is read through the lens (family-store.ts), and TimesTables is its binding to the times family. Drill, Fill and Time me take the family too (story family-practice).
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { DEFAULT_EXTENT, type Extent, type Levels } from 'learn-kit/table';
import { sayWord } from '../../audio/speech';
import { useReportScreen } from '../../shell/report-screen';
import { TIMES, type MathsFamily } from '../../learn/maths';
import { emptyMeets, levelsOf, needOf, settle, settled, tableKey, tableOf, type Meets } from '../../learn/table-family';
import { triesSolid } from '../../learn/solid-rule';
import { storageKeep, timingOn, type FamilyPart, type MathsKeep } from './maths-store';
import type { FactStore, FactsKept, TableTimes } from './fact-store';
import { familyFactStore, familyPartOf } from './family-store';
import { FactSquare } from './fact-square';
import { ALL_MY_FACTS_LABEL } from './fact-square-words';
import {
  CHIPS,
  CHIP_LABEL,
  PLAYGROUND_LABEL,
  TIME_ME_LABEL,
  bestWords,
  familyKind,
  familyRule,
  howSolid,
  lowerFirst,
  playgroundFact,
  needLine,
  openTablesIn,
  redRowsOf,
  opensWhen,
  standings,
  stripReading,
  tablesShown,
  timeMeOffered,
} from './times-tables-list';
import { StripKey, TableStrip } from './table-strip';
import { clearPlace, peekPlace, type TimesTablesMode } from './times-tables-place';
import { makeSolidLabel, redRowsLabel } from './solid-round';
import { TableDrill } from './times-table-drill';
import { TableFill } from './times-table-fill';
import { LearnCards, LearnDots } from './learn-cards.tsx';
import { ALL_TODAY_LINE, BACK_TO_CARDS_LABEL, answerOf, cardsOver, dayOf, enoughToday, factsAfter, moreCards, resultOf, startCards, type CardRun, type Knows } from './learn-cards.ts';
import { meetsAfter, sittingKeeper, type KeptSitting } from './learn-keep.ts';
import { changeMeets, storageMeetStore, type MeetStore } from './meet-store';
import { useSittingPaid } from './use-sitting-paid';
import { storageSittingStore, useKeptSittings } from './kept-sitting';
import { useHoldPacks } from '../../features/rewards/hatch-hold';
import { TableTimed } from './times-table-timed';
import { waitingTable } from './family-door';
import type { MathsEarn, SittingStore } from './maths-earnings';
import { Playground, type Fact } from './playground';
import type { LookUp } from './practice-table';

export interface TimesTablesProps {
  /** The child whose place in the tables is shown; needed when no `keep` is given. */
  profileId?: string;
  /** The child's keep; the phone's own (localStorage) when absent. */
  keep?: MathsKeep;
  /** The child's facts and the times of Time me; the phone's own (localStorage) when absent. */
  facts?: FactStore;
  /** The meetings with each fact Learn has taught; the phone's own (localStorage) when absent. */
  meets?: MeetStore;
  /** The clock Time me reads, in ms; performance.now when absent. A test turns its own. */
  clock?: () => number;
  /** Says a line out loud; the one speech engine's English voice when absent. */
  speak?: (text: string) => Promise<void>;
  /** "Make ×4 solid": opens Math aimed at the table (solid-round.ts). No such button when absent. */
  onMakeSolid?: (table: number) => void;
  /** "Math on my red rows (N)": opens Math on a round of the table's look-again and nearly rows (solid-round.ts). No such button when absent. */
  onRedRows?: (table: number) => void;
  /** Says what happened to the rewards (Learn's and Drill's answers, Time me, and a sitting of Learn or a round of Drill, Fill or Time me that ends); the shell's `earn` for the open child. No earning when absent. */
  earn?: MathsEarn;
  onBack?: () => void;
}

const STILL_THERE_LABEL = 'Still there?';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
// the heading's arrow is a narrow glyph, so it is held to the tap target both ways
const TAP_BOTH = { ...TAP, minWidth: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-4 sf-control font-bold active:scale-[0.97] transition-transform';
// the two doors in the list's heading row are in smaller text; on a phone they go under the name together (mw-r3lxnc9.49)
const QUIET_BUTTON = 'px-3 sf-control text-sm font-bold active:scale-[0.97] transition-transform';

/** The times tables' screen: the screen of any family, bound to the times family. */
export function TimesTables(props: TimesTablesProps) {
  return <TableFamilyScreen family={TIMES} {...props} />;
}

export interface TableFamilyScreenProps extends TimesTablesProps {
  /** The table family the screen is of: its tables, rows, signs, words and where its progress is kept. */
  family: MathsFamily;
}

/** Each table's rounds of Time me, by its key. */
type TimesByTable = Record<string, TableTimes>;

/** A family's screen: the list of its tables, and Learn, Drill, Fill, Time me and the square on one (docs/kestrel-home.md, One screen for any family). */
export function TableFamilyScreen({ family, profileId, keep: givenKeep, facts: givenFacts, meets: givenMeets, clock, speak, onMakeSolid, onRedRows, earn, onBack }: TableFamilyScreenProps) {
  const keep = useMemo(() => givenKeep ?? storageKeep(profileId ?? 'learner'), [givenKeep, profileId]);
  const facts = useMemo(() => givenFacts ?? familyFactStore(family, profileId ?? 'learner'), [givenFacts, profileId, family]);
  const meetStore = useMemo(() => givenMeets ?? storageMeetStore(profileId ?? 'learner', family), [givenMeets, profileId, family]);
  // a closed app unmounts nothing: a sitting is kept while the page is hidden, and paid at the next opening
  const sittings = useMemo(() => storageSittingStore(profileId ?? 'learner'), [profileId]);
  useKeptSittings(sittings, earn);
  const rule = familyRule(family);
  // what is kept of Learn's sittings, read with the rest
  const [meets, setMeets] = useState<Meets>(emptyMeets);
  // the table whose facts are owed a check, as it was at the last read: the top of the list says so (mw-r3lxnc9.18, mw-r3lxnc9.49)
  const [waiting, setWaiting] = useState<number>();
  const [levels, setLevels] = useState<Levels | null>(null);
  // the tries of each table, which the need line counts (the levels alone do not hold them)
  const [tries, setTries] = useState<NonNullable<FamilyPart['tableTries']>>({});
  // the marks and held pieces of each table, which its strip draws (a keep from before the path has none: every row new)
  const [paths, setPaths] = useState<NonNullable<FamilyPart['tablePath']>>({});
  // Time me: whether a grown-up has it on, and each table's rounds (its best is shown beside Solid on the list)
  const [timing, setTiming] = useState(true);
  const [times, setTimes] = useState<TimesByTable>({});
  // the square: what he has shown of each fact
  const [records, setRecords] = useState<FactsKept['facts']>({});
  const [extent, setExtent] = useState<Extent>(DEFAULT_EXTENT);
  // A place held for this screen (a tutor's "go" to one table) opens it on Learn, Drill or Fill; a screen opened by hand shows the list.
  const [at, setAt] = useState<{ mode: Exclude<TimesTablesMode, 'list' | 'facts'>; table: number; ring?: string; lit?: number[]; only?: string[]; alone?: boolean } | null>(() => {
    const place = peekPlace(family);
    return place.mode !== 'list' && place.mode !== 'facts' && place.table !== undefined
      ? { mode: place.mode, table: place.table, ...(place.ring ? { ring: place.ring } : {}), ...(place.lit ? { lit: place.lit } : {}) }
      : null;
  });
  // "All my facts": the square of every fact, a screen of its own that Back leaves for the list (a held place of the facts opens it)
  const [square, setSquare] = useState(() => peekPlace(family).mode === 'facts');
  // Practice can take a solid table back to learning (a miss is a try), so the list reads the keep again when it comes back.
  const [reads, setReads] = useState(0);
  // The end of the heading's row, where a sitting of Learn draws its dots.
  const [aside, setAside] = useState<HTMLElement | null>(null);
  // Fill opens the Drill of its missed rows inside itself, and tells this screen so the tutor is told Drilling, not Filling.
  const [missedDrill, setMissedDrill] = useState(false);
  const open = (mode: Exclude<TimesTablesMode, 'list' | 'facts'>) => (table: number) => {
    setMissedDrill(false);
    setAt({ mode, table });
  };

  useEffect(() => {
    let alive = true;
    void Promise.all([keep.load(), facts.load(), meetStore.load()]).then(([kept, all, met]) => {
      if (!alive) return;
      setMeets(met);
      const part = familyPartOf(kept, family);
      const read = levelsOf(family, part, (tableTries) => triesSolid(tableTries, rule));
      setLevels(read);
      // A held place of Time me on a table that does not offer it (not solid, a row to mend, or Time me off) opens the list: no clock is ever shown before accuracy.
      setAt((now) =>
        now?.mode === 'time' && !timeMeOffered(read.get(needOf(family, now.table)) === 'solid', part.tablePath?.[tableKey(family, now.table)] ?? {}, timingOn(kept)) ? null : now,
      );
      setTries(part.tableTries ?? {});
      setPaths(part.tablePath ?? {});
      setTiming(timingOn(kept));
      setTimes(all.times);
      setRecords(all.facts);
      setWaiting(waitingTable(family, { open: openTablesIn(read, family), paths: part.tablePath ?? {}, records: all.facts, meets: met }, Date.now()));
    });
    return () => {
      alive = false;
    };
  }, [keep, facts, meetStore, reads, family, rule]);

  // The place is taken once: it is let go as the screen is drawn (peeked above, so a render drawn twice reads it twice).
  useEffect(() => {
    clearPlace();
  }, []);

  // what the tutor is told never holds a product
  const doing = { learn: 'Studying', drill: 'Drilling', fill: 'Filling', time: 'Timing himself on' } as const;
  const mode = at?.mode === 'fill' && missedDrill ? 'drill' : at?.mode;
  useReportScreen(
    family.words.name,
    at === null || mode === undefined
      ? [square ? 'Looking at all his facts' : `Choosing a ${familyKind(family)} table`]
      : [`${doing[mode]} ${lowerFirst(family.words.table(at.table))}`],
  );

  const sayIt = speak ?? ((text: string) => sayWord(text, 'en'));
  const leave = () => {
    setMissedDrill(false);
    setSquare(false);
    setAt(null);
    setReads((n) => n + 1);
  };
  // Learn writes after it is left as well as at its end: what it wrote is read again
  const readAgain = useCallback(() => setReads((n) => n + 1), []);
  const filling = levels !== null && at?.mode === 'fill';
  const back = () => (at === null && !square ? onBack?.() : leave());
  const listed = at === null && !square;
  // what is left to solid, over everything on one table but Learn's cards, which hold few words
  const need = at !== null && (
    <p className="text-sf-muted text-sm mb-3" data-testid="table-need">
      {levels?.get(needOf(family, at.table)) === 'solid' ? 'Solid' : needLine(tries[tableKey(family, at.table)] ?? [], rule)}
    </p>
  );

  return (
    <div className={`min-h-screen bg-sf-bg p-4 ${filling ? 'h-full flex flex-col' : ''}`}>
      {/* Fill takes the screen's height: its rows scroll in a box of their own above the tray (mw-g2cslw4.62) */}
      <div className={`max-w-lg mx-auto ${filling ? 'w-full flex-1 min-h-0 flex flex-col' : ''}`}>
        <div className={`flex items-center gap-x-2 mb-4 ${listed ? 'flex-wrap' : ''}`}>
          <button onClick={back} style={TAP_BOTH} className="px-3 -ml-3 rounded-lg text-sf-muted hover:text-sf-secondary" aria-label="Go back">
            &larr;
          </button>
          <h1 className={`text-sf-heading text-xl font-bold ${listed ? 'whitespace-nowrap' : ''}`}>{at !== null ? family.words.table(at.table) : square ? ALL_MY_FACTS_LABEL : family.words.name}</h1>
          {at?.mode === 'learn' && <div ref={setAside} className="ml-auto" />}
          {/* the second door and the square's: always on the list, in the heading's row (a strip above the screen would make the Shell's box scroll), and nowhere else */}
          {listed && levels !== null && (
            <>
              {/* on a phone the row is too narrow for the name and both doors: they start a line of their own */}
              <span aria-hidden="true" className="basis-full sm:hidden" />
              {/* the playground is the picture of a family that has one: none, no door */}
              {family.picture === 'array' && (
                <PlaygroundDoor
                  fact={playgroundFact(levels, family)}
                  openTables={openTablesIn(levels, family)}
                  onLookUp={(place) => {
                    setMissedDrill(false);
                    setAt({ mode: 'learn', table: place.table, lit: [place.row] });
                  }}
                />
              )}
              <button type="button" onClick={() => setSquare(true)} style={TAP} className={`${QUIET_BUTTON} ${family.picture === 'array' ? '' : 'ml-auto '}border border-sf-border bg-sf-surface text-sf-text`}>
                {ALL_MY_FACTS_LABEL}
              </button>
            </>
          )}
        </div>

        {levels === null && <p className="text-sf-muted">One moment...</p>}

        {levels !== null && at === null && square && (
          <FactSquare
            family={family}
            facts={records}
            openTables={openTablesIn(levels, family)}
            onLook={(place) => {
              setSquare(false);
              setAt({ mode: 'drill', table: place.table, ring: place.ring });
            }}
          />
        )}
        {levels !== null && at === null && !square && (
          <TableList
            family={family}
            rule={rule}
            levels={levels}
            tries={tries}
            paths={paths}
            extent={extent}
            onExtent={setExtent}
            onLearn={open('learn')}
            onDrill={open('drill')}
            onFill={open('fill')}
            onTime={open('time')}
            timing={timing}
            times={times}
            onMakeSolid={onMakeSolid}
            onRedRows={onRedRows}
            waiting={waiting}
          />
        )}
        {levels !== null && at?.mode !== 'learn' && need}
        {levels !== null && at?.mode === 'learn' && (
          <Learn
            family={family}
            table={at.table}
            paths={paths}
            records={records}
            levels={levels}
            lit={at.lit}
            need={need}
            speak={speak}
            aside={aside}
            onDone={leave}
            keep={keep}
            facts={facts}
            meetStore={meetStore}
            meets={meets}
            earn={earn}
            sittings={sittings}
            onKept={readAgain}
          />
        )}
        {levels !== null && at?.mode === 'drill' && <TableDrill key={at.only?.join() ?? 'all'} family={family} table={at.table} keep={keep} ringed={at.ring} only={at.only} alone={at.alone} facts={facts} earn={earn} sittings={sittings} onDone={leave} />}
        {levels !== null && at?.mode === 'time' && (
          <TableTimed
            family={family}
            table={at.table}
            keep={keep}
            facts={facts}
            clock={clock}
            speak={sayIt}
            earn={earn}
            sittings={sittings}
            onDrillMissed={(rows, unasked) => setAt({ mode: 'drill', table: at.table, only: rows, alone: unasked })}
            onDone={leave}
          />
        )}
        {levels !== null && at?.mode === 'fill' && <TableFill family={family} table={at.table} keep={keep} facts={facts} earn={earn} sittings={sittings} onDone={leave} onDrilling={setMissedDrill} />}
      </div>
    </div>
  );
}

/** "Playground": the button and the playground it opens, drawn into the page's body (as VisualizeIt does). It writes nothing and asks nothing. */
function PlaygroundDoor({ fact, openTables, onLookUp }: { fact: Fact; openTables: readonly number[]; onLookUp: (place: LookUp) => void }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  // the playground has shut itself before it was taken out; the focus goes back to the button
  useEffect(() => {
    if (wasOpen.current && !open) button.current?.focus();
    wasOpen.current = open;
  }, [open]);
  return (
    <>
      <button ref={button} type="button" onClick={() => setOpen(true)} style={TAP} className={`${QUIET_BUTTON} ml-auto border border-sf-border bg-sf-surface text-sf-text`}>
        {PLAYGROUND_LABEL}
      </button>
      {open &&
        createPortal(
          <Playground
            fact={fact}
            onClose={() => setOpen(false)}
            openTables={openTables}
            onLookUp={(place) => {
              setOpen(false);
              onLookUp(place);
            }}
          />,
          document.body,
        )}
    </>
  );
}

interface TableListProps {
  family: MathsFamily;
  rule: ReturnType<typeof familyRule>;
  levels: Levels;
  tries: NonNullable<FamilyPart['tableTries']>;
  paths: NonNullable<FamilyPart['tablePath']>;
  extent: Extent;
  onExtent: (extent: Extent) => void;
  onLearn: (table: number) => void;
  onDrill: (table: number) => void;
  onFill: (table: number) => void;
  onTime: (table: number) => void;
  timing: boolean;
  times: TimesByTable;
  onMakeSolid?: (table: number) => void;
  onRedRows?: (table: number) => void;
  /** The table whose facts are owed a check: the list's top line names it and has "Still there?", which opens Learn on it. */
  waiting?: number;
}

function TableList({ family, rule, levels, tries, paths, extent, onExtent, onLearn, onDrill, onFill, onTime, timing, times, onMakeSolid, onRedRows, waiting }: TableListProps) {
  const standing = standings(levels, extent, family);
  const shown = tablesShown(standing, extent, family);
  const noneOpen = [...standing.keys()].every((table) => levels.get(needOf(family, table)) === 'notYet');
  return (
    <div className="flex flex-col gap-4">
      {/* a check is waiting: the one door to it, so first on the list and in view whichever table owes it (mw-r3lxnc9.49) */}
      {waiting !== undefined && (
        <div data-testid="still-there-line" className="flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-sf-surface border border-sf-border">
          <span className="text-sf-heading font-bold text-lg">{family.words.short(waiting)}</span>
          <button type="button" onClick={() => onLearn(waiting)} aria-label={`${STILL_THERE_LABEL} on the ${family.words.short(waiting)} table`} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
            {STILL_THERE_LABEL}
          </button>
        </div>
      )}

      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            aria-pressed={chip === extent}
            onClick={() => onExtent(chip)}
            style={TAP}
            className={`${BUTTON} border border-sf-border ${chip === extent ? 'bg-sf-primary text-sf-primary-text' : 'bg-sf-surface text-sf-text'}`}
          >
            {CHIP_LABEL[chip]}
          </button>
        ))}
      </div>

      <StripKey />

      {noneOpen && <p className="text-sf-muted text-sm">No table is open yet. A grown-up can open one in Grown-ups.</p>}
      {shown.length === 0 && (
        <p role="status" className="text-sf-text">
          No table is solid yet. {howSolid(rule)}
        </p>
      )}

      <ul aria-label={family.words.name} className="flex flex-col gap-2">
        {shown.map((table) => {
          const open = standing.get(table) === 'open';
          const solid = levels.get(needOf(family, table)) === 'solid';
          const key = tableKey(family, table);
          const path = paths[key] ?? {};
          const short = family.words.short(table);
          const best = times[key]?.best;
          return (
            <li key={table} data-testid={`table-${table}`} className="flex flex-col gap-2 px-4 py-2 rounded-xl bg-sf-surface border border-sf-border">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-sf-heading font-bold text-lg">{short}</span>
                  {open ? (
                    <>
                      <span className="text-sf-text text-sm">
                        {solid ? 'Solid' : 'Learning'}
                        {/* his best, beside Solid: only while Time me is on and the table has been timed */}
                        {solid && timing && best && ` · ${bestWords(best)}`}
                      </span>
                    </>
                  ) : (
                    <span className="text-sf-muted text-sm">
                      {standing.get(table) === 'notYet' ? 'Not yet' : 'Locked'}
                      {': '}
                      {opensWhen(table, levels, family)}
                    </span>
                  )}
                </div>
                {open && (
                  <div className="flex flex-wrap justify-end gap-2">
                    {(
                      [
                        ['Learn', onLearn],
                        ['Drill', onDrill],
                        ['Fill', onFill],
                      ] as const
                    ).map(([word, go]) => (
                      <button
                        key={word}
                        type="button"
                        onClick={() => go(table)}
                        aria-label={`${word} the ${short} table`}
                        style={TAP}
                        className={`${BUTTON} ${word === 'Learn' ? 'bg-sf-primary text-sf-primary-text' : 'bg-sf-surface border border-sf-border text-sf-text'}`}
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {open && (
                <>
                  <TableStrip family={family} table={table} path={path} tries={tries[key] ?? []} rule={rule} />
                  <span data-testid="table-words" className="text-sf-muted text-sm">
                    {stripReading(table, path, tries[key] ?? [], rule, family).words}
                  </span>
                  {/* Time me: a quiet button on a table that is solid with no row to mend, while a grown-up has it on */}
                  {timeMeOffered(solid, path, timing) && (
                    <button type="button" onClick={() => onTime(table)} aria-label={`${TIME_ME_LABEL} on the ${short} table`} style={TAP} className={`${BUTTON} self-start border border-sf-border bg-sf-surface text-sf-text`}>
                      {TIME_ME_LABEL}
                    </button>
                  )}
                  {/* Math on my red rows: on every open table with a row marked look again or nearly, solid or not; N is the facts it asks */}
                  {onRedRows && redRowsOf(path, family).length > 0 && (
                    <button type="button" onClick={() => onRedRows(table)} style={TAP} className={`${BUTTON} self-start border border-sf-border bg-sf-surface text-sf-text`}>
                      {redRowsLabel(redRowsOf(path, family).length)}
                    </button>
                  )}
                  {/* the aimed round: a quiet button on every open table that is not solid */}
                  {!solid && onMakeSolid && (
                    <button type="button" onClick={() => onMakeSolid(table)} style={TAP} className={`${BUTTON} self-start border border-sf-border bg-sf-surface text-sf-text`}>
                      {makeSolidLabel(table)}
                    </button>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface LearnProps {
  family: MathsFamily;
  table: number;
  /** Every table's marks: the cards are of the rows with none, or to be looked at again, on the table or on the fact's other one. */
  paths: NonNullable<FamilyPart['tablePath']>;
  /** What he has shown of each fact, and each table's level: the cards are of facts he does not know. */
  records: FactsKept['facts'];
  levels: Levels;
  lit?: readonly number[];
  /** The line over the chart: what is left to solid. */
  need: ReactNode;
  speak?: (text: string) => Promise<void>;
  /** The end of the heading's row, where the sitting's dots are drawn; null until it is there. */
  aside: HTMLElement | null;
  onDone: () => void;
  /** Where the sitting is kept: the keep its marks are in, the facts, and the meetings, as they were read and where they are written. */
  keep: MathsKeep;
  facts: FactStore;
  meetStore: MeetStore;
  meets: Meets;
  earn?: MathsEarn;
  /** Where the sitting's count is kept while the page is hidden. */
  sittings: SittingStore;
  /** A sitting has been written. */
  onKept: () => void;
}

/**
 * Learn: a sitting of facts still to learn, and the whole table one tap away. Lit rows, a table with none left to learn, or the day's sittings already had, open on the whole table.
 * A sitting is kept and paid when it ends and when he leaves it in the middle; a page hidden or closed in the middle keeps its meetings and its count, paid at the next opening (learn-keep.ts).
 */
function Learn({ family, table, paths, records, levels, lit = [], need, speak, aside, onDone, keep, facts, meetStore, meets: keptMeets, earn: givenEarn, sittings, onKept }: LearnProps) {
  const open = openTablesIn(levels, family);
  const { earn, paid } = useSittingPaid(givenEarn);
  // the time of the last sitting's end, or of the opening
  const [now, setNow] = useState(() => Date.now());
  // what another screen has seen since a sitting settles its check, so that he is not asked twice (mw-r3lxnc9.17)
  const [opening] = useState(() => ({ records, at: now }));
  const settleAt = useCallback((kept: Meets) => settle(kept, opening.records, opening.at, dayOf), [opening]);
  useEffect(() => {
    void changeMeets(meetStore, settleAt);
  }, [meetStore, settleAt]);
  // the meetings as this screen will have written them, so that the end and "More facts" know them at once
  const [meets, setMeets] = useState(() => settleAt(keptMeets));
  const tableMarks = Object.fromEntries(Object.entries(paths).map(([key, path]) => [key, path.rows]));
  const knows: Knows = { table, marks: tableMarks[tableKey(family, table)] ?? {}, tableMarks, records, solid: family.tables.filter((t) => levels.get(needOf(family, t)) === 'solid'), open, meets };
  const [run, setRun] = useState<CardRun | null>(() => (lit.length > 0 ? null : startCards(family, knows, now)));
  const [keeper] = useState(() => sittingKeeper({ family, table, open, keep, facts, meets: meetStore, earn, sittings }));
  // a look at the whole table keeps his place in the cards
  const [whole, setWhole] = useState(false);
  const sayIt = useMemo(() => speak ?? ((text: string) => sayWord(text, 'en')), [speak]);
  const enough = enoughToday(meets, now);
  useHoldPacks(run !== null && !cardsOver(run));

  const over = useCallback(
    (result: KeptSitting, at: number, checked: number) => {
      const answered = checked > 0 || result.facts.length > 0 || result.known.length > 0;
      void keeper.over(result, at).then(answered ? onKept : undefined);
    },
    [keeper, onKept],
  );
  const move = (next: CardRun) => {
    if (run === null) return;
    const at = Date.now();
    const answer = answerOf(run, next);
    if (answer?.owed) {
      keeper.checked(answer, at);
      setMeets((kept) => settled(kept, answer.fact, answer.right));
    } else if (answer) keeper.answered(answer, at);
    setRun(next);
    if (cardsOver(run) || !cardsOver(next)) return;
    const result = resultOf(next);
    setMeets((kept) => meetsAfter(kept, family, result, at));
    setNow(at);
    over(result, at, next.checked?.length ?? 0);
  };
  // left in the middle: what he did is kept as it stands
  const standing = useRef(run);
  useEffect(() => {
    standing.current = run;
  });
  useEffect(
    () => () => {
      const last = standing.current;
      if (last && !cardsOver(last)) over({ ...resultOf(last), left: true }, Date.now(), last.checked?.length ?? 0);
    },
    [over],
  );
  // a phone that closes or kills the app unmounts nothing: the sitting is kept as it stands when the page is hidden (mw-r3lxnc9.39, mw-r3lxnc9.51)
  useEffect(() => {
    const onHide = () => {
      const last = standing.current;
      if (last && !cardsOver(last)) keeper.hidden({ ...resultOf(last), left: true }, Date.now());
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') onHide();
      else keeper.shown();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
    };
  }, [keeper]);

  if (run === null || whole) {
    return (
      <>
        {need}
        {run !== null && (
          <button type="button" onClick={() => setWhole(false)} style={TAP} className={`${BUTTON} mb-3 border border-sf-border bg-sf-surface text-sf-text`}>
            {BACK_TO_CARDS_LABEL}
          </button>
        )}
        {run === null && lit.length === 0 && enough && <p className="text-sf-text mb-3">{ALL_TODAY_LINE}</p>}
        <WholeTable family={family} table={table} lit={lit} sayIt={sayIt} />
      </>
    );
  }
  return (
    <>
      {aside && createPortal(<LearnDots run={run} />, aside)}
      <LearnCards
        family={family}
        table={table}
        open={open}
        run={run}
        onRun={move}
        speak={sayIt}
        more={factsAfter(family, knows, run, now).length > 0}
        onMore={() => setRun(moreCards(family, knows, run, Date.now()))}
        enough={enough}
        paid={paid}
        onWholeTable={() => setWhole(true)}
        onDone={onDone}
      />
    </>
  );
}

/**
 * The whole table: its rows as the family writes them, with their answers. The `lit` rows (a row is its number in the family's rows: for times the number a table is multiplied
 * by) are marked and the first is brought into view; the rest stay in place, plain. A tap says the row in the family's words.
 */
function WholeTable({ family, table, lit, sayIt }: { family: MathsFamily; table: number; lit: readonly number[]; sayIt: (text: string) => Promise<void> }) {
  const rows = useMemo(() => tableOf(family, table).rows, [family, table]);
  const first = useRef<HTMLLIElement>(null);
  const firstLit = rows.findIndex((_, a) => lit.includes(family.rows[a]));
  useEffect(() => {
    first.current?.scrollIntoView?.({ block: 'center' });
  }, [table, firstLit]);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sf-muted text-sm">Tap a row to hear it.</p>
      <ul aria-label={family.words.table(table)} className="flex flex-col gap-2">
        {rows.map((row, a) => {
          const product = row.cells[0].form;
          const marked = lit.includes(family.rows[a]);
          return (
            <li key={row.label} ref={a === firstLit ? first : undefined} data-lit={marked ? 'true' : undefined} className="scroll-my-4">
              <button
                type="button"
                onClick={() => void sayIt(family.words.said(table, family.rows[a]))}
                aria-current={marked ? 'true' : undefined}
                style={TAP}
                className={`w-full flex items-center justify-between gap-3 px-4 rounded-xl bg-sf-surface text-sf-text active:scale-[0.99] transition-transform ${
                  marked ? 'border-2 border-sf-primary' : 'border border-sf-border'
                }`}
              >
                <span className="text-lg font-bold">{row.label}</span>
                <span className="text-lg">= {product}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
