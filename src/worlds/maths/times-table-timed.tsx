// src/worlds/maths/times-table-timed.tsx — Time me on one solid times table (Kestrel, mw-g2cslw4.72; docs/times-tables-path.md, Part 2, Time me): the ready card, the 13 facts one at a time
// on the number tiles (DoForm with no voice bar: a recognizer's wait is not his), Check and Not sure, the tick and the next question by itself after a right answer, "Not yet." and the
// nudge and Next after a miss, a pause when the page is hidden, the clock put away at the third miss, and the end: the line, the result, his last five and the buttons.
// The round is timed-round.ts's (pure, the clock a parameter). This screen reads the clock twice for each answer, when its question is drawn and when he checks, through one prop
// (`clock`, performance.now when absent), so nothing ticks while he thinks and nothing is left running on a phone whose screen has gone dark; the only timer is the tick's short
// wait, one DURATION.quick, put away when the screen is. Each answer writes its row's mark (markRows) and its fact (noteAnswers); a round that ran to its end writes its result
// (noteRun). It writes no try: Time me is practice, and practice makes nothing solid.
// It takes a family (docs/kestrel-home.md, section 5, FamilyTimed; times when none is given): its questions are the family's facts of the table as it writes them, graded by the family's answer, hinted
// by the family's hint (never the answer), its fast time counts the digits of the family's answer (noteAnswers over the family), and its marks go under the family's part of the keep.
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { DURATION } from '../../look/motion';
import { TIMES, checkAnswer, type MathsFamily } from '../../learn/maths';
import { answered, currentAsk, factItem, resultOf, roundState, shown, startTimed, type TimedRound, type TimedRun } from '../../learn/table-family';
import { DoForm } from './ask-forms';
import { noteAnswers, noteRun, type FactStore, type TableTimes } from './fact-store';
import { EarnedLine } from '../../features/rewards/EarnedLine';
import { useHoldPacks } from '../../features/rewards/hatch-hold';
import { useSittingPaid } from './use-sitting-paid';
import { answerEarnings, endSitting, factChanged, heldNow, payEarnings, type MathsEarn } from './maths-earnings';
import type { MathsKeep } from './maths-store';
import { markRows } from './table-path-store';
import { MarkIcon } from './table-marks';
import { drillMissedLabel } from './table-round';
import { TIME_ME_LABEL, TIME_ME_RULE, clockAway, otherFactor, roundWords, rowOf, secondsWords, yourBest, type TimedWords } from './times-tables-list';

export interface TableTimedProps {
  /** The table family the table is of: its facts, answers and hints, and where its marks are kept. Times when absent. */
  family?: MathsFamily;
  table: number;
  /** The child's keep: where each answer's row mark is written. No try is. */
  keep: MathsKeep;
  /** Where each fact's record and the table's times are kept. */
  facts: FactStore;
  /** The clock, in ms; performance.now when absent. A test turns its own by hand. */
  clock?: () => number;
  /** Decides the order of the 13 questions; a new one for each round when absent. */
  seed?: number;
  /** The app language; English when absent. */
  language?: string;
  /** Says a line out loud (the ready card once, and the line a round ends on). Nothing is spoken when absent. */
  speak?: (text: string) => Promise<void>;
  /** The rows he missed ('4 × 7', the table first) for Drill on them alone. No such button when absent. */
  onDrillMissed?: (rows: string[]) => void;
  /** Says what happened to the rewards: each right answer in time that counted, a fact made fast, and one sitting when the round ends. No earning when absent. */
  earn?: MathsEarn;
  /** Leave Time me. */
  onDone?: () => void;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform disabled:opacity-50';
const QUIET = `${BUTTON} bg-sf-surface border border-sf-border text-sf-text`;
const PRIMARY = `${BUTTON} bg-sf-primary text-sf-primary-text`;

/** Where the screen is: the ready card, a question up, the tick after a right answer, a miss waiting for Next, or the end. */
type Phase = 'ready' | 'asking' | 'right' | 'missed' | 'over';

/** What the end shows: the words, the result, his last five and which of them is the best; a round the clock was put away in has only its line. */
interface Ending {
  words: TimedWords;
  missed: string[];
  result?: TimedRun;
  runs?: TimedRun[];
  best?: TimedRun;
}

const sameRun = (a: TimedRun, b: TimedRun): boolean => a.at === b.at && a.ms === b.ms && a.right === b.right;

/** A still sign that the round is timed: a stopwatch, drawn once. */
function TimedSign() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" focusable="false">
      <circle cx="12" cy="14" r="7" />
      <path d="M12 14V10M9 3h6M12 3v4" />
    </svg>
  );
}

/** One of his last rounds as a plain number: its seconds when every answer was right, else its count. */
const plainRun = (run: TimedRun): string => (run.right === run.of ? String(Math.round(run.ms / 1000)) : `${run.right} of ${run.of}`);

