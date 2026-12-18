// src/learn/table-family/path.ts — A table's path to solid as pure code, for any family (docs/times-tables-path.md, Story 1; docs/kestrel-home.md, How today's
// times code maps onto it): the bites and the ladder made from them, the three thresholds of PATH_RULES, the one rule that moves a row's mark, the pieces a round
// passes and holds, the next step of a table and the counts the words need. The bites and the thresholds are the family's (`bites`, `rules.path`). Data and pure
// code: no screen, no storage, no words beyond a step's kind and rows. Nothing here is kept; the app holds the marks and pieces, this reads them.

import type { RoundsFamily } from './family.ts';

/** A row's last mark; a row never answered has none. Look again is `missed`, nearly is right with help, know it is `known`. */
export type RowMark = 'known' | 'nearly' | 'missed';

/** A run of rows of one table, both ends counted: [7, 10] is rows 7, 8, 9 and 10. */
export type Piece = readonly [from: number, to: number];

/** Each answered row's mark, by the row's other factor as text ('7' is 4 × 7 in the 4 times table). */
export type RowMarks = Readonly<Record<string, RowMark>>;

/** The four small pieces that cover a table of 13 rows, the Governor's own example (the times family's `bites`). A family says its own; tuning these is a change here and nowhere else. */
export const BITES: readonly Piece[] = [
  [0, 3],
  [4, 6],
  [7, 10],
  [11, 12],
];

/** After each bite but the first comes its join with everything before it: 0-3, 4-6, 0-6, 7-10, 0-10, 11-12, 0-12. */
export function ladderOf(bites: readonly Piece[]): Piece[] {
  const ladder: Piece[] = [];
  bites.forEach((bite, i) => {
    ladder.push([bite[0], bite[1]]);
    if (i > 0) ladder.push([bites[0][0], bite[1]]);
  });
  return ladder;
}


/** The allowance of a rule for a piece of this many rows: the number for a big piece, or for a bite. */
export interface Allowance {
  /** For a piece of `PATH_RULES.bigPiece` rows or more. */
  piece: number;
  /** For a bite, two to four rows. */
  bite: number;
}

/** The thresholds of the path (a family's `rules.path`): the shape of them. */
export interface PathRules {
  /** A piece this many rows long or longer is held to the `piece` allowances; a shorter one to the `bite` ones. */
  bigPiece: number;
  /** Drill passes a piece when it asked every row and missed at most this many. */
  pass: Allowance;
  /** A piece is ready for Drill with at most this many rows new or look again; more is Fill first. */
  ready: Allowance;
  /** He is struggling at this many misses in a round. Also the rows look again that begin the ladder, with nothing held. */
  struggling: Allowance;
}

/** The thresholds of the path, together and nowhere else (the times family's `rules.path`). No screen writes a number of its own. */
export const PATH_RULES: PathRules = {
  /** A piece this many rows long or longer is held to the `piece` allowances; a shorter one to the `bite` ones. */
  bigPiece: 7,
  /** Drill passes a piece when it asked every row and missed at most this many ("the 12 out of 13"). */
  pass: { piece: 1, bite: 0 },
  /** A piece is ready for Drill with at most this many rows new or look again ("all right ... or a good amount right"); more is Fill first. */
  ready: { piece: 2, bite: 1 },
  /** He is struggling at this many misses in a round: where the round is no longer close. Also the rows look again that begin the ladder, with nothing held. */
  struggling: { piece: 3, bite: 2 },
};

/** The thresholds and the ladder a function reads, given only in a test or a tuning: the family's own are used when none is given. */
export interface PathOptions {
  rules?: PathRules;
  /** The bites the ladder is made of (when no ladder is given). */
  bites?: readonly Piece[];
  ladder?: readonly Piece[];
}

/** How many rows a piece has. */
export const pieceSize = (piece: Piece): number => piece[1] - piece[0] + 1;

