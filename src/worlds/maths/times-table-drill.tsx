// src/worlds/maths/times-table-drill.tsx — Drill on one times table (Kestrel, mw-g2cslw4.5): the 13 rows with their products blank; he taps a row and gives the
// answer by number tiles or by voice (DoForm, ask-forms.tsx), and the phone checks it (checkAnswer, never self-graded). A right answer fills the row with its
// product; a wrong one (or "Not sure") shows the hint and marks the row Missed for the round, closed to a second try (mw-g2cslw4.25); when every row is graded the round ends with its count
// ('9 right, 3 missed') and "Drill the ones I missed (3)" asks only the missed rows, round after round until none is missed and it says "All done!" (table-round-end.tsx).
// The run is learn-kit/table's (startRun, gradeCell, scoreOf, drillMissed). `only` starts it on those rows alone, as Fill's own round end does, the other rows shown with their products; with `alone` they are not drawn at all. Counting (design decision 4, option A, still to be confirmed by the Governor): a run's first
// miss writes one uncounted try for the table (recordFamilyMiss, under the family's own part of the keep) and rights here never count, so practice cannot make a table solid.
// It takes a family (docs/kestrel-home.md, section 5, FamilyDrill; times when none is given): a row is asked as the family writes it, graded by the family's answer, hinted by the family's hint.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { cellName, drillMissed, gradeCell, markMissWritten, revealCell, scoreOf, startRun, type Drill } from 'learn-kit/table';
import { TIMES, checkAnswer, type MathsFamily } from '../../learn/maths';
import { factKey, tableOf } from '../../learn/table-family';
import { DoForm } from './ask-forms';
import { noteAnswers, type FactStore } from './fact-store';
import { answerEarnings, endSitting, factChanged, heldNow, noteAnswered, payEarnings, type MathsEarn, type SittingStore } from './maths-earnings';
import type { MathsKeep } from './maths-store';
import { MARK_MOTION, MARK_ROW, markAttr, type Mark } from './table-mark-looks';
import { MarkIcon } from './table-marks';
import { RoundEnd } from './table-round-end';
import { recordFamilyMiss } from './table-round';
import { useHoldPacks } from '../../features/rewards/hatch-hold';
import { useSittingPaid } from './use-sitting-paid';
import { useSittingKept } from './kept-sitting';
import { drillItem, lowerFirst } from './times-tables-list';
import { VisualizeIt, factFrom, type Fact } from './playground';

