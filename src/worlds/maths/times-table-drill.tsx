// src/worlds/maths/times-table-drill.tsx — Drill on one times table (Kestrel, mw-g2cslw4.5): the 13 rows with their products blank; he taps a row and gives the
// answer by number tiles or by voice (DoForm, ask-forms.tsx), and the phone checks it (checkAnswer, never self-graded). A right answer fills the row with its
// product; a wrong one (or "Not sure") shows the hint and leaves the row blank; when every row is graded the score reads "N of M" and "Drill the missed again"
// asks only the missed rows. The run is learn-kit/table's (startRun, gradeCell, scoreOf, drillMissed). Counting (design decision 4, option A, still to be confirmed by the Governor): a run's first
// miss writes one uncounted try for the table (recordTableMiss, maths-flow.ts) and rights here never count, so practice cannot make a table solid.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { cellName, drillMissed, gradeCell, markMissWritten, revealCell, scoreOf, startRun, type Drill } from 'learn-kit/table';
import { checkAnswer, timesTable } from '../../learn/maths';
import { DoForm } from './ask-forms';
import { recordTableMiss } from './maths-flow';
import type { MathsKeep } from './maths-store';
import { MARK_MOTION, MARK_ROW, markAttr, type Mark } from './table-mark-looks';
import { MarkIcon } from './table-marks';
import { drillItem } from './times-tables-list';

export interface TableDrillProps {
  table: number;
  /** The child's keep: where a run's first miss is written. */
  keep: MathsKeep;
  /** The app language the problem is spoken in; English when absent. */
  language?: string;
  /** The label of the row to ring ('4 × 2'): where "Practice the x4 table" starts. A ring shows no product and asks nothing; the row is tapped as any other. */
  ringed?: string;
  /** Leave Drill (the list of tables again). */
  onDone?: () => void;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform disabled:opacity-50';

/** What the status line says: the answer just given, or why a tapped row does not open. */
type Note = { text: string; mark?: Mark };

export function TableDrill({ table, keep, language = 'en', ringed, onDone }: TableDrillProps) {
  const grid = useMemo(() => timesTable(table), [table]);
  const places = useMemo(() => grid.rows.map((row) => cellName(grid, row, 0)), [grid]);
  const [drill, setDrill] = useState<Drill>(() => startRun(places));
  const [value, setValue] = useState('');
  const [note, setNote] = useState<Note | null>(null);
  /** The row just graded and how many have been: it flashes (right) or shakes (missed) once, and the key makes a repeat play again. */
  const [fresh, setFresh] = useState<{ place: string; n: number } | null>(null);

  // Opening a row brings its form to the top of the screen, so the question, the answer and Check are all in view.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (drill.open !== null) formRef.current?.scrollIntoView?.({ block: 'start' });
  }, [drill.open]);

  const score = scoreOf(drill);
  const asked = drill.open === null ? null : grid.rows[places.indexOf(drill.open)];

  const tapRow = (place: string) => {
    const state = stateOf(place);
    const label = grid.rows[places.indexOf(place)].label;
    // A row that cannot open says why in words: a refused tap is never only a shake.
    if (state === 'missed') {
      setNote({ text: `${label} was missed, so it stays closed for now. After the last row, "Drill the missed again" asks it once more.` });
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
    const item = drillItem(table, other);
    const right = given.trim() !== '' && checkAnswer(item, given);
    let next = gradeCell(drill, place, right);
    if (!right && !drill.missWritten) {
      next = markMissWritten(next);
      void recordTableMiss(keep, table);
    }
    setDrill(next);
    setValue('');
    setFresh({ place, n: (fresh?.n ?? 0) + 1 });
    setNote({
      mark: right ? 'right' : 'wrong',
      text: right
        ? `Right! ${grid.rows[other].label} = ${item.answer}. Well done.`
        : `Not quite: ${grid.rows[other].label} is missed. A nudge: ${item.hint} It comes back when you drill the missed again.`,
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    grade(value);
  };

  const again = (next: Drill) => {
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
        <form ref={formRef} onSubmit={submit} className="sf-turn flex flex-col gap-3 p-3 rounded-xl bg-sf-surface border border-sf-border">
          <DoForm
            key={drill.open}
            item={drillItem(table, places.indexOf(drill.open))}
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
        <p role="status" data-testid="drill-note" className="text-sf-text text-lg">
          {note.mark && <MarkIcon mark={note.mark} />} {note.text}
        </p>
      )}

      {score.done && (
        <div className="flex flex-col gap-2 p-3 rounded-xl bg-sf-surface border border-sf-border">
          <p className="text-sf-muted text-sm">Your score</p>
          <p data-testid="score" className="text-sf-heading text-2xl font-bold">{`${score.had} of ${score.of}`}</p>
          <div className="flex flex-wrap gap-2">
            {score.missed.length > 0 && (
              <button type="button" onClick={() => again(drillMissed(drill))} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
                Drill the missed again
              </button>
            )}
            <button type="button" onClick={() => again(startRun(places))} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
              Start again
            </button>
            {onDone && (
              <button type="button" onClick={onDone} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                Done
              </button>
            )}
          </div>
        </div>
      )}

      <ul aria-label={`Drill the ${table} times table`} className="flex flex-col gap-2">
        {grid.rows.map((row, a) => {
          const place = places[a];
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
