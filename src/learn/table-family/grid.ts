// src/learn/table-family/grid.ts — A family's tables as learn-kit tables (for times, docs/maths-graph.md, The times table grid): tableOf is a table's
// rows as a Table, levelsOf turns the open tables and their tries into the levels learn-kit/table reads standing from, and readFact reads the two
// numbers out of a problem the family writes. Pure: no stored state of its own.

import type { Level } from 'learn-kit/graph';
import type { Cell, Levels, Table } from 'learn-kit/table';
import type { TableFamily } from './family.ts';
import { tableKey } from './facts.ts';
import type { TableTries } from './open.ts';

/** The need of every cell of a table: the id its level is kept under in levelsOf ('x4' for the ×4 table). */
export const needOf = (family: TableFamily, table: number): string => `${family.code}${table}`;

/**
 * The rows of a table as a Table with one column and a row for each of the family's rows: the label is the fact as the table writes it ('4 × 7'), the
 * form is the answer ('28'), and the cell needs the table's own id ('x4'). The column has no label, so a cell's name is the row's.
 */
export function tableOf(family: TableFamily, table: number): Table {
  const need = needOf(family, table);
  return {
    id: `${family.id}-table-${table}`,
    name: family.words.table(table),
    columns: [{ label: '' }],
    rows: family.rows.map((row) => {
      const { left, right, answer } = family.fact(table, row);
      const cell: Cell = { form: String(answer), needs: [need] };
      return { label: `${left} ${family.sign} ${right}`, cells: [cell] };
    }),
  };
}

/** What the levels are read from: the open tables and each table's tries (a structural type, so this module needs no world). */
export interface TableKept {
  /** The tables a grown-up has ticked open. */
  tables?: readonly number[];
  /** The tries of each table, by its key, oldest first. */
  tableTries?: TableTries;
}

/**
 * The level of each table of the family, by its need: solid when its own tries are solid by the node's rule (`isSolid`), frontier when the grown-up has
 * it ticked open, not yet for the rest. Tries are kept for a table, not a fact, so every fact of a table has the one standing.
 */
export function levelsOf(family: TableFamily, kept: TableKept, isSolid: (tries: readonly boolean[]) => boolean): Levels {
  const levels = new Map<string, Level>();
  for (const table of family.tables) {
    const tries = kept.tableTries?.[tableKey(family, table)] ?? [];
    const open = kept.tables?.includes(table) ?? false;
    levels.set(needOf(family, table), isSolid(tries) ? 'solid' : open ? 'frontier' : 'notYet');
  }
  return levels;
}

/** The pairs of numbers a family writes, and the most digits either has. Made once a family. */
const written = new WeakMap<TableFamily, { pairs: Set<string>; digits: number }>();

function writtenOf(family: TableFamily): { pairs: Set<string>; digits: number } {
  const known = written.get(family);
  if (known) return known;
  const pairs = new Set<string>();
  let digits = 1;
  for (const table of family.tables) {
    for (const row of family.rows) {
      const { left, right } = family.fact(table, row);
      pairs.add(`${left},${right}`);
      if (family.commutes) pairs.add(`${right},${left}`);
      digits = Math.max(digits, String(left).length, String(right).length);
    }
  }
  const made = { pairs, digits };
  written.set(family, made);
  return made;
}

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');

/**
 * The two numbers of a problem as the family writes it ('2 × 4 = ?' gives [2, 4]), or null for any other text, or two numbers that are no fact of the
 * family. A homework problem that is not one of a node's listed ones can be read as a fact here.
 */
export function readFact(family: TableFamily, problem: string): [number, number] | null {
  const { pairs, digits } = writtenOf(family);
  const n = `(\\d{1,${digits}})`;
  const m = new RegExp(`^${n} ${escaped(family.sign)} ${n} = \\?$`).exec(problem.trim());
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return pairs.has(`${a},${b}`) ? [a, b] : null;
}
