// src/worlds/maths/practice-table.ts — "Practice the x4 table" (Kestrel, mw-g2cslw4.6): after a wrong times fact in Math or in a homework probe, the table of
// the fact opens in Drill with the row of that fact ringed. Drill, never Learn: Drill blanks the products, so this hands over no answer. The fact is read
// by readFact of the family (the homework problem is not one of a node's listed ones, so nodeForProblem cannot name it); a place names its family, absent is times. Pure code but for the held
// place, which the family's screen takes when it opens (times-tables-place.ts).

import type { Levels } from 'learn-kit/table';
import { TIMES } from '../../learn/maths';
import { needOf, readFact, type TableFamily } from '../../learn/table-family';
import { openView, type ViewId } from '../../shell/worlds';
import { clearPlace, holdPlace } from './times-tables-place';
import { rowLabel } from './times-tables-list';

/** Where to practise: the table, and the label of its row that is the fact ('4 × 2' for the fact 2 × 4 of the 4 times table). */
export interface PracticeTable {
  table: number;
  ring: string;
}

/**
 * The table to practise for a problem that is a fact of the family as it writes it ('2 × 4 = ?' of times, '8 − 2 = ?' of a family that does not commute), or null when it is
 * not one. The tables a fact is a row of are those whose row writes it (both ways round when the family commutes, one way when it does not); the table is the one the fact was asked
 * of (`asked`) when it is one of them, else the largest; the ringed row is that table's row of the fact, as the table writes it. Times when no family is given.
 */
export function practiceFor(problem: string, asked?: number, family: TableFamily = TIMES): PracticeTable | null {
  const fact = readFact(family, problem);
  if (fact === null) return null;
  const [a, b] = fact;
  const places = family.tables.flatMap((table) =>
    family.rows.flatMap((row) => {
      const { left, right } = family.fact(table, row);
      return (left === a && right === b) || (family.commutes && left === b && right === a) ? [{ table, row }] : [];
    }),
  );
  if (places.length === 0) return null;
  const place = places.find((p) => p.table === asked) ?? places.reduce((largest, p) => (p.table > largest.table ? p : largest));
  return { table: place.table, ring: rowLabel(family, place.table, place.row) };
}

/** The words on the button: 'Practice the x4 table', the table named as the family's own letter and number (its need). */
export const practiceLabel = (table: number, family: TableFamily = TIMES): string => `Practice the ${needOf(family, table)} table`;

/** Opens the table in Drill, the row ringed, through the shell's `open` of a view (the family's own screen); false (and nothing held) when that screen is not there. */
export function openPractice(place: PracticeTable, open: (view: ViewId) => void, family: Pick<TableFamily, 'id'> & { view?: string } = TIMES): boolean {
  holdPlace({ mode: 'drill', table: place.table, ring: place.ring, ...named(family) });
  if (openView(family.view ?? TIMES.view, open)) return true;
  clearPlace();
  return false;
}

/** A place names its family unless it is times. */
const named = (family: Pick<TableFamily, 'id'>): { family?: string } => (family.id === TIMES.id ? {} : { family: family.id });

/** Where "Find it in the x4 table" lands: the table, and the row of the fact in it (`row` is the fact's other factor: row 2 of the 4 times table is 4 × 2). */
export interface LookUp {
  table: number;
  row: number;
}

/** The tables that are open for the child: every table of the family (times when none is given) that is not "not yet" in his levels (the way the list's Playground door counts them). */
export function openTablesOf(levels: Levels, family: TableFamily = TIMES): number[] {
  return family.tables.filter((table) => {
    const level = levels.get(needOf(family, table));
    return level !== undefined && level !== 'notYet';
  });
}

/**
 * The table to find a fact in, as the picture shows it now (`rows` of `cols`): the table it was asked of (`asked`) while that number is still one of the two,
 * else the larger number; then, if that table is not open, the other number's table; null when neither is open. The row is the other number in that table.
 */
export function lookupFor(fact: { rows: number; cols: number }, open: readonly number[], asked?: number): LookUp | null {
  const { rows, cols } = fact;
  const first = asked !== undefined && (asked === rows || asked === cols) ? asked : Math.max(rows, cols);
  const second = first === rows ? cols : rows;
  for (const [table, row] of [
    [first, second],
    [second, first],
  ] as const) {
    if (open.includes(table)) return { table, row };
  }
  return null;
}

/** The words on the button: 'Find it in the x4 table'. */
export const lookupLabel = (table: number, family: TableFamily = TIMES): string => `Find it in the ${needOf(family, table)} table`;

/** Opens Learn on the table with the fact's row lit, through the shell's `open` of a view (the family's own screen); false (and nothing held) when that screen is not there. */
export function openLookup(place: LookUp, open: (view: ViewId) => void, family: Pick<TableFamily, 'id'> & { view?: string } = TIMES): boolean {
  holdPlace({ mode: 'learn', table: place.table, lit: [place.row], ...named(family) });
  if (openView(family.view ?? TIMES.view, open)) return true;
  clearPlace();
  return false;
}
