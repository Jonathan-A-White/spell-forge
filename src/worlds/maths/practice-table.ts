// src/worlds/maths/practice-table.ts — "Practice the x4 table" (Kestrel, mw-g2cslw4.6): after a wrong times fact in Math or in a homework probe, the table of
// the fact opens in Drill with the row of that fact ringed. Drill, never Learn: Drill blanks the products, so this hands over no answer. The fact is read
// by factOf (the homework problem is not one of a node's listed ones, so nodeForProblem cannot name it). Pure code but for the held place, which the
// Times tables screen takes when it opens (times-tables-place.ts).

import type { Levels } from 'learn-kit/table';
import { ALL_TABLES, factOf, tableNeed } from '../../learn/maths';
import { openView, type ViewId } from '../../shell/worlds';
import { clearPlace, holdPlace } from './times-tables-place';

/** Where to practise: the table, and the label of its row that is the fact ('4 × 2' for the fact 2 × 4 of the 4 times table). */
export interface PracticeTable {
  table: number;
  ring: string;
}

/**
 * The table to practise for a problem that is a times fact ('2 × 4 = ?'), or null when it is not one. The table is the one the fact was asked of
 * (`asked`, when it is one of the fact's two factors), else the larger factor; the ringed row is the fact's other factor in that table.
 */
export function practiceFor(problem: string, asked?: number): PracticeTable | null {
  const fact = factOf(problem);
  if (fact === null) return null;
  const [a, b] = fact;
  const table = asked !== undefined && (asked === a || asked === b) ? asked : Math.max(a, b);
  const other = table === a ? b : a;
  return { table, ring: `${table} × ${other}` };
}

/** The words on the button. */
export const practiceLabel = (table: number): string => `Practice the x${table} table`;

/** Opens the table in Drill, the row ringed, through the shell's `open` of a view; false (and nothing held) when the Times tables screen is not there. */
export function openPractice(place: PracticeTable, open: (view: ViewId) => void): boolean {
  holdPlace({ mode: 'drill', table: place.table, ring: place.ring });
  if (openView('times-tables', open)) return true;
  clearPlace();
  return false;
}

/** Where "Find it in the x4 table" lands: the table, and the row of the fact in it (`row` is the fact's other factor: row 2 of the 4 times table is 4 × 2). */
export interface LookUp {
  table: number;
  row: number;
}

/** The tables that are open for the child: every table that is not "not yet" in his levels (the way the list's Playground door counts them). */
export function openTablesOf(levels: Levels): number[] {
  return ALL_TABLES.filter((table) => {
    const level = levels.get(tableNeed(table));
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

/** The words on the button. */
export const lookupLabel = (table: number): string => `Find it in the x${table} table`;

/** Opens Learn on the table with the fact's row lit, through the shell's `open` of a view; false (and nothing held) when the Times tables screen is not there. */
export function openLookup(place: LookUp, open: (view: ViewId) => void): boolean {
  holdPlace({ mode: 'learn', table: place.table, lit: [place.row] });
  if (openView('times-tables', open)) return true;
  clearPlace();
  return false;
}
