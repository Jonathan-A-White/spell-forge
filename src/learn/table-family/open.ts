// src/learn/table-family/open.ts — Which tables of a family are open, the order the next one opens in, and when all of them are solid
// (docs/kestrel-home.md; for times, docs/maths-graph.md, The times tables). Pure: where the open list and the tries are kept is the app's.

import { tableKey } from './facts.ts';
import type { TableFamily } from './family.ts';

/** The tries of each table (true for a right answer that counted), by the table's key ('4'), oldest first. */
export type TableTries = Record<string, boolean[]>;

/** The open tables as a tidy list: whole numbers that are tables of the family, once each, smallest first. */
export function tidyTables(family: TableFamily, tables: readonly number[]): number[] {
  return [...new Set(tables.filter((t) => Number.isInteger(t) && family.tables.includes(t)))].sort((a, b) => a - b);
}

/** Where a table falls in the order tables open: a table not in the order (×0) before all of it. */
const rank = (family: TableFamily, table: number): number => family.order.indexOf(table);

/** The open table that came last in the family's order, or null when none is open. */
export function newestTable(family: TableFamily, open: readonly number[]): number | null {
  let newest: number | null = null;
  for (const table of open) if (newest === null || rank(family, table) > rank(family, newest)) newest = table;
  return newest;
}

/** The table that opens next: the first in the family's order that is not open yet, or null when every table of the order is open. */
export function nextTable(family: TableFamily, open: readonly number[]): number | null {
  return family.order.find((t) => !open.includes(t)) ?? null;
}

/** The tries of a table with one more on the end, cut to the last `keepLast`. */
export function recordTableTry(family: TableFamily, tries: TableTries, table: number, counted: boolean, keepLast: number): TableTries {
  const key = tableKey(family, table);
  return { ...tries, [key]: [...(tries[key] ?? []), counted].slice(-keepLast) };
}

/**
 * The open tables after a try: when the newest open table is solid by the node's rule over its own tries (`isSolid`), the next in the family's order
 * opens, and again if that one is already solid from before. Never more than the tables of the order, and any other a grown-up ticked.
 */
export function openNext(family: TableFamily, open: readonly number[], tries: TableTries, isSolid: (tries: readonly boolean[]) => boolean): number[] {
  let now = tidyTables(family, open);
  let newest = newestTable(family, now);
  while (newest !== null && isSolid(tries[tableKey(family, newest)] ?? [])) {
    const next = nextTable(family, now);
    if (next === null) break;
    now = tidyTables(family, [...now, next]);
    newest = next;
  }
  return now;
}

/** Is every table of the family's order open, and each solid by the node's rule over its own tries? */
export function allTablesSolid(family: TableFamily, open: readonly number[], tries: TableTries, isSolid: (tries: readonly boolean[]) => boolean): boolean {
  return family.order.every((t) => open.includes(t) && isSolid(tries[tableKey(family, t)] ?? []));
}