export interface TableDrillProps {
  /** The table family the table is of: its rows as it writes them, its answers and hints, and where its progress is kept. Times when absent. */
  family?: MathsFamily;
  table: number;
  /** The child's keep: where a run's first miss is written. */
  keep: MathsKeep;
  /** The app language the problem is spoken in; English when absent. */
  language?: string;
  /** The label of the row to ring ('4 × 2'): where "Practice the x4 table" starts. A ring shows no product and asks nothing; the row is tapped as any other. */
  ringed?: string;
  /** Start on these rows alone (their names, '4 × 3'), every other row shown with its product: the missed rows of a Fill round. Absent: all the rows. */
  only?: readonly string[];
  /**
   * The rows of `only` are all the screen holds, through "Drill the ones I missed" and "Start again": no other row is drawn, so none is shown right that he did not answer
   * (mw-r3lxnc9.8). For rows he has not been asked: Time me with the clock put away. What is written is as for `only` alone.
   */
  alone?: boolean;
  /**
   * Where each fact's record is kept. A first answer in a full round writes its fact (a right is from memory, a miss is a miss); a round of missed rows, and the rest of a round in
   * which he has opened the playground, writes a fact only for a miss
   * (docs/times-tables-path.md, Story 24). No record is written when absent, and then no answer is a fact the rewards can tell is due.
   */
  facts?: FactStore;
  /** Says what happened to the rewards: a right first answer that counted, and one sitting when the round ends. No earning when absent. */
  earn?: MathsEarn;
  /** Where the round's sitting is kept while the page is hidden. Not kept when absent. */
  sittings?: SittingStore;
  /** Leave Drill (the list of tables again). */
  onDone?: () => void;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform disabled:opacity-50';

/**
 * The look of a times table's open question, Drill's and Time me's: narrow sides and close gaps (mw-r3lxnc9.27, mw-r3lxnc9.42). At 360 wide, Check and Not sure share a line and the tiles go
 * five across, so what is under the tiles ends above Ask at 360x740. The paddings are important: .sf-turn's own is unlayered and would win.
 */
export const TABLE_FORM_LOOK = 'sf-turn flex flex-col gap-2 px-1.5! py-2! rounded-xl bg-sf-surface border border-sf-border';

/** What the status line says: the answer just given, or why a tapped row does not open. `look` is the fact of a missed row: "Visualize it" opens on it (the picture draws the product, so the banner does not). */
type Note = { text: string; mark?: Mark; look?: Fact };

export function TableDrill({ family = TIMES, table, keep, language = 'en', ringed, only, alone = false, facts, earn: earnGiven, sittings, onDone }: TableDrillProps) {
  // what the round pays is summed for the line at its end
  const { earn, paid } = useSittingPaid(earnGiven);
  const grid = useMemo(() => tableOf(family, table), [family, table]);
  const places = useMemo(() => grid.rows.map((row) => cellName(grid, row, 0)), [grid]);
  // the rows on the screen: every row of the table, or the ones asked alone
  const shown = useMemo(() => (alone && only && only.length > 0 ? places.filter((place) => only.includes(place)) : places), [alone, only, places]);
  const [drill, setDrill] = useState<Drill>(() =>
    only && only.length > 0 ? startRun(only, new Set(shown.filter((place) => !only.includes(place)))) : startRun(places),
  );
  const [value, setValue] = useState('');
  // Whether a right in this round is from memory: a full round (every row) in which he has not looked at the playground. A new round starts afresh.
  const fromMemory = useRef(!only || only.length === 0);
  // what the round has answered, said to `earn` as one sitting when it ends
  const held = useRef(heldNow());
  useSittingKept(held, sittings);
  const [note, setNote] = useState<Note | null>(null);
  /** The row just graded and how many have been: it flashes (right) or shakes (missed) once, and the key makes a repeat play again. */
  const [fresh, setFresh] = useState<{ place: string; n: number } | null>(null);

  // Opening a row brings its form to the top of the screen, so the question, the answer and Check are all in view.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (drill.open !== null) formRef.current?.scrollIntoView?.({ block: 'start' });
  }, [drill.open]);

  const score = scoreOf(drill);
  useHoldPacks(!score.done);
  const asked = drill.open === null ? null : grid.rows[places.indexOf(drill.open)];

  const tapRow = (place: string) => {
    const state = stateOf(place);
    const label = grid.rows[places.indexOf(place)].label;
    // A row that cannot open says why in words: a refused tap is never only a shake.
    if (state === 'missed') {
      setNote({ text: `${label} was missed, so it stays closed for now. After the last row, "Drill the ones I missed" asks it once more.` });
      return;
    }
    if (state === 'right') {
      setNote({ text: `${label} is already right. It has its answer.` });
      return;
    }
    setValue('');
    setNote(null);
    setDrill((d) => revealCell(d, place));
  };

  const grade = (given: string) => {
    if (drill.open === null) return;
    const place = drill.open;
    const other = places.indexOf(place);
    const item = drillItem(table, family.rows[other], family);
    const right = given.trim() !== '' && checkAnswer(item, given);
    let next = gradeCell(drill, place, right);
    if (!right && !drill.missWritten) {
      next = markMissWritten(next);
      void recordFamilyMiss(keep, table, family);
    }
    noteAnswered(held.current, right);
    if (facts) {
      // a first answer is from memory in a full round until he looks; otherwise a right is help, and only a miss is written
      const how = fromMemory.current ? 'recalled' : 'helped';
      void noteAnswers(facts, [{ fact: factKey(family, table, family.rows[other]), right, how }], Date.now(), family).then(([changed]) => {
        payEarnings(earn, answerEarnings({ right, how, family, ...(changed ? { fact: factChanged(changed) } : {}) }));
      });
    }
    setDrill(next);
    setValue('');
    setFresh({ place, n: (fresh?.n ?? 0) + 1 });
    const look = right || family.picture !== 'array' ? null : factFrom(item.problem);
    setNote({
      mark: right ? 'right' : 'wrong',
      ...(look ? { look } : {}),
      text: right
        ? `Right! ${grid.rows[other].label} = ${item.answer}. Well done.`
        : `Not quite: ${grid.rows[other].label} is missed. A nudge: ${item.hint} It comes back when you drill the ones you missed.`,
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    grade(value);
  };

  // the round is over: one sitting for what it answered (Start again and the missed rows begin the next)
  useEffect(() => {
    if (score.done) endSitting(held.current, earn);
  }, [score.done, earn]);

  const again = (next: Drill, fullRound = false) => {
    fromMemory.current = fullRound;
    setValue('');
    setNote(null);
    setDrill(next);
  };

  function stateOf(place: string): 'right' | 'missed' | 'open' | 'blank' {
    if (drill.kept.has(place) || drill.graded.get(place) === true) return 'right';
    if (drill.graded.get(place) === false) return 'missed';
    return drill.open === place ? 'open' : 'blank';
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sf-muted text-sm">Tap a row, then give the answer with the number tiles or say it.</p>

      {asked && drill.open !== null && (
        <form ref={formRef} onSubmit={submit} className={TABLE_FORM_LOOK}>
          <DoForm
            key={drill.open}
            item={drillItem(table, family.rows[places.indexOf(drill.open)], family)}
            language={language}
            value={value}
            onChange={setValue}
            actions={
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={value.trim() === ''} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
                  Check
                </button>
                <button type="button" onClick={() => grade('')} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                  Not sure
                </button>
              </div>
            }
            onSpoken={(said) => {
              setValue(said);
              if (said !== '') grade(said);
            }}
          />
        </form>
      )}

      {note && (
        <>
          <p role="status" data-testid="drill-note" className="text-sf-text text-lg">
            {note.mark && <MarkIcon mark={note.mark} />} {note.text}
          </p>
          {note.look && (
            <div className="flex">
              <VisualizeIt
                fact={note.look}
                className={`${BUTTON} grow`}
                onOpen={() => {
                  fromMemory.current = false;
                }}
              />
            </div>
          )}
        </>
      )}

      {score.done && (
        <RoundEnd right={score.had} missed={score.missed.length} countTestId="score" paid={paid} onDrillMissed={() => again(drillMissed(drill))}>
          <button type="button" onClick={() => again(startRun(shown), shown.length === places.length)} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
            Start again
          </button>
          {onDone && (
            <button type="button" onClick={onDone} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
              Done
            </button>
          )}
        </RoundEnd>
      )}

      <ul aria-label={`Drill ${lowerFirst(family.words.table(table))}`} className="flex flex-col gap-2">
        {grid.rows.map((row, a) => {
          const place = places[a];
          if (!shown.includes(place)) return null;
          const state = stateOf(place);
          const closed = state === 'right' || state === 'missed';
          const mark: Mark | undefined = state === 'right' ? 'right' : state === 'missed' ? 'wrong' : undefined;
          return (
            <li key={place} data-testid={`row-${row.label}`} data-state={state} {...markAttr(mark)} {...(row.label === ringed ? { 'data-ringed': 'true' } : {})}>
              <button
                key={fresh?.place === place ? `graded-${fresh.n}` : 'row'}
                type="button"
                aria-disabled={closed ? 'true' : undefined}
                aria-current={state === 'open' ? 'true' : undefined}
                onClick={() => tapRow(place)}
                style={TAP}
                className={`w-full flex items-center justify-between gap-3 px-4 rounded-xl border text-sf-text ${closed ? '' : 'active:scale-[0.99] transition-transform'} ${
                  state === 'open'
                    ? 'bg-sf-surface border-sf-primary border-2'
                    : state === 'right'
                      ? MARK_ROW.right
                      : state === 'missed'
                        ? MARK_ROW.wrong
                        : 'bg-sf-surface border-sf-border'
                } ${mark && fresh?.place === place ? MARK_MOTION[mark] : ''} ${row.label === ringed && state !== 'right' ? 'ring-4 ring-sf-primary' : ''}`}
              >
                <span className="text-lg font-bold">{row.label}</span>
                {state === 'right' ? (
                  <span className="text-lg font-bold text-green-600">
                    <MarkIcon mark="right" label="Right: " /> = {row.cells[0].form}
                  </span>
                ) : state === 'missed' ? (
                  <span className="text-lg font-bold text-red-600">
                    <MarkIcon mark="wrong" /> Missed
                  </span>
                ) : (
                  <span className="text-lg">= ?</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
