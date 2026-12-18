// src/learn/maths/times-table-grid.ts — The times tables as learn-kit tables (docs/maths-graph.md, "The times table grid"): timesTable(n) is the 13 facts
// of a table as a Table, tableLevels turns what the grown-up has ticked and what the child has tried into the levels learn-kit/table reads standing
// from, and factOf reads the two factors out of a problem (for a homework problem that is not one of a node's listed ones). The times family bound to
// src/learn/table-family/grid.ts: no new stored state, the grown-up's ticks are the locks (MathsKept.tables, src/worlds/maths/maths-store.ts).

import type { Levels, Table } from 'learn-kit/table';
import { triesSolid } from '../solid-rule.ts';
import * as family from '../table-family/index.ts';
import { TIMES } from './families/times.ts';
import { mathsGraph } from './graph.ts';
import type { MathsNode } from './items.ts';
import { TIMES_TABLES } from './times-tables.ts';

/** The need of every cell of a table: the id its level is kept under in tableLevels ('x4' for the ×4 table). */
export const tableNeed = (table: number): string => family.needOf(TIMES, table);

/**
 * The 13 facts of a table, 0 to 12 times it, as a Table with one column and a row for each fact: the label is '4 × 7', the form is the answer '28', and
 * the cell needs the table's own id ('x4'). The rows go by the other factor, the way a table is written down; they are the same 13 facts as
 * timesFact(table, 0 to 12) makes, which comes to them in a shuffled order. The column has no label, so a cell's name is the row's ('4 × 7').
 */
export const timesTable = (table: number): Table => family.tableOf(TIMES, table);

/** What the levels are read from: the open tables and each table's tries, as MathsKept keeps them (a structural type, so this module needs no world). */
export type TableKept = family.TableKept;

/**
 * The level of each table 'x0' to 'x12': solid when its own tries are solid by the times-tables node's rule (`right` of the last `of`), frontier when
 * the grown-up has it ticked open, not yet for the rest. Tries are kept for a table, not a fact, so every fact of a table has the one standing.
 */
export function tableLevels(kept: TableKept): Levels {
  const rule = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;
  return family.levelsOf(TIMES, kept, (tries) => triesSolid(tries, rule));
}

/**
 * The two factors of a times fact as timesFact writes it ('2 × 4 = ?' gives [2, 4]), or null for any other text or a factor over 12. A homework
 * problem that is not one of a node's listed ones (nodeForProblem knows only those) can be read as a fact here.
 */
export const factOf = (problem: string): [number, number] | null => family.readFact(TIMES, problem);
