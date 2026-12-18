// src/learn/maths/families/times.ts — The times tables as a table family (docs/kestrel-home.md, The four families, as data): ×0 to ×12, each 0 to 12
// times, opening in school order, 4 × 7 and 7 × 4 one fact '4x7'. The names of src/learn/maths/times-tables.ts, times-table-grid.ts and times-facts.ts
// are this family bound to the generic code; its progress is kept where it always was (sf-maths-keep and sf-maths-facts, no migration).

import { BITES, FAST_RULES, PATH_RULES, SET_RULES, TIMED_RULES } from '../../table-family/index.ts';
import type { MathsFamily } from './index.ts';

const UP_TO_12: readonly number[] = Array.from({ length: 13 }, (_, i) => i);

const SKIP_HINT = 'Skip count by either number, as many jumps as the other number says. Or start from a fact you know and add a group.';
const NONE_HINT = 'Nothing in any group, or no groups at all, so how much is there in all?';
const SINGLE_HINT = 'Each group has a single thing in it, so the total is just the number of groups.';

export const TIMES: MathsFamily = {
  id: 'times',
  sign: '×',
  code: 'x',
  tables: UP_TO_12,
  rows: UP_TO_12,
  /** The order a school teaches the tables in. ×0 is not in it: a grown-up may open it, and it is not needed for solid. */
  order: [1, 2, 5, 10, 3, 4, 6, 7, 8, 9, 11, 12],
  commutes: true,
  fact: (table, row) => ({ left: table, right: row, answer: table * row }),
  hint: (table) => (table === 0 ? NONE_HINT : table === 1 ? SINGLE_HINT : SKIP_HINT),
  /** The four small pieces of 13 rows a table is learned in: 0-3, 4-6, 7-10, 11-12. */
  bites: BITES,
  rules: { fast: FAST_RULES, path: PATH_RULES, sets: SET_RULES, timed: TIMED_RULES },
  words: {
    name: 'Times tables',
    table: (table) => `The ${table} times table`,
    short: (table) => `×${table}`,
    said: (table, row) => `${table} times ${row} is ${table * row}`,
  },
  picture: 'array',
  nodeId: 'times-tables',
  view: 'times-tables',
};
