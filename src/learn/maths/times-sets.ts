// src/learn/maths/times-sets.ts — The set of 10 (docs/times-tables-path.md, Part 2, "Sets of 10 questions" and "How the 10 are picked"): which facts a
// set draws on, which of them come first, and which table each is asked of. Data and pure code: no screen, no storage, no clock and no chance of its
// own: the day, the tables' levels, the facts' records and the seed are all parameters, so the same ones give the same set.

import type { Level } from 'learn-kit/graph';
import { isDue } from 'learn-kit/graph';
import type { Extent, Levels } from 'learn-kit/table';
import type { MathsItem } from './items.ts';
import { ALL_FACTS, factLevel, type FactKnown, type FactRecords } from './times-facts.ts';
import { tableNeed } from './times-table-grid.ts';
import { SCHOOL_ORDER, timesFact } from './times-tables.ts';

/** Which tables a set of 10 draws on: the list's three extents and one more, 'frontier'. */
export type SetPool = Extent | 'frontier';

/** The four pools in order, from the facts he has to the facts he has not met: Solid only, Solid and frontier, Frontier only, Any. */
export const SET_POOLS: readonly SetPool[] = ['solid', 'solid+frontier', 'frontier', 'any'];

/** The shape of the rules of a set. */
export interface SetRules {
  /** How many questions a set has. */
  size: number;
  /** How many of them are from the frontier under Solid and frontier. */
  harder: number;
  /** How many sets make a sitting: the third has its end card lead to Done. Read by the screen, not by the picker. */
  aSitting: number;
}

/** The rules of a set: all of them are here, and nothing outside this constant writes a number of them. */
export const SET_RULES: SetRules = {
  size: 10,
  harder: 3,
  aSitting: 3,
};

/** A fact's level from its two tables' levels: solid when either is solid, frontier when one is open and neither is solid, not yet otherwise. */
export type FactPool = Level;

/** The two factors of a fact key, smaller first. */
function factors(fact: string): [number, number] {
  const [a, b] = fact.split('x').map(Number);
  if (a === undefined || b === undefined || Number.isNaN(a) || Number.isNaN(b)) throw new Error(`Not a times fact: ${fact}`);
  return [a, b];
}

const levelOfTable = (levels: Levels, table: number): Level => levels.get(tableNeed(table)) ?? 'notYet';

/** The level of a fact (by its key, '4x7') from the levels of its two tables ('x4' and 'x7' in `levels`, as `tableLevels` gives them). */
export function poolOf(fact: string, levels: Levels): FactPool {
  const [a, b] = factors(fact);
  const two = [levelOfTable(levels, a), levelOfTable(levels, b)];
  if (two.includes('solid')) return 'solid';
  if (two.includes('frontier')) return 'frontier';
  return 'notYet';
}

/** Where a table falls in the order tables open: ×0 first, then the school order. */
const rank = (table: number): number => (table === 0 ? -1 : SCHOOL_ORDER.indexOf(table));

/** The table a fact is asked of: of its two, one whose level is the fact's own, and the later in the school order when both are. */
function tableOf(fact: string, levels: Levels, pool: FactPool): number {
  const [a, b] = factors(fact);
  const fitting = [a, b].filter((table) => levelOfTable(levels, table) === pool);
  const from = fitting.length > 0 ? fitting : [a, b];
  return from.reduce((later, table) => (rank(table) > rank(later) ? table : later));
}

/**
 * A fact as a question, asked of one table: '4 × 7 = ?' (or '7 × 4 = ?' when `swapped`), with the answer and the table's own hint. The table must be
 * one of the fact's two factors; it decides whose try the answer is.
 */
export function factItem(fact: string, table: number, swapped = false): MathsItem {
  const [a, b] = factors(fact);
  if (table !== a && table !== b) throw new Error(`${table} is not a factor of ${fact}`);
  const other = table === a ? b : a;
  const { hint } = timesFact(table, 0);
  return {
    problem: swapped ? `${table} × ${other} = ?` : `${other} × ${table} = ?`,
    answer: String(a * b),
    hint,
    table,
  };
}

/** One question of a set. */
export interface SetPick {
  /** The fact's key. */
  fact: string;
  /** The table it is asked of, which decides whose try it is. */
  table: number;
  /** The fact's level from its tables. Under Any a fact of two closed tables is 'notYet' and counts for nothing. */
  pool: FactPool;
  /** Asked with the table first ('7 × 4') rather than last ('4 × 7'). */
  swapped: boolean;
  /** The question itself. */
  item: MathsItem;
}

