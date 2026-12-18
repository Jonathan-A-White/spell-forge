// src/worlds/maths/table-strip.tsx — The strip of a times table (docs/times-tables-path.md, "The progress picture", mw-g2cslw4.46): one picture, drawn the same wherever a table is
// shown. Thirteen cells, one for each row, in the four groups of BITES with a wider gap between groups; a cell is a row's mark told by shape and sign as well as colour (empty is new,
// a half fill is nearly, a tick is know it, a cross is look again; the tick and the cross are table-marks.tsx's, the marks of Fill and Drill); a line under the cells runs under every
// piece he holds; the marks at the right-hand end are the steps to solid, `right` of them filled as `right` less the steps left, and a solid table has the word Solid there instead.
// For a screen reader the strip is one image with one label in words (stripReading's), and its cells are not buttons. What it reads, and every word it says, comes from
// times-tables-list.ts (stripReading), so no number is written here. The strip of a table of another family is the same picture over that family's rows and bites.
import { Fragment } from 'react';
import { TIMES, type SolidRule } from '../../learn/maths';
import type { RoundsFamily } from '../../learn/table-family';
import type { TablePath } from './maths-store';
import { MarkIcon } from './table-marks';
import { stripReading, type CellState } from './times-tables-list';

/** What each state looks like besides its sign: a tick and a cross are marks, a half fill and an empty cell are shapes. */
const SHAPE: Record<CellState, 'tick' | 'half' | 'cross' | 'empty'> = {
  known: 'tick',
  nearly: 'half',
  missed: 'cross',
  new: 'empty',
};

const BOX: Record<CellState, string> = {
  known: 'border-green-600 bg-green-600/20',
  nearly: 'border-amber-600',
  missed: 'border-red-600 bg-red-600/15',
  new: 'border-dashed border-sf-border-strong',
};

/** The lower half of a nearly cell filled, a half-full cell. */
const HALF = {
  background: 'linear-gradient(to top, rgb(217 119 6 / 0.55) 50%, transparent 50%)',
} as const;

/** One cell's box: its colour, and its sign or shape. */
function CellBox({ state }: { state: CellState }) {
  return (
    <span
      data-shape={SHAPE[state]}
      className={`flex h-4 w-full items-center justify-center rounded-sm border text-[10px] leading-none ${BOX[state]}`}
      style={state === 'nearly' ? HALF : undefined}
    >
      {state === 'known' && <MarkIcon mark="right" />}
      {state === 'missed' && <MarkIcon mark="wrong" />}
    </span>
  );
}

export interface TableStripProps {
  table: number;
  /** The table's marks and held pieces; `{}` for a keep from before the path (every row new, nothing held). */
  path: TablePath;
  /** The table's tries in Math, oldest first. */
  tries: readonly boolean[];
  /** The rule the table goes solid by. */
  rule: SolidRule;
  /** The table's family: its rows, its bites and how it names a table. Times when absent. */
  family?: RoundsFamily;
}

/** The strip: 13 cells in four groups, the line under what he holds, and the steps to solid, as one image. */
export function TableStrip({ table, path, tries, rule, family = TIMES }: TableStripProps) {
  const reading = stripReading(table, path, tries, rule, family);
  const stateOf = (row: number): CellState => reading.states[family.rows.indexOf(row)] ?? 'new';
  const heldRow = (row: number) => reading.held.some((piece) => piece[0] <= row && row <= piece[1]);
  // the gap between two groups is held when one piece covers the row before it and the row after it
  const joinHeld = (before: number, after: number) => reading.held.some((piece) => piece[0] <= before && after <= piece[1]);
  return (
    <div role="img" aria-label={reading.label} data-testid="table-strip" data-solid={String(reading.solid)} className="flex w-full items-start gap-3">
      <div className="flex min-w-0 shrink items-start">
        {family.bites.map(([from, to], group) => (
          <Fragment key={from}>
            {group > 0 && (
              <span data-join data-held={String(joinHeld(from - 1, from))} className="flex w-2 shrink-0 flex-col" aria-hidden="true">
                <span className="h-4" />
                <span className={`mt-0.5 h-0.5 ${joinHeld(from - 1, from) ? 'bg-sf-primary' : 'bg-transparent'}`} />
              </span>
            )}
            <span data-group={group} className="flex min-w-0 shrink items-start">
              {Array.from({ length: to - from + 1 }, (_, k) => from + k).map((row) => (
                <span
                  key={row}
                  data-row={row}
                  data-state={stateOf(row)}
                  data-shape={SHAPE[stateOf(row)]}
                  data-held={String(heldRow(row))}
                  className="flex w-4 min-w-0 shrink flex-col px-px"
                  aria-hidden="true"
                >
                  <CellBox state={stateOf(row)} />
                  <span className={`mt-0.5 h-0.5 ${heldRow(row) ? 'bg-sf-primary' : 'bg-transparent'}`} />
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </div>
      {reading.solid ? (
        <span data-testid="strip-solid" className="shrink-0 text-sm font-bold leading-4 text-green-700">
          Solid
        </span>
      ) : (
        <span className="flex shrink-0 items-start gap-0.5 text-xs leading-4 text-sf-primary" aria-hidden="true">
          {Array.from({ length: reading.marks }, (_, i) => {
            const filled = i < reading.marks - reading.left;
            return (
              <span key={i} data-end-mark data-filled={String(filled)}>
                {filled ? '◆' : '◇'}
              </span>
            );
          })}
        </span>
      )}
    </div>
  );
}

/** The words of the four cells, in the order the key shows them. */
const KEY: readonly (readonly [CellState, string])[] = [
  ['known', 'Know it'],
  ['nearly', 'Nearly'],
  ['missed', 'Look again'],
  ['new', 'New'],
];

/** The key of four cells with their words, shown once on the list under the chips. */
export function StripKey() {
  return (
    <ul data-testid="strip-key" aria-label="What a cell means" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-sf-muted">
      {KEY.map(([state, word]) => (
        <li key={state} data-key={state} className="flex items-center gap-1">
          <span className="inline-flex w-4">
            <CellBox state={state} />
          </span>
          <span>{word}</span>
        </li>
      ))}
    </ul>
  );
}
