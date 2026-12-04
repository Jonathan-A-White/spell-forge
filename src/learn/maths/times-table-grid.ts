// src/learn/maths/times-table-grid.ts — The times tables as learn-kit tables (docs/maths-graph.md, "The times table grid"): timesTable(n) is the 13 facts
// of a table as a Table, tableLevels turns what the grown-up has ticked and what the child has tried into the levels learn-kit/table reads standing
// from, and factOf reads the two factors out of a problem (for a homework problem that is not one of a node's listed ones). Data and pure code: no new
// stored state, the grown-up's ticks are the locks (MathsKept.tables, src/worlds/maths/maths-store.ts).

import type { Level } from 'learn-kit/graph';
import type { Cell, Levels, Table } from 'learn-kit/table';
import { triesSolid } from '../solid-rule.ts';
import { mathsGraph } from './graph.ts';
import type { MathsNode } from './items.ts';
import { FACTS_PER_TABLE, TIMES_TABLES, timesFact, type TableTries } from './times-tables.ts';

/** The need of every cell of a table: the id its level is kept under in tableLevels ('x4' for the ×4 table). */
export const tableNeed = (table: number): string => `x${table}`;

/**
 * The 13 facts of a table, 0 to 12 times it, as a Table with one column and a row for each fact: the label is '4 × 7', the form is the answer '28', and
 * the cell needs the table's own id ('x4'). The rows go by the other factor, the way a table is written down; they are the same 13 facts as
 * timesFact(table, 0 to 12) makes, which comes to them in a shuffled order. The column has no label, so a cell's name is the row's ('4 × 7').
 */
export function timesTable(table: number): Table {
  const need = tableNeed(table);
  const answers = new Map<string, string>();
  for (let k = 0; k < FACTS_PER_TABLE; k += 1) {
    const fact = timesFact(table, k);
    answers.set(fact.problem, fact.answer);
  }
  return {
    id: `times-table-${table}`,
    name: `The ${table} times table`,
    columns: [{ label: '' }],
    rows: Array.from({ length: FACTS_PER_TABLE }, (_, a) => {
      const cell: Cell = { form: answers.get(`${a} × ${table} = ?`) ?? String(a * table), needs: [need] };
      return { label: `${table} × ${a}`, cells: [cell] };
    }),
  };
}

/** What the levels are read from: the open tables and each table's tries, as MathsKept keeps them (a structural type, so this module needs no world). */
export interface TableKept {
  /** The tables a grown-up has ticked open. */
  tables?: readonly number[];
  /** The tries of each table, by its number as text, oldest first. */
  tableTries?: TableTries;
}

/**
 * The level of each table 'x0' to 'x12': solid when its own tries are solid by the times-tables node's rule (`right` of the last `of`), frontier when
 * the grown-up has it ticked open, not yet for the rest. Tries are kept for a table, not a fact, so every fact of a table has the one standing.
 */
export function tableLevels(kept: TableKept): Levels {
  const rule = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;
  const levels = new Map<string, Level>();
  for (let table = 0; table < FACTS_PER_TABLE; table += 1) {
    const tries = kept.tableTries?.[String(table)] ?? [];
    const open = kept.tables?.includes(table) ?? false;
    const solid = triesSolid(tries, rule);
    levels.set(tableNeed(table), solid ? 'solid' : open ? 'frontier' : 'notYet');
  }
  return levels;
}

const FACT = /^(\d{1,2}) × (\d{1,2}) = \?$/;

/**
 * The two factors of a times fact as timesFact writes it ('2 × 4 = ?' gives [2, 4]), or null for any other text or a factor over 12. A homework
 * problem that is not one of a node's listed ones (nodeForProblem knows only those) can be read as a fact here.
 */
export function factOf(problem: string): [number, number] | null {
  const m = FACT.exec(problem.trim());
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a <= 12 && b <= 12 ? [a, b] : null;
}