/** What a set is picked from. */
export interface SetOptions {
  pool: SetPool;
  /** The levels of the tables 'x0' to 'x12', as `tableLevels` gives them. */
  levels: Levels;
  /** The facts' records; a fact never answered from memory has none. */
  facts: FactRecords;
  /** The day, in ms since the epoch: what is due is read at it. */
  now: number;
  /** The same seed gives the same set. */
  seed: number;
  /** The rules of the set: `SET_RULES` unless a caller gives others. */
  rules?: SetRules;
}

/** A small seeded generator (mulberry32): the same seed gives the same run of numbers from 0 up to but not including 1. */
function generator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The items in an order the generator decides (Fisher-Yates over a copy). */
function shuffled<T>(items: readonly T[], next: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * How soon a fact needs asking among facts he has (rule 2): the due first, the longest overdue first; then those with no record; then those with a
 * record that is not fast, the longest unasked first; then the fast, the longest unasked first. A lower number comes first; the second number breaks
 * a tie inside a kind.
 */
function needOf(known: FactKnown | undefined, now: number): [number, number] {
  if (!known) return [1, 0];
  if (isDue(known.review, now)) return [0, known.review.due];
  return [factLevel(known) === 'fast' ? 3 : 2, known.review.lastWhen];
}

/** How ready a frontier fact is to be proved (rule 3): answered right last, then missed last, then never met. */
function readiness(known: FactKnown | undefined): number {
  const level = factLevel(known);
  return level === 'new' ? 2 : level === 'look-again' ? 1 : 0;
}

/** The facts in the order they should be taken, the seed settling ties (it shuffles first and the sort is stable). */
function inOrder(facts: readonly string[], key: (fact: string) => readonly number[], next: () => number): string[] {
  const keys = new Map(facts.map((fact) => [fact, key(fact)] as const));
  return shuffled(facts, next).sort((x, y) => {
    const [kx, ky] = [keys.get(x) as readonly number[], keys.get(y) as readonly number[]];
    for (let i = 0; i < kx.length; i += 1) if (kx[i] !== ky[i]) return (kx[i] as number) - (ky[i] as number);
    return 0;
  });
}

/**
 * The questions of one set (rules 1 to 7): which facts, each asked of one table either way round, in an order, the whole of it fixed by the seed.
 *
 * - Solid only draws solid facts and Frontier only frontier ones; Solid and frontier takes `harder` from the frontier and the rest from solid, the other
 *   side filling when one has too few; Any is every fact, ordered as solid facts are.
 * - Among solid facts (and under Any, all) the due come first, the longest overdue first, then those with no record, then those with a record that is not
 *   fast, then the fast, the longest unasked first. Among frontier facts those answered right last come first, then those missed, then those never met.
 * - A fact is in a set once. It is asked of one of its tables whose level is the fact's own, the later in the school order when both are.
 *
 * A pool with fewer facts than the set wants gives the facts it has, and one with none gives an empty set.
 */
export function pickSet(options: SetOptions): SetPick[] {
  const { pool, levels, facts, now, seed } = options;
  const rules = options.rules ?? SET_RULES;
  const next = generator(seed);
  const size = Math.max(0, Math.floor(rules.size));
  const pools = new Map(ALL_FACTS.map((fact) => [fact, poolOf(fact, levels)] as const));
  const withLevel = (level: FactPool) => ALL_FACTS.filter((fact) => pools.get(fact) === level);
  const solidOrder = (list: readonly string[]) => inOrder(list, (fact) => needOf(facts[fact], now), next);
  const frontierOrder = (list: readonly string[]) => inOrder(list, (fact) => [readiness(facts[fact])], next);

  let chosen: string[];
  if (pool === 'any') {
    chosen = solidOrder(ALL_FACTS).slice(0, size);
  } else if (pool === 'solid') {
    chosen = solidOrder(withLevel('solid')).slice(0, size);
  } else if (pool === 'frontier') {
    chosen = frontierOrder(withLevel('frontier')).slice(0, size);
  } else {
    const solid = solidOrder(withLevel('solid'));
    const frontier = frontierOrder(withLevel('frontier'));
    const harder = Math.min(Math.max(0, Math.floor(rules.harder)), size, frontier.length);
    const known = Math.min(size - harder, solid.length);
    const more = Math.min(size - known, frontier.length);
    chosen = [...solid.slice(0, known), ...frontier.slice(0, more)];
  }

  return shuffled(chosen, next).map((fact) => {
    const level = pools.get(fact) as FactPool;
    const table = tableOf(fact, levels, level);
    const swapped = next() < 0.5;
    return { fact, table, pool: level, swapped, item: factItem(fact, table, swapped) };
  });
}
