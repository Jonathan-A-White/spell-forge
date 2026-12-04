// src/worlds/maths/table-marks.tsx — the one look of right and wrong on a times table's Fill and Drill (mw-g2cslw4.24, with Drill's own Missed/Right of mw-g2cslw4.21): a mark is a
// colour AND a symbol (a tick or a cross), never the colour alone and never only the line of words. A right row turns green with a tick, flashing once (animate-sf-mark-right) and then
// settling to a light green; a wrong row, and in Fill its tile, is red with a cross and shakes once (animate-sf-shake). Both animations are tokens of index.css, so reduced motion
// (the page's prefers-reduced-motion rule) cuts them to nothing and the colour and the symbol stay. Fill and Drill both draw their marks here: do not fork a second look.
import type { ReactNode } from 'react';
import { COLOUR_OF, type Mark } from './table-mark-looks';

const SYMBOL: Record<Mark, string> = { right: '✓', wrong: '✗' };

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
    : `font-bold ${COLOUR_OF[mark]}`;
  return (
    <span data-mark-icon={mark} className={look}>
      <span aria-hidden="true">{SYMBOL[mark]}</span>
      {label !== undefined && <span className="sr-only">{label}</span>}
    </span>
  );
}
