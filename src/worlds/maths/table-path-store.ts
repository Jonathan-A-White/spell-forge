// src/worlds/maths/table-path-store.ts — Where a table's marks and held pieces are read and written (docs/times-tables-path.md, Story 2): MathsKept.tablePath, by the table's number
// as text. The two writers load the keep, change one table's entry and save in one go; they are for the practice screens, which hold no copy of the keep. The flow holds its own
// copy and saves it whole, so inside the flow a mark goes in through `withMarks` into the flow's own save, never through a writer here (the flow's next save would wipe it).
// Each takes a family (times when none is named) and reaches its part through the lens (family-store.ts): times's at the keep's top level, another's under families.<id>.
import { TIMES, raiseMark, type Piece, type RowMark, type RowMarks } from '../../learn/maths';
import { tableKey, type TableFamily } from '../../learn/table-family';
import { familyPartOf, withFamilyPart } from './family-store';
import type { MathsKeep, MathsKept, TablePath } from './maths-store';

const inside = (inner: Piece, outer: Piece): boolean => outer[0] <= inner[0] && inner[1] <= outer[1];

/** The pieces with every piece inside another dropped, the largest only, lowest first (an equal piece is kept once). */
function largest(pieces: readonly Piece[]): Piece[] {
  const kept: Piece[] = [];
  pieces.forEach((p, i) => {
    const swallowed = pieces.some((q, j) => j !== i && inside(p, q) && (!inside(q, p) || j < i));
    if (!swallowed) kept.push([p[0], p[1]]);
  });
  return kept.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** A kept value with one table's entry of a family replaced; every other field, every other table's entry and every other family's part, is as it was. */
function withEntry(kept: MathsKept, table: number, entry: TablePath, family: TableFamily): MathsKept {
  const part = familyPartOf(kept, family);
  return withFamilyPart(kept, family, { ...part, tablePath: { ...part.tablePath, [tableKey(family, table)]: entry } });
}

/** What a kept value holds of a table of a family: `{}` for a keep from before the path (every row new, nothing held). */
export function tablePathOf(kept: MathsKept, table: number, family: TableFamily = TIMES): TablePath {
  return familyPartOf(kept, family).tablePath?.[tableKey(family, table)] ?? {};
}

/**
 * A kept value with the marks of some rows of one table put through raiseMark (a wrong answer sets look again, a right one only raises); nothing else changes. Pure: the
 * flow uses it inside its own save. `answers` is each row's mark by the row as text.
 */
export function withMarks(kept: MathsKept, table: number, answers: RowMarks, family: TableFamily = TIMES): MathsKept {
  const entry = tablePathOf(kept, table, family);
  const rows: Record<string, RowMark> = { ...entry.rows };
  for (const [row, answer] of Object.entries(answers)) rows[row] = raiseMark(rows[row], answer);
  return withEntry(kept, table, { ...entry, rows }, family);
}

/** A kept value with pieces added to the ones a table holds (the largest only). Pure. */
export function withHeld(kept: MathsKept, table: number, pieces: readonly Piece[], family: TableFamily = TIMES): MathsKept {
  const entry = tablePathOf(kept, table, family);
  return withEntry(kept, table, { ...entry, held: largest([...(entry.held ?? []), ...pieces]) }, family);
}

/** The one reader: a table's marks and held pieces, `{}` when the keep has none. */
export async function readTablePath(keep: MathsKeep, table: number, family: TableFamily = TIMES): Promise<TablePath> {
  return tablePathOf(await keep.load(), table, family);
}

/** Writer one: sets the marks of some rows of one table, in one load and one save. For a screen that holds no copy of the keep. */
export async function markRows(keep: MathsKeep, table: number, answers: RowMarks, family: TableFamily = TIMES): Promise<void> {
  await keep.save(withMarks(await keep.load(), table, answers, family));
}

/** Writer two: adds held pieces to one table, in one load and one save. A held piece is only ever added to. For a screen that holds no copy of the keep. */
export async function addHeldPieces(keep: MathsKeep, table: number, pieces: readonly Piece[], family: TableFamily = TIMES): Promise<void> {
  await keep.save(withHeld(await keep.load(), table, pieces, family));
}