export function TableTimed({ family = TIMES, table, keep, facts, clock = () => performance.now(), seed, language = 'en', speak, onDrillMissed, earn: earnGiven, onDone }: TableTimedProps) {
  const [phase, setPhase] = useState<Phase>('ready');
  // what the round pays is summed for the line at its end; a pack earned meanwhile waits for the end (a round is never interrupted)
  // another family's practice pays nothing yet: a fact made fast and a table made solid are worded and kept once for times, and a right with no times record would pay again and again
  const { earn, paid } = useSittingPaid(family.id === TIMES.id ? earnGiven : undefined);
  useHoldPacks(phase === 'asking' || phase === 'right' || phase === 'missed');
  // the round's answers so far, said to `earn` as one sitting when it ends
  const held = useRef(heldNow());
  const [round, setRound] = useState<TimedRound | null>(null);
  const [value, setValue] = useState('');
  const [nudge, setNudge] = useState('');
  /** Bumped for each question drawn (and drawn again): the form is new, so the tiles and the answer are empty. */
  const [drawn, setDrawn] = useState(0);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const [kept, setKept] = useState<TableTimes | undefined | null>(null);
  const [ending, setEnding] = useState<Ending | null>(null);
  const tick = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const alive = useRef(true);
  const spokenReady = useRef(false);
  /** When the open question was drawn (the clock's reading), or null while none is open: held in a ref, as nothing on the screen depends on it. */
  const drawnAt = useRef<number | null>(null);

  const say = useCallback(
    (text: string): void => {
      // a voice that cannot speak is not his to hear about
      if (speak) void Promise.resolve(speak(text)).catch(() => undefined);
    },
    [speak],
  );

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(tick.current);
    };
  }, []);

  // his best, for the ready card, and the card spoken once
  useEffect(() => {
    let live = true;
    void facts.load().then((all) => {
      if (!live) return;
      const times = all.times[String(table)];
      setKept(times);
      if (!spokenReady.current) {
        spokenReady.current = true;
        say(times ? `${TIME_ME_RULE} ${yourBest(times.best)}` : TIME_ME_RULE);
      }
    });
    return () => {
      live = false;
    };
  }, [facts, table, say]);

  // The page being hidden is a pause: the open question's time is thrown away and it is drawn again when he is back.
  useEffect(() => {
    const changed = (): void => {
      const away = document.hidden;
      setHidden(away);
      if (!away) return;
      drawnAt.current = null;
      setValue('');
      setDrawn((n) => n + 1);
    };
    document.addEventListener('visibilitychange', changed);
    return () => document.removeEventListener('visibilitychange', changed);
  }, []);

  // A question is timed from the moment it is drawn: the clock is read here, after it is on the screen, and never before Go or while the page is hidden.
  const index = round?.index;
  useEffect(() => {
    if (hidden || phase !== 'asking' || drawnAt.current !== null) return;
    drawnAt.current = clock();
  }, [hidden, phase, index, drawn, clock]);

  const start = (): void => {
    drawnAt.current = null;
    held.current.startedAt = Date.now();
    setRound(startTimed(family, table, seed ?? Math.floor(Math.random() * 2 ** 32)));
    setEnding(null);
    setValue('');
    setNudge('');
    setDrawn((n) => n + 1);
    setPhase('asking');
  };

  /** The round is over: a round that ran to its end writes its result; the clock put away writes none. */
  const finish = (last: TimedRound): void => {
    endSitting(held.current, earn);
    const missed = last.missed.map((fact) => rowOf(table, fact, family));
    if (roundState(last) === 'away') {
      const words = { headline: clockAway(missed.length) };
      setEnding({ words, missed });
      setPhase('over');
      say(words.headline);
      return;
    }
    const run = resultOf(last, Date.now());
    if (!run) return;
    setPhase('over');
    void (async () => {
      const before = (await facts.load()).times[String(table)]?.best;
      await noteRun(facts, table, run);
      const after = (await facts.load()).times[String(table)];
      if (!alive.current) return;
      const words = roundWords(run, before);
      setKept(after);
      setEnding({ words, missed, result: run, ...(after ? { runs: after.runs, best: after.best } : {}) });
      say(words.more ? `${words.headline} ${words.more}` : words.headline);
    })();
  };

  /** After the tick, or his Next: the next question, or the end. */
  const onward = (next: TimedRound): void => {
    setNudge('');
    if (roundState(next) === 'asking') {
      setDrawn((n) => n + 1);
      setPhase('asking');
    } else finish(next);
  };

  const grade = (given: string): void => {
    if (phase !== 'asking' || !round || drawnAt.current === null) return;
    const ask = currentAsk(round);
    if (!ask) return;
    const item = factItem(family, ask.fact, table, ask.swapped);
    const right = given.trim() !== '' && checkAnswer(item, given);
    const next = answered(shown(round, drawnAt.current), right, clock());
    drawnAt.current = null;
    const ms = next.times[next.times.length - 1] ?? 0;
    // Each answer writes its row's mark (right is know it, a miss or Not sure is look again) and its fact's record; never a try.
    void markRows(keep, table, { [String(otherFactor(table, ask.fact, family))]: right ? 'known' : 'missed' }, family);
    void noteAnswers(facts, [{ fact: ask.fact, right, how: 'timed', ms }], Date.now(), family).then(([changed]) => {
      // a right answer in time that counted (the fact was due or new) feeds the creature; a fact made fast pays once
      payEarnings(earn, answerEarnings({ right, how: 'timed', ...(changed ? { fact: factChanged(changed) } : {}) }));
    });
    held.current.answered += 1;
    if (right) held.current.right += 1;
    setRound(next);
    setValue('');
    if (right) {
      setPhase('right');
      clearTimeout(tick.current);
      tick.current = setTimeout(() => onward(next), DURATION.quick);
    } else {
      setNudge(item.hint);
      setPhase('missed');
    }
  };

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    grade(value);
  };

  const ask = round && phase !== 'ready' && phase !== 'over' ? (round.asks[Math.min(round.index - (phase === 'asking' ? 0 : 1), round.asks.length - 1)] ?? null) : null;
  const item = ask ? factItem(family, ask.fact, table, ask.swapped) : null;
  const number = round ? Math.min(round.index + (phase === 'asking' ? 1 : 0), round.asks.length) : 0;

  if (phase === 'ready') {
    return (
      <section className="flex flex-col gap-3 p-4 rounded-xl bg-sf-surface border border-sf-border">
        <h2 className="text-sf-heading text-2xl font-bold">{TIME_ME_LABEL}</h2>
        <p className="text-sf-text text-lg">{TIME_ME_RULE}</p>
        {kept && <p className="text-sf-text">{yourBest(kept.best)}</p>}
        <button type="button" onClick={start} style={TAP} className={`${PRIMARY} self-start`}>
          Go
        </button>
      </section>
    );
  }

  if (phase === 'over' && ending) {
    const { words, result, runs, best, missed } = ending;
    return (
      <section className="flex flex-col gap-3 p-4 rounded-xl bg-sf-surface border border-sf-border">
        <p role="status" data-testid="timed-headline" className="text-sf-heading text-2xl font-bold">
          {words.headline}
        </p>
        {words.more && <p className="text-sf-text text-lg">{words.more}</p>}
        {paid && <EarnedLine earned={paid} unitName={paid.unitName} />}
        {result && (
          <p data-testid="timed-result" className="text-sf-text">
            {`${result.right} of ${result.of} · ${secondsWords(result.ms)}`}
          </p>
        )}
        {runs && runs.length > 0 && (
          <p data-testid="timed-last-five" className="text-sf-muted">
            {runs.map((run, i) => (
              <span key={`${run.at}-${i}`}>
                {i > 0 && ' · '}
                {best && sameRun(run, best) ? <strong className="text-sf-heading">{plainRun(run)}</strong> : plainRun(run)}
              </span>
            ))}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {missed.length > 0 && onDrillMissed && (
            <button type="button" onClick={() => onDrillMissed(missed)} style={TAP} className={PRIMARY}>
              {drillMissedLabel(missed.length)}
            </button>
          )}
          {result && (
            <button type="button" onClick={start} style={TAP} className={missed.length > 0 && onDrillMissed ? QUIET : PRIMARY}>
              Go again
            </button>
          )}
          {onDone && (
            <button type="button" onClick={onDone} style={TAP} className={QUIET}>
              Done
            </button>
          )}
        </div>
      </section>
    );
  }

  if (phase === 'over') return <p className="text-sf-muted">One moment...</p>;

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-sf-muted text-sm">
        <TimedSign />
        <span>Timed</span>
        <span>{`${number} of ${round?.asks.length ?? 0}`}</span>
      </p>
      {phase === 'asking' && item && (
        <form onSubmit={submit} className="sf-turn flex flex-col gap-3 p-3 rounded-xl bg-sf-surface border border-sf-border">
          <DoForm
            key={drawn}
            item={item}
            language={language}
            value={value}
            onChange={setValue}
            voice={false}
            onSpoken={() => undefined}
            actions={
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={value.trim() === ''} style={TAP} className={PRIMARY}>
                  Check
                </button>
                <button type="button" onClick={() => grade('')} style={TAP} className={QUIET}>
                  Not sure
                </button>
              </div>
            }
          />
        </form>
      )}
      {phase === 'right' && item && (
        <div className="flex flex-col gap-3 p-3 rounded-xl bg-sf-surface border border-sf-border">
          <p className="text-sf-heading text-2xl font-bold">{item.problem}</p>
          <p role="status" className="text-sf-text text-lg">
            <MarkIcon mark="right" /> Right!
          </p>
        </div>
      )}
      {phase === 'missed' && item && round && (
        <div className="flex flex-col gap-3 p-3 rounded-xl bg-sf-surface border border-sf-border">
          <p className="text-sf-heading text-2xl font-bold">{item.problem}</p>
          <p role="status" className="text-sf-text text-lg">
            <MarkIcon mark="wrong" /> Not yet. A nudge: {nudge}
          </p>
          <button type="button" onClick={() => onward(round)} style={TAP} className={`${PRIMARY} self-start`}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
