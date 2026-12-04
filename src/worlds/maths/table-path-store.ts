// src/worlds/maths/table-path-store.ts — Where a table's marks and held pieces are read and written (docs/times-tables-path.md, Story 2): MathsKept.tablePath, by the table's number
// as text. The two writers load the keep, change one table's entry and save in one go; they are for the practice screens, which hold no copy of the keep. The flow holds its own
// copy and saves it whole, so inside the flow a mark goes in through `withMarks` into the flow's own save, never through a writer here (the flow's next save would wipe it).
import { raiseMark, type Piece, type RowMark, type RowMarks } from '../../learn/maths';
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

/** A kept value with one table's entry replaced; every other field, and every other table's entry, is as it was. */
function withEntry(kept: MathsKept, table: number, entry: TablePath): MathsKept {
  return { ...kept, tablePath: { ...kept.tablePath, [String(table)]: entry } };
}

/** What a kept value holds of a table: `{}` for a keep from before the path (every row new, nothing held). */
export function tablePathOf(kept: MathsKept, table: number): TablePath {
  const entry = kept.tablePath?.[String(table)];
  return entry ? structuredClone(entry) : {};
}

/**
 * A kept value with the marks of some rows of one table put through raiseMark (a wrong answer sets look again, a right one only raises); nothing else changes. Pure: the
 * flow uses it inside its own save. `answers` is each row's mark by the row as text.
 */
export function withMarks(kept: MathsKept, table: number, answers: RowMarks): MathsKept {
  const entry = tablePathOf(kept, table);
  const rows: Record<string, RowMark> = { ...entry.rows };
  for (const [row, answer] of Object.entries(answers)) rows[row] = raiseMark(rows[row], answer);
  return withEntry(kept, table, { ...entry, rows });
}

/** A kept value with pieces added to the ones a table holds (the largest only). Pure. */
export function withHeld(kept: MathsKept, table: number, pieces: readonly Piece[]): MathsKept {
  const entry = tablePathOf(kept, table);
  return withEntry(kept, table, { ...entry, held: largest([...(entry.held ?? []), ...pieces]) });
}

/** The one reader: a table's marks and held pieces, `{}` when the keep has none. */
export async function readTablePath(keep: MathsKeep, table: number): Promise<TablePath> {
  return tablePathOf(await keep.load(), table);
}

/** Writer one: sets the marks of some rows of one table, in one load and one save. For a screen that holds no copy of the keep. */
export async function markRows(keep: MathsKeep, table: number, answers: RowMarks): Promise<void> {
  await keep.save(withMarks(await keep.load(), table, answers));
}

/** Writer two: adds held pieces to one table, in one load and one save. A held piece is only ever added to. For a screen that holds no copy of the keep. */
export async function addHeldPieces(keep: MathsKeep, table: number, pieces: readonly Piece[]): Promise<void> {
  await keep.save(withHeld(await keep.load(), table, pieces));
}
