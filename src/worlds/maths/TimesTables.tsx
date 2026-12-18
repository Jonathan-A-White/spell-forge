// src/worlds/maths/TimesTables.tsx — The Times tables screen (Kestrel, mw-g2cslw4): the tables ×0 to ×12 in a list, each solid, learning or locked, and Learn on
// one table. What is open is the grown-up's: a table he has ticked (Grown-ups > Math: Times tables) is open, and the next opens by itself when the newest is
// solid; a table that is not open says what it waits for ("Opens when x3 is solid"). Tries are kept for a table, not a fact (maths-store.ts), so the chips
// (Any, Solid and frontier, Solid only) work on the list of tables, and every row of a table shares its standing. Learn is a study chart: the 13 facts of a
// table with their products, and a tap on a row says it out loud (the Governor's decision, 2026-12-03: Learn shows the products, and every tutor link lands in
// Drill). "Playground" at the end of the list's heading row is the second door into the playground (docs/times-tables-playground.md), with no miss to earn it.
// The standing of a table is learn-kit/table's (standingOf over the levels tableLevels reads from the keep); nothing new is stored.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DEFAULT_EXTENT, type Extent, type Levels } from 'learn-kit/table';
import { sayWord } from '../../audio/speech';
import { useReportScreen } from '../../shell/report-screen';
import { tableLevels, tableNeed, timesTable } from '../../learn/maths';
import { storageKeep, timingOn, type MathsKeep, type MathsKept } from './maths-store';
import { storageFactStore, type FactStore, type FactsKept } from './fact-store';
import { FactSquare } from './fact-square';
import { ALL_MY_FACTS_LABEL } from './fact-square-words';
import {
  CHIPS,
  CHIP_LABEL,
  TIMES_TABLES_SCREEN_NAME,
  PLAYGROUND_LABEL,
  TIME_ME_LABEL,
  bestWords,
  howSolid,
  playgroundFact,
  needLine,
  redRowsOf,
  opensWhen,
  say,
  standings,
  stripReading,
  tablesShown,
  timeMeOffered,
  timesTablesRule,
} from './times-tables-list';
import { StripKey, TableStrip } from './table-strip';
import { clearPlace, peekPlace, type TimesTablesMode } from './times-tables-place';
import { makeSolidLabel, redRowsLabel } from './solid-round';
import { TableDrill } from './times-table-drill';
import { TableFill } from './times-table-fill';
import { TableTimed } from './times-table-timed';
import type { MathsEarn } from './maths-earnings';
import { Playground, type Fact } from './playground';
import { openTablesOf, type LookUp } from './practice-table';

