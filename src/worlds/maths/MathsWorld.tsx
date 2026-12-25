// src/worlds/maths/MathsWorld.tsx — The Maths world (Kestrel 19a): hosts the flow's questions one at a time, tells the tutor where the child
// is (M37: the screen's name and a few facts, never the answer or the hint), and runs its one timer through the shell's visible-interval
// helper (M10). What is asked, and how an answer counts, is maths-flow.ts's; this draws it, each question in one of drill-forms.ts's forms
// (type, hear, see, do; 19b), the same form every time for the same question, with the concept's mnemonic picture beside it (19d). The child reads little and is not expected to
// type: "Not sure" is an answer, and a wrong one is met with a nudge and a way on, never a dead end.
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { sayWord } from '../../audio/speech';
import { storageFreshStore } from '../../learn/fresh-store';
import type { MnemonicNode } from '../../learn/mnemonic-pictures';
import { useVisibleInterval } from '../../shell/visible-interval';
import { ConceptPicture } from './ConceptPicture';
import { MATHS_FORM_IDS, formFor, openForm, type MathsFormId } from './drill-forms';
import { TIMES, mathsGraph, type FactRecords, type MathsFamily, type MathsNode, type SetPool } from '../../learn/maths';
import { allFacts, levelsOf, needOf } from '../../learn/table-family';
import { triesSolid } from '../../learn/solid-rule';
import { familyFactStore, familyPartOf } from './family-store';
import { openTablesOf, practiceFor, practiceLabel, type LookUp, type PracticeTable } from './practice-table';
import { SetEndCard, StartCard } from './set-cards';
import { GENTLE_POOL, SEE_TABLES_LABEL, endCardOf, placeLabel, poolHasFacts, setEndLine, stopLine, type EndButton, type SetAim, type SetMoved } from './set-words';
import { VisualizeIt, factFrom } from './playground';
import { MarkIcon } from './table-marks';
import { storageFactStore, type FactStore } from './fact-store';
import { useHoldPacks } from '../../features/rewards/hatch-hold';
import { useSittingPaid } from './use-sitting-paid';
import { storageSittingStore, useKeptSittings, useSittingKept } from './kept-sitting';
import { endSitting, heldNow, noteAnswered, payEarnings, type Held, type MathsEarn } from './maths-earnings';
import { DEFAULT_SET_POOL, createMathsFlow, setSetPool, storageGraphStore, storageKeep, type MathsAnswer, type MathsKeep, type MathsKept, type MathsFlow, type MathsQuestion, type MathsRedRound, type MathsRound, type MathsSetRound } from './maths-flow';
import { IDLE_LOOK_MS, MATHS_SCREEN_NAME, screenReport, type ScreenReport } from './maths-report';
import { SolidEnd, SolidMarks, SolidPromise } from './solid-round-view';
import { REDS_TITLE, endLineOf, lastStepLine, makeSolidLabel, openedLabel, promiseLine, redEndLine, redPromiseLine, redRowsLabel, stepLine, type RedAim, type SolidAim } from './solid-round';

/** The table's round, from what a flow's `round()` says: a round of a set has no table, and this screen draws only the table's. */
const tableRound = (round: MathsRound | MathsSetRound | MathsRedRound | null | undefined): MathsRound | null => (round && 'table' in round ? round : null);

/** The round on a table's red rows, from what a flow's `round()` says. */
const redRoundOf = (round: MathsRound | MathsSetRound | MathsRedRound | null | undefined): MathsRedRound | null => (round && 'red' in round ? round : null);

/** The round of a set, from what a flow's `round()` says: a table's round has a table and this screen's sets draw only the set's. */
const setRoundOf = (round: MathsRound | MathsSetRound | MathsRedRound | null | undefined): MathsSetRound | null => (round && 'pool' in round ? round : null);

/** The levels of a family's tables in a keep, by the rule of its node, as the list reads them (the times tables' are `tableLevels`). */
const familyLevels = (kept: MathsKept, family: MathsFamily) => {
  const rule = (mathsGraph.byId.get(family.nodeId) as MathsNode).solid;
  return levelsOf(family, familyPartOf(kept, family), (tries) => triesSolid(tries, rule));
};

