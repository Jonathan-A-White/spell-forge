// src/learn/maths/times-tables.ts — The times tables taught one at a time, as a school does (docs/maths-graph.md): which tables are open, the
// order they open in, the facts of an open table, and when the node 'times-tables' counts as solid. The times family (families/times.ts) bound to
// the generic code of src/learn/table-family/open.ts: every name here is the one the app has always imported. No screen and no storage; where the
// open list and the tries are kept is src/worlds/maths/maths-store.ts, and the flow that drives them is maths-flow.ts.

import * as family from '../table-family/index.ts';
import { TIMES } from './families/times.ts';
import type { MathsItem } from './items.ts';

/** The node these rules are for (TIMES.nodeId). */
export const TIMES_TABLES = 'times-tables';

/** Every table a grown-up can open: ×0 to ×12. */
export const ALL_TABLES: readonly number[] = TIMES.tables;

/** The order a school teaches the tables in, and the order the next one opens in. ×0 is not in it: a grown-up may open it, and it is not needed for solid. */
export const SCHOOL_ORDER: readonly number[] = TIMES.order;

/** How many facts a table has: 0 to 12 times it. */
export const FACTS_PER_TABLE = TIMES.rows.length;

/** The tries of each table (true for a right answer that counted), by the table's number as text, oldest first. */
export type TableTries = family.TableTries;

/** The k-th fact of a table, a × table or table × a with a from 0 to 12: all 26 are different before they come round again. */
export function timesFact(table: number, k: number): MathsItem {
  const a = (k * 5 + 3) % FACTS_PER_TABLE;
  const swapped = Math.floor(k / FACTS_PER_TABLE) % 2 === 1;
  return {
    problem: swapped ? `${table} ${TIMES.sign} ${a} = ?` : `${a} ${TIMES.sign} ${table} = ?`,
    answer: String(TIMES.fact(table, a).answer),
    hint: TIMES.hint(table),
    table,
  };
}

/** The item at an index when only the `open` tables are asked: the tables take turns, and each table goes through its own facts. */
export function timesItem(index: number, open: readonly number[]): MathsItem {
  const n = Math.max(open.length, 1);
  return timesFact(open[index % n] ?? 1, Math.floor(index / n));
}

/** The open tables as a tidy list: whole numbers from 0 to 12, once each, smallest first. */
export const tidyTables = (tables: readonly number[]): number[] => family.tidyTables(TIMES, tables);

/** The open table that came last in the school order, or null when none is open. */
export const newestTable = (open: readonly number[]): number | null => family.newestTable(TIMES, open);

/** The table that opens next: the first in the school order that is not open yet, or null when every table of ×1 to ×12 is open. */
export const nextTable = (open: readonly number[]): number | null => family.nextTable(TIMES, open);

/** The tries of a table with one more on the end, cut to the last `keepLast`. */
export const recordTableTry = (tries: TableTries, table: number, counted: boolean, keepLast: number): TableTries =>
  family.recordTableTry(TIMES, tries, table, counted, keepLast);

/**
 * The open tables after a try: when the newest open table is solid by the node's rule over its own tries (`isSolid`), the next in school order opens,
 * and again if that one is already solid from before. Never more than the twelve of ×1 to ×12 and ×0 if it was ticked.
 */
export const openNext = (open: readonly number[], tries: TableTries, isSolid: (tries: readonly boolean[]) => boolean): number[] =>
  family.openNext(TIMES, open, tries, isSolid);

/** Is the node solid: every table of ×1 to ×12 open, and each solid by the node's rule over its own tries? */
export const allTablesSolid = (open: readonly number[], tries: TableTries, isSolid: (tries: readonly boolean[]) => boolean): boolean =>
  family.allTablesSolid(TIMES, open, tries, isSolid);
