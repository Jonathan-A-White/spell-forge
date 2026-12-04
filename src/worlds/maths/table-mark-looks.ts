// src/worlds/maths/table-mark-looks.ts — the classes and the attribute of a marked row or tile (mw-g2cslw4.24), apart from the icon component of table-marks.tsx so that file only exports components.
// Fill and Drill both take their marks from here: one look of right and wrong, never a second one.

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

/** The attribute a marked row or tile carries, or none for one with no mark: what the tests and the screenshots read. */
export function markAttr(mark: Mark | undefined): { 'data-mark'?: Mark } {
  return mark === undefined ? {} : { 'data-mark': mark };
}

/** The colour of a mark's symbol in a line. */
export const COLOUR_OF: Record<Mark, string> = { right: 'text-green-600', wrong: 'text-red-600' };