/** The tables solid and the tables open of a family in a keep, as the list reads them: what a set moved is the difference between two of these. */
const tablesOf = (kept: MathsKept, family: MathsFamily): { solid: number[]; open: number[] } => {
  const levels = familyLevels(kept, family);
  return { solid: family.tables.filter((table) => levels.get(needOf(family, table)) === 'solid'), open: openTablesOf(levels, family) };
};

/** One first asking of a set, as the end card counts it: answered right with no hint, and the table to practice if not. */
interface SetOutcome {
  counted: boolean;
  place: PracticeTable | null;
}

/** What the end card of a set is made of, read once when the set is over. */
interface SetEnded {
  /** What he has shown of each fact now, and the facts whose records the set changed: the square on the end card draws them. */
  facts: FactRecords;
  changed: readonly string[];
  moved: SetMoved;
  open: readonly number[];
  sets: number;
  questions: number;
}

export interface MathsWorldProps {
  /** The flow to ask questions of; one over the child's own place on the phone when absent (needs `profileId`). */
  flow?: MathsFlow;
  profileId?: string;
  /** Where the world tells the tutor where the child is: called with each new question and when there is none. */
  report?: (screen: ScreenReport) => void;
  /** The app language a problem is spoken in; English when absent. */
  language?: string;
  /** The picture for a concept, or undefined when there is none to show: the picture module's when absent (Kestrel 19d). */
  picture?: (node: MnemonicNode) => Promise<string | undefined>;
  /** The forms a question may be put in (drill-forms.ts); all four when absent. */
  forms?: readonly MathsFormId[];
  /** Opens a table in Drill with a row ringed: "Practice the x4 table", offered after a wrong times fact (practice-table.ts). No button when absent. */
  onPractice?: (place: PracticeTable) => void;
  /** Where the tables open for him are read, for "Find it in the x4 table" (the child's own keep when absent; needs `profileId`). Made into the flow too when no flow is given. */
  keep?: MathsKeep;
  /** Where what he has shown of each times fact is kept, which the flow writes and the square on a set's end card reads (the child's own on the phone when absent; needs `profileId`). */
  facts?: FactStore;
  /** Opens Learn on a table with the fact's row lit: "Find it in the x4 table", offered in the playground after a wrong times fact (practice-table.ts). No such button when absent. */
  onLookUp?: (place: LookUp) => void;
  /**
   * A round aimed at one table: "Make ×4 solid" (docs/times-tables-path.md, The Math round aimed at one table). The heading names the table, the promise is shown and spoken once, the steps to
   * solid sit under the heading and fill, and the round's end is a panel. Without a `flow` the world makes one with this aim; a given flow is the one that carries it (its `round()` gives the numbers).
   *
   * Or a set of 10 (`{ set: pool }`, Part 2: Focus): the start card stands first (the count, the four chips, Start), then ten questions with "4 of 10" in the heading, then the end card. Each
   * set is a flow of its own, made when it starts, from the child's own place; "10 more" starts the next at once.
   */
  aim?: SolidAim | SetAim | RedAim;
  /** The table family of the aim: its tables, its node, its part of the keep and its facts (docs/kestrel-home.md, section 2). The times tables when absent. */
  family?: MathsFamily;
  /** "Math on my red rows (N)", offered when a round on a table's red rows ends with rows left: starts another round on that table. No such button when absent. */
  onRedRows?: (table: number) => void;
  /** The flow of a set that starts, for a test that puts its own questions: the child's own flow over his place when absent (a given `flow` is the first set's). */
  makeFlow?: (pool: SetPool) => MathsFlow;
  /** The way to the Times tables screen, on the start card and the end card of a set ("See the tables"). No such button when absent. */
  onSeeTables?: () => void;
  /** Says a line out loud (the promise, and a round's end); the one speech engine in the app language when absent. */
  speak?: (text: string) => Promise<void>;
  /** The button to the table that opened at solid: opens that table. No button when absent. */
  onOpenTable?: (table: number) => void;
  onBack?: () => void;
  /**
   * Says what happened to the rewards (src/shell/screens/maths.tsx gives the open child's `earn`): at each answer, what the answer earned, and one sitting when a set, an aimed round, a round of red rows
   * ends or when Math is left with answers given. Math never touches a coin, the streak or the creature. Nothing is said when absent.
   */
  earn?: MathsEarn;
  /** A control at the end of the heading's row (the shell's Times tables button): inside the screen, so it adds no strip above one that fills the window. */
  action?: ReactNode;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform';

export function MathsWorld({ flow: given, profileId, report, language = 'en', picture, forms = MATHS_FORM_IDS, onPractice, keep: givenKeep, facts: givenFacts, onLookUp, aim, makeFlow, onSeeTables, onRedRows, speak, onOpenTable, onBack, action, earn: earnGiven, family = TIMES }: MathsWorldProps) {
  // what each sitting pays is summed for the line on its end card
  const { earn, paid } = useSittingPaid(earnGiven);
  const tableAim = aim && 'table' in aim ? aim : undefined;
  const redAim = aim && 'red' in aim ? aim : undefined;
  const redTable = redAim?.red;
  const inSets = aim !== undefined && 'set' in aim;
  const aimTable = tableAim?.table;
  const firstPool = aim && 'set' in aim ? aim.set : DEFAULT_SET_POOL;
  const keep = useMemo(() => givenKeep ?? storageKeep(profileId ?? 'learner'), [givenKeep, profileId]);
  const factStore = useMemo(() => givenFacts ?? storageFactStore(profileId ?? 'learner'), [givenFacts, profileId]);
  // the facts of the aim's family, which a set's end card reads: the times tables' are `factStore`, any other family's its own value
  const aimFacts = useMemo(() => (family.id === TIMES.id ? factStore : familyFactStore(family, profileId ?? 'learner')), [family, factStore, profileId]);
  // A set: what it draws on (the chips change it), whether Start has been tapped, and which set of the sitting this is
  const [pool, setPool] = useState<SetPool>(firstPool);
  const [started, setStarted] = useState(false);
  const [run, setRun] = useState(0);
  const flow = useMemo((): MathsFlow | null => {
    // every flow of the child's own, the plain sitting's (no aim) too, is made here: what one is given, all are
    const own = (aimed?: { table: number } | { set: SetPool } | { red: number }) =>
      createMathsFlow({
        store: storageGraphStore(profileId ?? 'learner'),
        keep,
        facts: factStore,
        familyFacts: (other) => familyFactStore(other, profileId ?? 'learner'),
        fresh: storageFreshStore('maths', profileId ?? 'learner'),
        ...(aimed ? { aim: { ...aimed, family } } : {}),
      });
    if (inSets) {
      if (!started) return null;
      return makeFlow?.(pool) ?? (run === 1 ? given : undefined) ?? own({ set: pool });
    }
    if (redTable !== undefined) return given ?? own({ red: redTable });
    return given ?? own(aimTable === undefined ? undefined : { table: aimTable });
  }, [given, profileId, aimTable, redTable, keep, factStore, inSets, started, run, pool, makeFlow, family]);
  const [round, setRound] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [question, setQuestion] = useState<MathsQuestion | null>(null);
  // a question showing is a round running: a pack earned meanwhile waits for the end card (HatchMoment); a round is never interrupted
  useHoldPacks(question !== null);
  const [text, setText] = useState('');
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<{ answer: MathsAnswer; given: string; hinted: boolean } | null>(null);
  // An aimed round: what the round is now (the rule's numbers and the steps left), the first askings that counted, whether the promise is still to show, and the last answer (it says what opened)
  const [aimed, setAimed] = useState<MathsRound | null>(null);
  const [got, setGot] = useState(0);
  const [promised, setPromised] = useState(true);
  const [last, setLast] = useState<MathsAnswer | null>(null);
  // The round on a table's red rows, as the flow says it when a question loads and after each answer
  const [redNow, setRedNow] = useState<MathsRedRound | null>(null);
  // The table to practice at the end of a short round: the last fact he missed, else the last one asked
  const practiced = useRef<{ missed: PracticeTable | null; asked: PracticeTable | null }>({ missed: null, asked: null });
  // A set: the round as the flow says it when a question loads, each first asking's outcome, what the set moved (read once, when it is over), and the sitting so far
  const [setNow, setSetNow] = useState<MathsSetRound | null>(null);
  const [outcomes, setOutcomes] = useState<SetOutcome[]>([]);
  const [levels, setLevels] = useState<ReturnType<typeof familyLevels> | null>(null);
  const [setEnded, setSetEnded] = useState<SetEnded | null>(null);
  const sitting = useRef({ sets: 0, questions: 0 });
  const before = useRef<{ solid: number[]; open: number[] } | null>(null);
  // what he had shown of each fact when the set started, to tell the cells the set changed
  const factsBefore = useRef<Promise<FactRecords> | null>(null);
  const said = useRef({ promise: false, end: false });
  // The sitting so far, said to `earn` when a round ends or Math is left (the object is kept, its counts change)
  const held = useRef<Held>(heldNow());
  const earnNow = useRef(earn);
  useEffect(() => {
    earnNow.current = earn;
  });
  useEffect(() => {
    const mine = held.current;
    return () => endSitting(mine, earnNow.current);
  }, []);
  // a closed app unmounts nothing: the sitting is kept while the page is hidden, and paid at the next opening
  const sittings = useMemo(() => storageSittingStore(profileId ?? 'learner'), [profileId]);
  useKeptSittings(sittings, earnGiven);
  useSittingKept(held, sittings);
  const sayIt = useRef(speak);
  useEffect(() => {
    sayIt.current = speak;
  });
  const say = (text: string) => {
    try {
      void Promise.resolve((sayIt.current ?? ((line: string) => sayWord(line, language)))(text)).catch(() => undefined);
    } catch {
      // a voice that is not there is no reason to stop the round
    }
  };

  useEffect(() => {
    if (!flow) return undefined;
    let current = true;
    void (async () => {
      const next = await flow.question();
      const numbers = tableAim ? tableRound(await flow.round?.()) : null;
      const placed = inSets ? setRoundOf(await flow.round?.()) : null;
      const reds = redAim ? redRoundOf(await flow.round?.()) : null;
      if (!current) return;
      setRedNow(reds);
      setQuestion(next);
      setAimed(numbers);
      setSetNow(placed);
      setLoaded(true);
    })();
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the aim is the flow's: a new aim is a new flow
  }, [flow, round]);

  // The promise is said once, when the round's first question shows; the end is said once, when the round is over
  const ended = loaded && question === null && tableAim !== undefined;
  useEffect(() => {
    if (!loaded || question === null || !promised || said.current.promise) return;
    if (tableAim && aimed !== null) {
      said.current.promise = true;
      say(promiseLine(aimed, family));
    } else if (redAim && redNow !== null) {
      said.current.promise = true;
      say(redPromiseLine(redNow.rows, redNow.size));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- said once
  }, [tableAim, redAim, loaded, question, aimed, redNow, promised]);
  const redEnded = loaded && question === null && redAim !== undefined && redNow !== null;
  // a round that ends is a sitting that ends (an aimed round, a round of red rows, a set below)
  useEffect(() => {
    if (ended || redEnded) endSitting(held.current, earnNow.current);
  }, [ended, redEnded]);
  const endLine = ended ? endLineOf(tableAim.table, last, got, aimed, family) : redEnded ? redEndLine(redNow.green, redNow.left) : null;
  useEffect(() => {
    if (endLine === null || said.current.end) return;
    said.current.end = true;
    say(endLine);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- said once
  }, [endLine]);

  const latestReport = useRef(report);
  useEffect(() => {
    latestReport.current = report;
  });
  // Where he is in a set: the question's place, '4 of 10' (a problem put once more is the same place), capped at the set's size
  const place = inSets && started && question !== null && setNow !== null ? Math.min(setNow.size, setNow.asked + (question.repeat ? 0 : 1)) : null;
  useEffect(() => {
    if (inSets) {
      if (!started) latestReport.current?.(screenReport(null, { phase: 'start' }));
      else if (loaded) latestReport.current?.(screenReport(question, { phase: question ? 'asking' : 'end', place: place ?? undefined, size: setNow?.size }));
    } else if (loaded) latestReport.current?.(screenReport(question));
  }, [loaded, question, inSets, started, place, setNow?.size]);

  // With nothing to ask, look again now and then: a review comes due while the page is open. A question showing needs no timer.
  useVisibleInterval(() => setRound((r) => r + 1), loaded && question === null && !tableAim && !redAim && !inSets ? IDLE_LOOK_MS : null);

  const check = async (answer: string, hinted: boolean) => {
    if (!flow || !question || result) return;
    const made = await flow.answer(answer, { hinted });
    payEarnings(earn, made.earnings ?? []);
    if (!question.repeat) {
      noteAnswered(held.current, made.counted);
    }
    setResult({ answer: made, given: answer, hinted });
    if (inSets && !question.repeat) setOutcomes((all) => [...all, { counted: made.counted, place: practiceFor(question.item.problem, question.item.table, family) }]);
    if (redAim) {
      setPromised(false);
      setRedNow(redRoundOf(await flow.round?.()));
    }
    if (tableAim) {
      const place = practiceFor(question.item.problem, question.item.table, family);
      practiced.current = { asked: place, missed: made.right ? practiced.current.missed : place };
      if (made.counted && !question.repeat) setGot((n) => n + 1);
      setPromised(false);
      setLast(made);
      setAimed(tableRound(await flow.round?.()));
    }
  };

  const next = () => {
    setResult(null);
    setText('');
    setHint(false);
    setQuestion(null);
    setLoaded(false);
    setRound((r) => r + 1);
  };

  /** Starts a set (the first, "10 more", or "A gentler set"): a new flow, which reads the keep as it is now, and none of the last set's marks. */
  const startSet = (on: SetPool = pool) => {
    void keep.load().then((kept) => {
      before.current = tablesOf(kept, family);
    });
    factsBefore.current = aimFacts.load().then((kept) => kept.facts);
    setPool(on);
    setStarted(true);
    setRun((r) => r + 1);
    setResult(null);
    setText('');
    setHint(false);
    setQuestion(null);
    setLoaded(false);
    setSetNow(null);
    setOutcomes([]);
    setSetEnded(null);
  };

  const choosePool = (chosen: SetPool) => {
    setPool(chosen);
    void setSetPool(keep, chosen);
  };

  // The start card knows what is open and solid, to say why a setting has nothing to draw on
  useEffect(() => {
    if (!inSets || started) return undefined;
    let alive = true;
    void keep.load().then((kept) => {
      if (alive) setLevels(familyLevels(kept, family));
    });
    return () => {
      alive = false;
    };
  }, [inSets, started, keep, family]);

  // A set is over: what it moved is what is solid and open now, less what was when it started; counted once for the sitting
  const setOver = inSets && started && loaded && question === null && setNow !== null && setNow.size > 0;
  useEffect(() => {
    if (!setOver || setNow === null) return undefined;
    let alive = true;
    void Promise.all([keep.load(), aimFacts.load(), factsBefore.current ?? Promise.resolve<FactRecords | null>(null)]).then(([kept, stored, was2]) => {
      if (!alive) return;
      const now = tablesOf(kept, family);
      const was = before.current ?? now;
      // a fact changed in the set when its record is not what it was (a cell of a fact is both halves of the square)
      const changed = was2 === null ? [] : allFacts(family).filter((key) => JSON.stringify(was2[key]) !== JSON.stringify(stored.facts[key]));
      sitting.current = { sets: sitting.current.sets + 1, questions: sitting.current.questions + setNow.size };
      setSetEnded({
        facts: stored.facts,
        changed,
        moved: { solid: now.solid.filter((t) => !was.solid.includes(t)), opened: now.open.filter((t) => !was.open.includes(t)) },
        open: now.open,
        ...sitting.current,
      });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each set that is over
  }, [setOver, run]);

  useEffect(() => {
    if (setOver) endSitting(held.current, earnNow.current);
  }, [setOver, run]);

  const setLine =
    setOver && setEnded !== null && setNow !== null
      ? `${setEndLine(setNow.right, setNow.size, setEnded.moved, family)}${setEnded.sets >= family.rules.sets.aSitting ? ` ${stopLine(setEnded.questions)}` : ''}`
      : null;
  useEffect(() => {
    if (setLine !== null) say(setLine);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- said once for each end card
  }, [setLine]);

  const onEndButton = (button: EndButton) => {
    if (button.id === 'more') startSet();
    else if (button.id === 'gentler') {
      void setSetPool(keep, GENTLE_POOL);
      startSet(GENTLE_POOL);
    } else if (button.id === 'tables') onSeeTables?.();
    else if (button.id === 'done') onBack?.();
    else if (onPractice) {
      const miss = outcomes.find((outcome) => !outcome.counted && outcome.place?.table === button.table);
      if (miss?.place) onPractice(miss.place);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() !== '') void check(text, hint);
  };

  const missed = question !== null && result !== null && !result.answer.right;
  const practice = onPractice && missed ? practiceFor(question.item.problem, question.item.table, family) : null;
  // a wrong or unsure times fact can be looked at as dots, whether or not its table is open (never in the question's own screen, never in homework)
  const look = missed ? factFrom(question.item.problem) : null;
  // the tables open for him, read when a miss shows (the keep he has just been graded into), so that the playground can find a fact's table
  const [openTables, setOpenTables] = useState<readonly number[]>([]);
  const lookable = look !== null && onLookUp !== undefined;
  useEffect(() => {
    if (!lookable) return undefined;
    let alive = true;
    void keep.load().then((kept) => {
      if (alive) setOpenTables(openTablesOf(familyLevels(kept, TIMES)));
    });
    return () => {
      alive = false;
    };
  }, [lookable, keep, result]);

  return (
    <div className="min-h-screen bg-sf-bg p-4">
      <div className="max-w-lg mx-auto">
        {/* in a set the place stands on a small line under the heading, so it takes no width from the selector; the gaps close up too, so that the selector still ends inside a 360 px
            window: the arrow's tap target then lies a little over the heading's start (relative keeps those taps the arrow's) (mw-r3lxnc9.62, mw-r3lxnc9.68) */}
        <div className={`flex items-center ${place === null ? 'gap-2' : 'gap-1'} mb-4`}>
          {onBack && (
            <button onClick={onBack} className={`sf-tap-both px-3 -ml-3 ${place === null ? '' : 'relative -mr-3'} rounded-lg text-sf-muted hover:text-sf-secondary`} aria-label="Go back">
              &larr;
            </button>
          )}
          <div>
            <h1 className="text-sf-heading text-xl font-bold">{tableAim ? makeSolidLabel(tableAim.table, family) : redAim ? REDS_TITLE : MATHS_SCREEN_NAME}</h1>
            {place !== null && setNow !== null && (
              <span data-testid="set-place" className="block text-sf-muted text-xs whitespace-nowrap">
                {placeLabel(place, setNow.size)}
              </span>
            )}
          </div>
          {action && <div className="ml-auto">{action}</div>}
        </div>

        {tableAim && aimed && <SolidMarks round={aimed} family={family} />}
        {tableAim && aimed && promised && question !== null && !result && <SolidPromise round={aimed} family={family} />}
        {redAim && redNow && question !== null && (
          <p data-testid="red-promise" className="text-sf-text text-sm mb-3">
            {promised && !result ? redPromiseLine(redNow.rows, redNow.size) : `${Math.min(redNow.size, result ? redNow.asked : redNow.asked + 1)} of ${redNow.size}`}
          </p>
        )}

        {inSets && !started && levels !== null && (
          <StartCard size={family.rules.sets.size} pool={pool} hasFacts={poolHasFacts(pool, levels)} onPool={choosePool} onStart={() => startSet()} onSeeTables={onSeeTables} />
        )}

        {setLine !== null && setNow !== null && (
          <SetEndCard
            line={setLine}
            marks={outcomes.map((outcome) => outcome.counted)}
            size={setNow.size}
            right={setNow.right}
            card={endCardOf({
              missedTables: outcomes.filter((o) => !o.counted && o.place !== null && (setEnded?.open ?? []).includes(o.place.table)).map((o) => (o.place as PracticeTable).table),
              missed: setNow.size - setNow.right,
              pool,
              setsDone: setEnded?.sets ?? 0,
              canPractice: onPractice !== undefined,
              canSeeTables: onSeeTables !== undefined,
              family,
            })}
            paid={paid}
            onButton={onEndButton}
            square={{ family, facts: setEnded?.facts ?? {}, changed: setEnded?.changed ?? [], openTables: setEnded?.open ?? [], onLook: onPractice }}
          />
        )}

        {!loaded && (!inSets || started) && <p className="text-sf-muted">One moment...</p>}

        {loaded && question === null && !tableAim && !redAim && !(inSets && setNow !== null && setNow.size > 0) && (
          <p role="status" className="text-sf-text text-lg">
            All done for today. Come back later for more.
          </p>
        )}

        {endLine !== null && tableAim && (
          <SolidEnd line={endLine} paid={paid}>
            {last?.opened !== undefined && onOpenTable && (
              <button type="button" onClick={() => onOpenTable(last.opened as number)} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
                {openedLabel(last.opened, family)}
              </button>
            )}
            {last !== null && !last.tableSolid && onPractice && (practiced.current.missed ?? practiced.current.asked) && (
              <button type="button" onClick={() => onPractice((practiced.current.missed ?? practiced.current.asked) as PracticeTable)} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                {practiceLabel(tableAim.table, family)}
              </button>
            )}
          </SolidEnd>
        )}

        {endLine !== null && redEnded && (
          <SolidEnd line={endLine} paid={paid}>
            {redNow.left > 0 && onRedRows && (
              <button type="button" onClick={() => onRedRows(redNow.red)} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
                {redRowsLabel(redNow.left)}
              </button>
            )}
            {redNow.left === 0 && onSeeTables && (
              <button type="button" onClick={onSeeTables} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
                {SEE_TABLES_LABEL}
              </button>
            )}
          </SolidEnd>
        )}

        {question && (
          <form key={question.key} onSubmit={submit} className="sf-turn flex flex-col gap-4">
            {question.stage === 'placement' && (
              <p className="text-sf-muted text-sm">Let&apos;s see what you know. Tap &ldquo;Not sure&rdquo; if you want to skip one.</p>
            )}
            <div className="flex items-center gap-3">
              {/* the concept's picture sits beside its questions; the placement visits many concepts and shows none */}
              {question.stage !== 'placement' && <ConceptPicture nodeId={question.nodeId} picture={picture} />}
              <p className="text-sf-muted text-sm">{question.nodeName}</p>
            </div>
            {openForm(formFor(question, forms), {
              item: question.item,
              language,
              value: text,
              onChange: setText,
              onSpoken: (said) => {
                setText(said);
                if (said !== '') void check(said, hint);
              },
              disabled: result !== null,
              actions: result ? undefined : (
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={text.trim() === ''} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text disabled:opacity-50`}>
                    Check
                  </button>
                  <button type="button" onClick={() => setHint(true)} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                    Hint
                  </button>
                  <button type="button" onClick={() => void check('', hint)} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                    Not sure
                  </button>
                </div>
              ),
            })}

            {hint && !result && <p className="text-sf-text">{question.item.hint}</p>}

            {result && (
              <>
                <Feedback result={result} question={question} aimed={tableAim !== undefined} />
                {/* a wrong times fact: the picture of it first, then its table in Drill, which shows no product (the fact is read from the problem; the table it was asked of is the first choice) */}
                {(look || practice) && (
                  <div className="flex flex-wrap gap-2">
                    {look && <VisualizeIt fact={look} className={`${BUTTON} grow`} onLookUp={onLookUp} openTables={openTables} asked={question.item.table} />}
                    {onPractice && practice && (
                      <button type="button" onClick={() => onPractice(practice)} style={TAP} className={`${BUTTON} grow bg-sf-surface border border-sf-border text-sf-text`}>
                        {practiceLabel(practice.table, family)}
                      </button>
                    )}
                  </div>
                )}
                <button type="button" onClick={next} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
                  Next
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

function Feedback({ result, question, aimed }: { result: { answer: MathsAnswer; given: string; hinted: boolean }; question: MathsQuestion; aimed: boolean }) {
  const { answer, hinted } = result;
  let line: string;
  if (aimed && answer.counted) line = answer.tableSolid ? lastStepLine : stepLine;
  else if (answer.right) line = hinted ? 'Right! You had a little help, so try one without.' : answer.solid ? 'Right! You have got this one.' : 'Right! Well done.';
  else line = result.given.trim() === '' ? `That's okay. A nudge: ${question.item.hint}` : `Not quite yet. A nudge: ${question.item.hint}`;
  return (
    <p role="status" className="text-sf-text text-lg">
      <MarkIcon mark={answer.right ? 'right' : 'wrong'} /> {line}
    </p>
  );
}
