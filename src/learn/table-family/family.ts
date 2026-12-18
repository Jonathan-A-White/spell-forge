// src/learn/table-family/family.ts — What a table family is (docs/kestrel-home.md, What a table family is): an operation and everything that follows
// from it, as data. No screen and no storage; the functions that take a family are facts.ts, open.ts, grid.ts, path.ts, sets.ts and timed.ts, the same for
// every family.

import type { Piece, PathRules } from './path.ts';
import type { SetRules } from './sets.ts';
import type { TimedRules } from './timed.ts';

/** A row of a table as it is written, and its answer: (4, 7) of times is 4 × 7 = 28; of divide, 28 ÷ 4 = 7. */
export interface FamilyFact {
  left: number;
  right: number;
  answer: number;
}

/** The fast rule's numbers (facts.ts, `fastTime`, `noteFact`, `tableFast`). */
export interface FactRules {
  /** Time to think, in ms, for any fact. */
  think: number;
  /** Time for each tap its answer needs, in ms. */
  tap: number;
  /** How many right answers in a row in Time me, each inside the fast time, make a fact fast. */
  inARow: number;
  /** How many facts of a table may be not fast for the table still to be fast. */
  allow: number;
}

/** Every word that names the family, a table or a fact. */
export interface FamilyWords {
  /** The family: 'Times tables'. */
  readonly name: string;
  /** A table: 'The 4 times table'. */
  table(table: number): string;
  /** A table, short: '×4'. */
  short(table: number): string;
  /** A row of a table, said: '4 times 7 is 28'. */
  said(table: number, row: number): string;
}

export interface TableFamily {
  /** 'times', 'divide', 'add', 'subtract': what its progress is kept under. */
  readonly id: string;
  /** The sign between the numbers: '×'. */
  readonly sign: string;
  /** The letter between the numbers of a fact's key: 'x' gives '4x7'. */
  readonly code: string;
  /** The tables there are: 0 to 12. */
  readonly tables: readonly number[];
  /** The rows of every table: 0 to 12. */
  readonly rows: readonly number[];
  /** The order the tables open in. A table not in it (×0) is opened by a grown-up and is not needed for solid. */
  readonly order: readonly number[];
  /** 4 × 7 and 7 × 4 are one fact, in two tables. False for divide and subtract: each fact is in one table. */
  readonly commutes: boolean;
  /** A row of a table as it is written, and its answer. */
  fact(table: number, row: number): FamilyFact;
  /** The nudge of a table. Never the answer. */
  hint(table: number): string;
  /** The numbers. The path's, the set's and the timed round's join `fast` when those take a family (story family-rounds). */
  readonly rules: { readonly fast: FactRules };
  /** Every word that names the family, a table or a fact. */
  readonly words: FamilyWords;
  /** The picture that explains a fact: the array board for times. None: no "Visualize it", no "Playground". */
  readonly picture?: 'array';
}

/**
 * A family the rounds are made for: its bites (the small pieces a table is learned in; the ladder is made from them) and the numbers of its path, its set of 10
 * and its timed round, beside the fast rule. What the path (path.ts), the set (sets.ts) and the timed round (timed.ts) take.
 */
export interface RoundsFamily extends TableFamily {
  /** The small pieces a table is learned in, each a run of rows; the ladder is made from them (`ladderOf`) and its last step is the whole table. */
  readonly bites: readonly Piece[];
  readonly rules: { readonly fast: FactRules; readonly path: PathRules; readonly sets: SetRules; readonly timed: TimedRules };
}