/** The number of a pair of allowances that goes with a piece: its own size says whether it is a big piece or a bite. */
export function allowanceFor(allowance: Allowance, piece: Piece, rules: PathRules = PATH_RULES): number {
  return pieceSize(piece) >= rules.bigPiece ? allowance.piece : allowance.bite;
}

/** Is a round at the struggling mark: this many misses over a piece of this many rows (three in a piece of seven or more, two in a bite)? */
export function isStruggling(misses: number, rows: number, rules: PathRules = PATH_RULES): boolean {
  return misses >= (rows >= rules.bigPiece ? rules.struggling.piece : rules.struggling.bite);
}

const RANK: Record<RowMark, number> = { missed: 0, nearly: 1, known: 2 };

/**
 * The one rule that moves a mark: a wrong answer sets look again, and a right answer can only raise a mark (new or look again to nearly or known, nearly to
 * known). `answer` is the mark the answer would give a row on its own: `missed` for a wrong one or Not sure, `nearly` for a right one with help, `known` for a
 * right one from memory. So a Fill never lowers a row he knows, and the only thing that lowers a row is missing it.
 */
export function raiseMark(mark: RowMark | undefined, answer: RowMark): RowMark {
  if (answer === 'missed') return 'missed';
  if (mark === undefined) return answer;
  return RANK[mark] >= RANK[answer] ? mark : answer;
}

/** The ladder a function reads: the one given, else the one made from the bites given, else the one made from the family's own. */
const ladderOfOptions = (family: Pick<RoundsFamily, 'bites'>, options: PathOptions): readonly Piece[] =>
  options.ladder ?? ladderOf(options.bites ?? family.bites);

/** The ladder of a family: made from its bites. Its last step is the whole table. */
export const ladderOfFamily = (family: Pick<RoundsFamily, 'bites'>): readonly Piece[] => ladderOf(family.bites);

const inside = (inner: Piece, outer: Piece): boolean => outer[0] <= inner[0] && inner[1] <= outer[1];

