// src/worlds/maths/table-marks.tsx — the one look of right and wrong on a times table's Fill and Drill (mw-g2cslw4.24, with Drill's own Missed/Right of mw-g2cslw4.21): a mark is a
// colour AND a symbol (a tick or a cross), never the colour alone and never only the line of words. A right row turns green with a tick, flashing once (animate-sf-mark-right) and then
// settling to a light green; a wrong row, and in Fill its tile, is red with a cross and shakes once (animate-sf-shake). Both animations are tokens of index.css, so reduced motion
// (the page's prefers-reduced-motion rule) cuts them to nothing and the colour and the symbol stay. Fill and Drill both draw their marks here: do not fork a second look.
import type { ReactNode } from 'react';

export type Mark = 'right' | 'wrong';

/** What a marked row's button wears: the colour (a light wash and a border), the same in Fill and in Drill. */
export const MARK_ROW: Record<Mark, string> = {
  right: 'bg-green-600/10 border-green-600',
  wrong: 'bg-red-600/15 border-red-600 border-2',
};

/** What a wrong tile wears (Fill): the same red as its row. */
export const MARK_TILE_WRONG = 'bg-red-600/15 border-red-600 border-2';

/** The one flash of a row just made right, and the shake of one just made wrong. */
export const MARK_MOTION: Record<Mark, string> = {
  right: 'animate-sf-mark-right',
  wrong: 'animate-sf-shake',
};

const SYMBOL: Record<Mark, string> = { right: '✓', wrong: '✗' };
const COLOUR: Record<Mark, string> = { right: 'text-green-600', wrong: 'text-red-600' };

interface MarkIconProps {
  mark: Mark;
  /** What a screen reader hears for it ("Right: "); the symbol itself is hidden from it. Absent: nothing is read (the words beside it say it). */
  label?: string;
  /** A small round badge on the corner of its box (a tile), not a symbol in the line. */
  badge?: boolean;
}

/** The tick or the cross. */
export function MarkIcon({ mark, label, badge = false }: MarkIconProps): ReactNode {
  const look = badge
    ? `absolute -top-2 -right-2 w-5 h-5 flex items-center justify-center rounded-full text-xs leading-none text-white ${mark === 'right' ? 'bg-green-600' : 'bg-red-600'}`
    : `font-bold ${COLOUR[mark]}`;
  return (
    <span data-mark-icon={mark} className={look}>
      <span aria-hidden="true">{SYMBOL[mark]}</span>
      {label !== undefined && <span className="sr-only">{label}</span>}
    </span>
  );
}

/** The attribute a marked row or tile carries, or none for one with no mark: what the tests and the screenshots read. */
export function markAttr(mark: Mark | undefined): { 'data-mark'?: Mark } {
  return mark === undefined ? {} : { 'data-mark': mark };
}
