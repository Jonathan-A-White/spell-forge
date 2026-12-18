// src/learn/maths/times-table-path.ts — The times tables' path to solid as pure code (docs/times-tables-path.md, Story 1): the bites and the ladder made from them, the three
// thresholds in PATH_RULES, the one rule that moves a row's mark, the pieces a round passes and holds, the next step of a table and the steps left to solid. The times family
// bound to src/learn/table-family/path.ts, every name the one the app has always imported. Data and pure code: no screen, no storage, no words beyond a step's kind and rows.
// Nothing here is kept; MathsKept holds the marks and pieces, this reads them.

import { triesSolid } from '../solid-rule.ts';
import * as family from '../table-family/index.ts';
import type { Allowance, MarkCounts, PathOptions, PathRules, Piece, RowMark, Step, TablePathState } from '../table-family/index.ts';
import { TIMES } from './families/times.ts';
import type { SolidRule } from './items.ts';

export type { Allowance, MarkCounts, PathOptions, Piece, RowMark, RowMarks, Step, TablePathState } from '../table-family/index.ts';

/** The four small pieces that cover a table, the Governor's own example (the times family's `bites`). Tuning a bite is a change in src/learn/table-family/path.ts and nowhere else. */
export const BITES: readonly Piece[] = TIMES.bites;

/** After each bite but the first comes its join with everything before it: 0-3, 4-6, 0-6, 7-10, 0-10, 11-12, 0-12. */
export const ladderOf: (bites: readonly Piece[]) => Piece[] = family.ladderOf;

/** The ladder made from BITES. Its last step is the whole table. */
export const LADDER: readonly Piece[] = family.ladderOfFamily(TIMES);

/** The thresholds of the path, together and nowhere else (the times family's `rules.path`). No screen writes a number of its own. */
export const PATH_RULES: PathRules = TIMES.rules.path;

/** How many rows a piece has. */
export const pieceSize: (piece: Piece) => number = family.pieceSize;

/** The number of a pair of allowances that goes with a piece: its own size says whether it is a big piece or a bite. */
export const allowanceFor = (allowance: Allowance, piece: Piece, rules: PathRules = PATH_RULES): number => family.allowanceFor(allowance, piece, rules);

/** Is a round at the struggling mark: this many misses over a piece of this many rows (three in a piece of seven or more, two in a bite)? */
export const isStruggling = (misses: number, rows: number, rules: PathRules = PATH_RULES): boolean => family.isStruggling(misses, rows, rules);

/** The one rule that moves a mark: a wrong answer sets look again, and a right answer can only raise a mark (family.raiseMark: the rule is written there). */
export const raiseMark: (mark: RowMark | undefined, answer: RowMark) => RowMark = family.raiseMark;

/** The pieces a full round's first answers pass, merged into what is held (family.holdFromRound, with the times family's ladder). */
export const holdFromRound = (first: Readonly<Record<string, boolean>>, held: readonly Piece[], options: PathOptions = {}): Piece[] =>
  family.holdFromRound(TIMES, first, held, options);

/** The first step of the ladder that is not inside a piece he holds, or null when he holds the whole table. */
export const nextOnLadder = (held: readonly Piece[], ladder: readonly Piece[] = LADDER): Piece | null => family.nextOnLadder(held, ladder);

/** The next step of a table, a pure function of what is kept (family.nextStep, with the times family's ladder and thresholds). */
export const nextStep = (state: TablePathState, options: PathOptions = {}): Step => family.nextStep(TIMES, state, options);

/** How many rows are known, nearly, look again and new, and how many he holds ("You know 8 of 13"). A solid table's unmarked rows count as known. */
export const markCounts = (state: TablePathState, options: PathOptions = {}): MarkCounts => family.markCounts(TIMES, state, options);

/**
 * How far a table is from solid, as one number: the fewest right answers in a row that would make it solid, the smallest `k` for which the last `of - k` tries hold at
 * least `right - k` rights (tries oldest first, as the keep holds them). It is 0 exactly when the rule's `right` of the last `of` are right; every counted right lowers it
 * by exactly one, and a miss never lowers it. Both numbers come from the rule given.
 */
export function rightsToSolid(tries: readonly boolean[], rule: SolidRule): number {
  for (let k = 0; k < rule.right; k += 1) {
    const window = rule.of - k;
    if (window > 0 && triesSolid(tries, { right: rule.right - k, of: window })) return k;
  }
  return rule.right;
}