/** Pieces with every piece inside another dropped, the largest only, lowest first. */
function largest(pieces: readonly Piece[]): Piece[] {
  const kept: Piece[] = [];
  pieces.forEach((p, i) => {
    const swallowed = pieces.some((q, j) => j !== i && inside(p, q) && (!inside(q, p) || j < i));
    if (!swallowed) kept.push([p[0], p[1]]);
  });
  return kept.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/**
 * The pieces a full round's first answers pass, merged into what is held. `first` is each asked row's first answer, by the row as text (true is right); a piece
 * is passed when every row of it was asked and at most the piece's allowance (`PATH_RULES.pass`) was missed. Every step of the ladder is checked on its own, so a
 * round of the whole table can pass the pieces inside it. What is held is only ever added to: a later round never removes a piece, and a piece inside another is
 * dropped. Side by side is not joined; only a round that asks both together passes their join. Only a full round should be given: Fill and a round of only the
 * missed rows pass nothing, and the caller does not ask.
 */
export function holdFromRound(
  family: RoundsFamily,
  first: Readonly<Record<string, boolean>>,
  held: readonly Piece[],
  options: PathOptions = {},
): Piece[] {
  const rules = options.rules ?? family.rules.path;
  const passed: Piece[] = [];
  for (const step of ladderOfOptions(family, options)) {
    let misses = 0;
    let asked = true;
    for (let row = step[0]; row <= step[1]; row += 1) {
      const answer = first[String(row)];
      if (answer === undefined) asked = false;
      else if (!answer) misses += 1;
    }
    if (asked && misses <= allowanceFor(rules.pass, step, rules)) passed.push(step);
  }
  return largest([...held, ...passed]);
}

/** The first step of the ladder that is not inside a piece he holds, or null when he holds the whole table. */
export function nextOnLadder(held: readonly Piece[], ladder: readonly Piece[]): Piece | null {
  return ladder.find((step) => !held.some((h) => inside(step, h))) ?? null;
}

/** What a table's next step is read from, as the keep holds it: its marks, its held pieces, and whether it is open and solid. */
export interface TablePathState {
  /** A grown-up has opened it (or the school order has). */
  open: boolean;
  /** Solid by its own tries. A solid table's unmarked rows count as known. */
  solid: boolean;
  marks: RowMarks;
  held: readonly Piece[];
}

/**
 * The next step of a table: none; Math, aimed at the table; or Learn, Fill or Drill on the rows of a piece. `mend` is a Drill of the rows marked look again only (`rows`
 * are those rows, `piece` runs from the first to the last of them), not a piece of the ladder.
 */
export type Step =
  | { kind: 'none' }
  | { kind: 'math' }
  | { kind: 'learn' | 'fill' | 'drill'; piece: Piece; rows: readonly number[]; mend: boolean };

const rowsOf = (piece: Piece): number[] => Array.from({ length: pieceSize(piece) }, (_, i) => piece[0] + i);

/** A row's mark as the path reads it: a solid table's unmarked row is known, an unmarked row of any other is none. */
function markOf(state: TablePathState, row: number): RowMark | undefined {
  return state.marks[String(row)] ?? (state.solid ? 'known' : undefined);
}

/**
 * The next step of a table, a pure function of what is kept. First the piece he is on: with nothing held and fewer than the struggling number of rows marked look
 * again, the whole table; otherwise the first step of the ladder not inside a piece he holds. Then the first line that fits: not open, none; solid with nothing to mend,
 * none; solid or the whole table held with rows to mend, Drill those rows only; the whole table held, Math; a piece with no marked row, Learn; more rows of it new or look
 * again than its Fill allowance, Fill; anything else, Drill.
 */
export function nextStep(family: RoundsFamily, state: TablePathState, options: PathOptions = {}): Step {
  const rules = options.rules ?? family.rules.path;
  const ladder = ladderOfOptions(family, options);
  const whole = ladder[ladder.length - 1];
  if (!state.open || !whole) return { kind: 'none' };
  const all = rowsOf(whole);
  const missed = all.filter((row) => markOf(state, row) === 'missed');
  const wholeHeld = state.held.some((h) => inside(whole, h));
  if (state.solid && missed.length === 0) return { kind: 'none' };
  if ((state.solid || wholeHeld) && missed.length > 0) {
    return { kind: 'drill', piece: [missed[0], missed[missed.length - 1]], rows: missed, mend: true };
  }
  if (wholeHeld) return { kind: 'math' };

  const piece = state.held.length === 0 && missed.length < rules.struggling.piece ? whole : (nextOnLadder(state.held, ladder) ?? whole);
  const rows = rowsOf(piece);
  if (rows.every((row) => markOf(state, row) === undefined)) return { kind: 'learn', piece, rows, mend: false };
  const notThere = rows.filter((row) => {
    const mark = markOf(state, row);
    return mark === undefined || mark === 'missed';
  }).length;
  if (notThere > allowanceFor(rules.ready, piece, rules)) return { kind: 'fill', piece, rows, mend: false };
  return { kind: 'drill', piece, rows, mend: false };
}

/** The counts the words need, of one table. */
export interface MarkCounts {
  known: number;
  nearly: number;
  missed: number;
  /** Rows with no mark (never answered). */
  fresh: number;
  /** Rows of the table inside a held piece. */
  held: number;
  /** Rows in the table. */
  rows: number;
}

/** How many rows are known, nearly, look again and new, and how many he holds ("You know 8 of 13"). A solid table's unmarked rows count as known. */
export function markCounts(family: RoundsFamily, state: TablePathState, options: PathOptions = {}): MarkCounts {
  const whole = ladderOfOptions(family, options).at(-1);
  const counts: MarkCounts = { known: 0, nearly: 0, missed: 0, fresh: 0, held: 0, rows: 0 };
  if (!whole) return counts;
  for (const row of rowsOf(whole)) {
    counts.rows += 1;
    const mark = markOf(state, row);
    if (mark === undefined) counts.fresh += 1;
    else counts[mark] += 1;
    if (state.held.some((h) => h[0] <= row && row <= h[1])) counts.held += 1;
  }
  return counts;
}