export interface TimesTablesProps {
  /** The child whose place in the tables is shown; needed when no `keep` is given. */
  profileId?: string;
  /** The child's keep; the phone's own (localStorage) when absent. */
  keep?: MathsKeep;
  /** The child's facts and the times of Time me; the phone's own (localStorage) when absent. */
  facts?: FactStore;
  /** The clock Time me reads, in ms; performance.now when absent. A test turns its own. */
  clock?: () => number;
  /** Says a line out loud; the one speech engine's English voice when absent. */
  speak?: (text: string) => Promise<void>;
  /** "Make ×4 solid": opens Math aimed at the table (solid-round.ts). No such button when absent. */
  onMakeSolid?: (table: number) => void;
  /** "Math on my red rows (N)": opens Math on a round of the table's look-again and nearly rows (solid-round.ts). No such button when absent. */
  onRedRows?: (table: number) => void;
  /** Says what happened to the rewards (Drill's first answers, Time me, and a round of Drill, Fill or Time me that ends); the shell's `earn` for the open child. No earning when absent. */
  earn?: MathsEarn;
  onBack?: () => void;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-4 sf-control font-bold active:scale-[0.97] transition-transform';
// the two doors in the list's heading row are smaller, so that the name and both fit one line at a phone's width
const QUIET_BUTTON = 'px-3 sf-control text-sm font-bold active:scale-[0.97] transition-transform';

export function TimesTables({ profileId, keep: givenKeep, facts: givenFacts, clock, speak, onMakeSolid, onRedRows, earn, onBack }: TimesTablesProps) {
  const keep = useMemo(() => givenKeep ?? storageKeep(profileId ?? 'learner'), [givenKeep, profileId]);
  const facts = useMemo(() => givenFacts ?? storageFactStore(profileId ?? 'learner'), [givenFacts, profileId]);
  const [levels, setLevels] = useState<Levels | null>(null);
  // the tries of each table, which the need line counts (the levels alone do not hold them)
  const [tries, setTries] = useState<NonNullable<MathsKept['tableTries']>>({});
  // the marks and held pieces of each table, which its strip draws (a keep from before the path has none: every row new)
  const [paths, setPaths] = useState<NonNullable<MathsKept['tablePath']>>({});
  // Time me: whether a grown-up has it on, and each table's rounds (its best is shown beside Solid on the list)
  const [timing, setTiming] = useState(true);
  const [times, setTimes] = useState<FactsKept['times']>({});
  // the square: what he has shown of each fact
  const [records, setRecords] = useState<FactsKept['facts']>({});
  const [extent, setExtent] = useState<Extent>(DEFAULT_EXTENT);
  // A place held for this screen (a tutor's "go" to one table) opens it on Learn, Drill or Fill; a screen opened by hand shows the list.
  const [at, setAt] = useState<{ mode: Exclude<TimesTablesMode, 'list' | 'facts'>; table: number; ring?: string; lit?: number[]; only?: string[] } | null>(() => {
    const place = peekPlace();
    return place.mode !== 'list' && place.mode !== 'facts' && place.table !== undefined
      ? { mode: place.mode, table: place.table, ...(place.ring ? { ring: place.ring } : {}), ...(place.lit ? { lit: place.lit } : {}) }
      : null;
  });
  // "All my facts": the square of every fact, a screen of its own that Back leaves for the list (a held place of the facts opens it)
  const [square, setSquare] = useState(() => peekPlace().mode === 'facts');
  // Practice can take a solid table back to learning (a miss is a try), so the list reads the keep again when it comes back.
  const [reads, setReads] = useState(0);
  // Fill opens the Drill of its missed rows inside itself, and tells this screen so the tutor is told Drilling, not Filling.
  const [missedDrill, setMissedDrill] = useState(false);
  const open = (mode: Exclude<TimesTablesMode, 'list' | 'facts'>) => (table: number) => {
    setMissedDrill(false);
    setAt({ mode, table });
  };

  useEffect(() => {
    let alive = true;
    void Promise.all([keep.load(), facts.load()]).then(([kept, all]) => {
      if (!alive) return;
      const read = tableLevels(kept);
      setLevels(read);
      // A held place of Time me on a table that does not offer it (not solid, a row to mend, or Time me off) opens the list: no clock is ever shown before accuracy.
      setAt((now) =>
        now?.mode === 'time' && !timeMeOffered(read.get(tableNeed(now.table)) === 'solid', kept.tablePath?.[String(now.table)] ?? {}, timingOn(kept)) ? null : now,
      );
      setTries(kept.tableTries ?? {});
      setPaths(kept.tablePath ?? {});
      setTiming(timingOn(kept));
      setTimes(all.times);
      setRecords(all.facts);
    });
    return () => {
      alive = false;
    };
  }, [keep, facts, reads]);

  // The place is taken once: it is let go as the screen is drawn (peeked above, so a render drawn twice reads it twice).
  useEffect(() => {
    clearPlace();
  }, []);

  // what the tutor is told never holds a product
  const doing = { learn: 'Studying the', drill: 'Drilling the', fill: 'Filling the', time: 'Timing himself on the' } as const;
  const mode = at?.mode === 'fill' && missedDrill ? 'drill' : at?.mode;
  useReportScreen(
    TIMES_TABLES_SCREEN_NAME,
    at === null || mode === undefined ? [square ? 'Looking at all his facts' : 'Choosing a times table'] : [`${doing[mode]} ${at.table} times table`],
  );

  const sayIt = speak ?? ((text: string) => sayWord(text, 'en'));
  const leave = () => {
    setMissedDrill(false);
    setSquare(false);
    setAt(null);
    setReads((n) => n + 1);
  };
  const filling = levels !== null && at?.mode === 'fill';
  const back = () => (at === null && !square ? onBack?.() : leave());

  return (
    <div className={`min-h-screen bg-sf-bg p-4 ${filling ? 'h-full flex flex-col' : ''}`}>
      {/* Fill takes the screen's height: its rows scroll in a box of their own above the tray (mw-g2cslw4.62) */}
      <div className={`max-w-lg mx-auto ${filling ? 'w-full flex-1 min-h-0 flex flex-col' : ''}`}>
        <div className="flex items-center gap-2 mb-4">
          <button onClick={back} style={TAP} className="px-3 -ml-3 rounded-lg text-sf-muted hover:text-sf-secondary" aria-label="Go back">
            &larr;
          </button>
          <h1 className="text-sf-heading text-xl font-bold">{at !== null ? `The ${at.table} times table` : square ? ALL_MY_FACTS_LABEL : TIMES_TABLES_SCREEN_NAME}</h1>
          {/* the second door and the square's: always on the list, in the heading's row (a strip above the screen would make the Shell's box scroll), and nowhere else */}
          {at === null && !square && levels !== null && (
            <>
              <PlaygroundDoor
                fact={playgroundFact(levels)}
                openTables={openTablesOf(levels)}
                onLookUp={(place) => {
                  setMissedDrill(false);
                  setAt({ mode: 'learn', table: place.table, lit: [place.row] });
                }}
              />
              <button type="button" onClick={() => setSquare(true)} style={TAP} className={`${QUIET_BUTTON} border border-sf-border bg-sf-surface text-sf-text`}>
                {ALL_MY_FACTS_LABEL}
              </button>
            </>
          )}
        </div>

        {levels === null && <p className="text-sf-muted">One moment...</p>}

        {levels !== null && at === null && square && (
          <FactSquare
            facts={records}
            openTables={openTablesOf(levels)}
            onLook={(place) => {
              setSquare(false);
              setAt({ mode: 'drill', table: place.table, ring: place.ring });
            }}
          />
        )}
        {levels !== null && at === null && !square && (
          <TableList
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
          />
        )}
        {levels !== null && at !== null && (
          <p className="text-sf-muted text-sm mb-3" data-testid="table-need">
            {levels.get(tableNeed(at.table)) === 'solid' ? 'Solid' : needLine(tries[String(at.table)] ?? [])}
          </p>
        )}
        {levels !== null && at?.mode === 'learn' && <Learn table={at.table} lit={at.lit} speak={speak} />}
        {levels !== null && at?.mode === 'drill' && <TableDrill key={at.only?.join() ?? 'all'} table={at.table} keep={keep} ringed={at.ring} only={at.only} facts={facts} earn={earn} onDone={leave} />}
        {levels !== null && at?.mode === 'time' && (
          <TableTimed
            table={at.table}
            keep={keep}
            facts={facts}
            clock={clock}
            speak={sayIt}
            earn={earn}
            onDrillMissed={(rows) => setAt({ mode: 'drill', table: at.table, only: rows })}
            onDone={leave}
          />
        )}
        {levels !== null && at?.mode === 'fill' && <TableFill table={at.table} keep={keep} facts={facts} earn={earn} onDone={leave} onDrilling={setMissedDrill} />}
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
  levels: Levels;
  tries: NonNullable<MathsKept['tableTries']>;
  paths: NonNullable<MathsKept['tablePath']>;
  extent: Extent;
  onExtent: (extent: Extent) => void;
  onLearn: (table: number) => void;
  onDrill: (table: number) => void;
  onFill: (table: number) => void;
  onTime: (table: number) => void;
  timing: boolean;
  times: FactsKept['times'];
  onMakeSolid?: (table: number) => void;
  onRedRows?: (table: number) => void;
}

function TableList({ levels, tries, paths, extent, onExtent, onLearn, onDrill, onFill, onTime, timing, times, onMakeSolid, onRedRows }: TableListProps) {
  const standing = standings(levels, extent);
  const shown = tablesShown(standing, extent);
  const noneOpen = [...standing.keys()].every((table) => levels.get(tableNeed(table)) === 'notYet');
  const rule = timesTablesRule();
  return (
    <div className="flex flex-col gap-4">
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
          No table is solid yet. {howSolid()}
        </p>
      )}

      <ul aria-label="Times tables" className="flex flex-col gap-2">
        {shown.map((table) => {
          const open = standing.get(table) === 'open';
          const solid = levels.get(tableNeed(table)) === 'solid';
          const best = times[String(table)]?.best;
          return (
            <li key={table} data-testid={`table-${table}`} className="flex flex-col gap-2 px-4 py-2 rounded-xl bg-sf-surface border border-sf-border">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-sf-heading font-bold text-lg">×{table}</span>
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
                      {opensWhen(table, levels)}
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
                        aria-label={`${word} the ×${table} table`}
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
                  <TableStrip table={table} path={paths[String(table)] ?? {}} tries={tries[String(table)] ?? []} rule={rule} />
                  <span data-testid="table-words" className="text-sf-muted text-sm">
                    {stripReading(table, paths[String(table)] ?? {}, tries[String(table)] ?? [], rule).words}
                  </span>
                  {/* Time me: a quiet button on a table that is solid with no row to mend, while a grown-up has it on */}
                  {timeMeOffered(solid, paths[String(table)] ?? {}, timing) && (
                    <button type="button" onClick={() => onTime(table)} aria-label={`${TIME_ME_LABEL} on the ×${table} table`} style={TAP} className={`${BUTTON} self-start border border-sf-border bg-sf-surface text-sf-text`}>
                      {TIME_ME_LABEL}
                    </button>
                  )}
                  {/* Math on my red rows: on every open table with a row marked look again or nearly, solid or not; N is the facts it asks */}
                  {onRedRows && redRowsOf(paths[String(table)] ?? {}).length > 0 && (
                    <button type="button" onClick={() => onRedRows(table)} style={TAP} className={`${BUTTON} self-start border border-sf-border bg-sf-surface text-sf-text`}>
                      {redRowsLabel(redRowsOf(paths[String(table)] ?? {}).length)}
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

/** Learn: the 13 rows of a table with their products. The `lit` rows (a row is the number its table is multiplied by) are marked and the first is brought into view; the rest stay in place, plain. */
function Learn({ table, lit = [], speak }: { table: number; lit?: readonly number[]; speak?: (text: string) => Promise<void> }) {
  const rows = useMemo(() => timesTable(table).rows, [table]);
  const sayIt = speak ?? ((text: string) => sayWord(text, 'en'));
  const first = useRef<HTMLLIElement>(null);
  const firstLit = rows.findIndex((_, a) => lit.includes(a));
  useEffect(() => {
    first.current?.scrollIntoView?.({ block: 'center' });
  }, [table, firstLit]);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sf-muted text-sm">Tap a row to hear it.</p>
      <ul aria-label={`The ${table} times table`} className="flex flex-col gap-2">
        {rows.map((row, a) => {
          const product = row.cells[0].form;
          const marked = lit.includes(a);
          return (
            <li key={row.label} ref={a === firstLit ? first : undefined} data-lit={marked ? 'true' : undefined} className="scroll-my-4">
              <button
                type="button"
                onClick={() => void sayIt(say(row.label, product))}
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
