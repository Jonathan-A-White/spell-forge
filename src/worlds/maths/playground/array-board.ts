// src/worlds/maths/playground/array-board.ts — The array board's rules (docs/times-tables-playground.md): a times fact as rows of dots, finger to peg and
// the snap with its give, the turn, the gutter's counts and the size of the board for a window. Pure code: no React, no layout, no storage.
// Lengths are in pixels unless a name says units; one unit is the distance between two pegs.

import { factOf } from '../../../learn/maths';

/** A fact as the picture draws it: `rows` rows of `cols` dots. `a × b` is `a` rows of `b` (the reading Common Core 3.OA.A.1 teaches first). */
export interface Fact {
  rows: number;
  cols: number;
}

/** A point on the board's drawing, in pixels from the drawing's top-left corner. */
export interface Point {
  x: number;
  y: number;
}

/** The most rows, and the most dots in a row: the board is 12 by 12 pegs. */
export const MAX_SIDE = 12;

/**
 * The board's fixed shape, in units of one peg: the left ruler, the top ruler, the gutter at the right-hand end, and the room under the last row, which is
 * what keeps the grip (a circle centred on the corner, so half of it lies below the 12th row at 12 × 12) whole inside the drawing.
 */
export const LAYOUT = { left: 1, top: 0.85, gutter: 1.7, bottom: 0.5 } as const;

/** The width and the height of the whole drawing, in units. */
export const VIEW_WIDTH = LAYOUT.left + MAX_SIDE + LAYOUT.gutter;
export const VIEW_HEIGHT = LAYOUT.top + MAX_SIDE + LAYOUT.bottom;

/** Pixels of give on each side of a line between two pegs, so that a finger at rest on a line does not make the picture flicker. */
export const GIVE_PX = 4;

/** The smallest distance between pegs, whatever the window. */
export const MIN_PITCH = 18;

/** What Android's bar keeps at the foot of the window (src/index.css), and what the parts around the board take of the window's height. */
const FLOOR_PX = 48;
const OTHER_PARTS_PX = 388;
/** The space left and right of the board that the width rule keeps: 16 + 16 of edge, 24 of ruler, 40 of gutter. */
const SIDES_PX = 96;

const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));

/** The fact of a problem written as timesFact writes it ('2 × 4 = ?' is 2 rows of 4), or null when the problem is no times fact. */
export function factFrom(problem: string): Fact | null {
  const factors = factOf(problem);
  return factors ? { rows: factors[0], cols: factors[1] } : null;
}

/** How many dots there are in all. */
export const productOf = (fact: Fact): number => fact.rows * fact.cols;

/** True when the two are the one fact, the same way round. */
export const sameFact = (a: Fact, b: Fact): boolean => a.rows === b.rows && a.cols === b.cols;

/** The same dots turned a quarter: b rows of a. */
export const turn = (fact: Fact): Fact => ({ rows: fact.cols, cols: fact.rows });

/** The count so far at the end of each lit row: 4, 8 for 2 × 4. Empty with no rows; a row of nothing counts 0. */
export function gutterCounts(fact: Fact): number[] {
  return Array.from({ length: fact.rows }, (_, row) => fact.cols * (row + 1));
}

/**
 * Where one axis of a point lands: the number of the peg it is over (1 to 12), 0 when it is on the ruler or before it, 12 when past the far edge.
 * `units` is the distance from the board's near edge in pegs; a point inside the give of the line between `current` and its neighbour keeps `current`.
 */
function snapAxis(units: number, pitch: number, current: number, give: number): number {
  const next = clamp(Math.floor(units) + 1, 0, MAX_SIDE);
  if (next === current) return current;
  // peg k covers units k - 1 to k, so the line above `current` is at `current` and the one below it at `current - 1`
  const line = next > current ? current : current - 1;
  return Math.abs(units - line) * pitch <= give ? current : next;
}

/**
 * The fact a finger at `point` makes, given the fact the picture shows now: the corner goes under the finger, snapping to a whole peg when the finger
 * crosses the middle between two, with `give` pixels of hold on a line. The rulers are zero and the far edges are 12. `pitch` is pixels between pegs.
 */
export function pointToFact(point: Point, pitch: number, current: Fact, give: number = GIVE_PX): Fact {
  return {
    rows: snapAxis((point.y - LAYOUT.top * pitch) / pitch, pitch, current.rows, give),
    cols: snapAxis((point.x - LAYOUT.left * pitch) / pitch, pitch, current.cols, give),
  };
}

/** The middle of the peg that is the corner of a fact (the middle of the ruler's cell for a 0), the point pointToFact reads as that fact. */
export function pegCenter(fact: Fact, pitch: number): Point {
  return {
    x: (fact.cols === 0 ? LAYOUT.left / 2 : LAYOUT.left + fact.cols - 0.5) * pitch,
    y: (fact.rows === 0 ? LAYOUT.top / 2 : LAYOUT.top + fact.rows - 0.5) * pitch,
  };
}

/**
 * How far apart the pegs are, in pixels, for a window: the smaller of what the width allows (floor((width - 96) / 12)) and what the height leaves
 * once the other parts are laid out, and never under 18. 22 at 360 × 740, 24 at 390 × 844, 26 at 412 × 892.
 */
export function boardPitch(width: number, height: number): number {
  const byWidth = Math.floor((width - SIDES_PX) / MAX_SIDE);
  const byHeight = Math.floor((height - FLOOR_PX - OTHER_PARTS_PX) / VIEW_HEIGHT);
  return Math.max(MIN_PITCH, Math.min(byWidth, byHeight));
}
