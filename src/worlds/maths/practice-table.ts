// src/worlds/maths/practice-table.ts — "Practice the x4 table" (Kestrel, mw-g2cslw4.6): after a wrong times fact in Math or in a homework probe, the table of
// the fact opens in Drill with the row of that fact ringed. Drill, never Learn: Drill blanks the products, so this hands over no answer. The fact is read
// by factOf (the homework problem is not one of a node's listed ones, so nodeForProblem cannot name it). Pure code but for the held place, which the
// Times tables screen takes when it opens (times-tables-place.ts).

import { factOf } from '../../learn/maths';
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
