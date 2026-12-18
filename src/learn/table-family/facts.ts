// src/learn/table-family/facts.ts — A fact of a family, its record and the fast rule (docs/kestrel-home.md, What a table family is; for times,
// docs/times-tables-path.md, Part 2, "How well he knows each fact"): which fact a key names, every fact once, the facts of a table, what he has
// shown of a fact wherever it was asked, and when it is fast. Pure: no screen, no storage, and the clock is a parameter of every function that needs one.

import { isDue, nextReview, type Schedule } from 'learn-kit/graph';
import type { FactRules, TableFamily } from './family.ts';

/** What he has shown of one fact, wherever it was asked. The shape every family keeps, unchanged from the times tables'. */
export interface FactKnown {
  /** His last answers to it from memory, oldest first, five at most: true for right with no help. */
  last: boolean[];
  /** Its place on the review schedule (learn-kit/graph's Schedule): the step, when it is next due, when it was last answered. */
  review: Schedule;
  /** The times of his right answers in Time me since he last missed it, in ms, oldest first, three at most. */
  ms?: number[];
  /** Set when the fast rule first holds. Only a miss takes it away. */
  fast?: true;
}

/** The fast rule: all of it is here, and nothing outside this constant writes a number of it. A family's `rules.fast` is this unless it says otherwise. */
export const FAST_RULES: FactRules = {
  think: 3000,
  tap: 500,
  inARow: 2,
  allow: 1,
};

/** How much of a record is kept. */
export const FACT_KEEP = {
  /** Answers from memory. */
  last: 5,
  /** Times of right answers in Time me. */
  ms: 3,
};

/** The key a table's progress is kept under: its number as text ('4'). */
export const tableKey = (_family: TableFamily, table: number): string => String(table);

/**
 * A fact's name, from a row of a table: the two numbers as the table writes them with the family's code between ('28d4' for 28 ÷ 4). In a family that
 * commutes the smaller comes first, so 4 × 7 and 7 × 4 are both '4x7'.
 */
export function factKey(family: TableFamily, table: number, row: number): string {
  const { left, right } = family.fact(table, row);
  return family.commutes ? `${Math.min(left, right)}${family.code}${Math.max(left, right)}` : `${left}${family.code}${right}`;
}

/** Where a fact is a row: its tables, and the row of each. */
interface Place {
  table: number;
  row: number;
}

/** Every fact of a family once, in order of its tables then its rows, with the places it is a row of. Made once a family. */
const indexes = new WeakMap<TableFamily, Map<string, Place[]>>();

function indexOf(family: TableFamily): Map<string, Place[]> {
  const known = indexes.get(family);
  if (known) return known;
  const index = new Map<string, Place[]>();
  for (const table of family.tables) {
    for (const row of family.rows) {
      const key = factKey(family, table, row);
      const places = index.get(key) ?? [];
      places.push({ table, row });
      index.set(key, places);
    }
  }
  indexes.set(family, index);
  return index;
}

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');

/** The places of a key, read as two whole numbers with the family's code between (a leading zero is read through), or none when it names no fact of the family. */
function placesOf(family: TableFamily, key: string): Place[] {
  const match = new RegExp(`^(\\d+)${escaped(family.code)}(\\d+)$`).exec(key);
  if (!match) return [];
  return indexOf(family).get(`${Number(match[1])}${family.code}${Number(match[2])}`) ?? [];
}

/** Every fact of a family once (as its key), in the order of its tables then its rows: 91 for times, 0 × 0 to 12 × 12, the smaller first. */
export function allFacts(family: TableFamily): readonly string[] {
  return [...indexOf(family).keys()];
}

/** The facts of a table (as keys), one for each row. In a family that commutes, a fact of two tables is in both. */
export function factsOfTable(family: TableFamily, table: number): string[] {
  return family.rows.map((row) => factKey(family, table, row));
}

/** The tables a fact is a row of, smallest first: two for 4 × 7, one for 4 × 4 or for any fact of a family that does not commute, none for a key that names no fact. */
export function tablesOfFact(family: TableFamily, key: string): number[] {
  return [...new Set(placesOf(family, key).map((p) => p.table))].sort((a, b) => a - b);
}

/**
 * The fast time of a row of a table, in ms: time to think and a tap for each one its answer needs, Check among them (the digits of the answer and
 * one more). The rules are a parameter so that a later story can read the tap from the child's own pace.
 */
export function fastTime(family: TableFamily, table: number, row: number, rules: FactRules = family.rules.fast): number {
  const taps = String(family.fact(table, row).answer).length + 1;
  return rules.think + taps * rules.tap;
}

/** How a question was answered: what the answer says of recall. */
export type FactHow =
  /** From memory, with no help, on a first asking (Math, or Drill in a full round). */
  | 'recalled'
  /** From memory in Time me; `ms` is how long it took. */
  | 'timed'
  /** After a hint, on a second asking, in a round of missed rows or after a look at the playground. */
  | 'helped'
  /** By choosing a tile or following the teaching (Fill, Learn, the playground): not recalling. */
  | 'chosen';

/** One answer to a fact. */
export interface FactAnswer {
  /** The fact's key. */
  fact: string;
  right: boolean;
  how: FactHow;
  /** The time of the answer in ms, for 'timed'. */
  ms?: number;
}

const lastN = <T>(items: readonly T[], n: number): T[] => items.slice(Math.max(0, items.length - n));

/**
 * The record after an answer at `now`, which is the one rule that changes a record. A record is never changed in place: the answer is
 * given a new one, or the very record that came in (undefined for a fact with none) when the answer writes nothing. Throws on a key that
 * names no fact of the family.
 *
 * - 'chosen' writes nothing, right or wrong; 'helped' writes nothing when right and is a miss when wrong.
 * - A right gains a right in `last`. It moves the review on (the kit's 'some', or 'well' for a timed right inside the fast time) only when
 *   the fact is due or has no record: right today counts once. A timed right's time joins `ms`; `fast` is set when the last `inARow` times
 *   are all inside the fast time, and a slow right never takes it away.
 * - A miss always counts: a miss in `last`, the review as the kit's 'not', `ms` emptied and `fast` removed.
 */
export function noteFact(
  family: TableFamily,
  known: FactKnown | undefined,
  answer: FactAnswer,
  now: number,
  rules: FactRules = family.rules.fast,
): FactKnown | undefined {
  const place = placesOf(family, answer.fact)[0];
  if (!place) throw new Error(`Not a ${family.id} fact: ${answer.fact}`);
  if (answer.how === 'chosen' || (answer.how === 'helped' && answer.right)) return known;
  const last = lastN([...(known?.last ?? []), answer.right], FACT_KEEP.last);
  if (!answer.right) return { last, review: nextReview(known?.review, false, now) };

  const timed = answer.how === 'timed' && answer.ms !== undefined;
  const limit = fastTime(family, place.table, place.row, rules);
  const inside = timed && (answer.ms as number) <= limit;
  const owed = !known || isDue(known.review, now);
  const review = !known || owed ? nextReview(known?.review, inside ? 'well' : 'some', now) : known.review;
  const next: FactKnown = { last, review };
  const ms = timed ? lastN([...(known?.ms ?? []), answer.ms as number], FACT_KEEP.ms) : known?.ms;
  if (ms) next.ms = ms;
  const rule = Math.max(rules.inARow, 1);
  if (known?.fast || (ms && ms.length >= rule && lastN(ms, rule).every((t) => t <= limit))) next.fast = true;
  return next;
}

/** The four levels of a fact, read from its record and never stored. */
export type FactLevel = 'new' | 'look-again' | 'know-it' | 'fast';

/** New with no record; look again when his last answer from memory was a miss; know it when it was right; fast when it was and `fast` is set. The same in every family. */
export function factLevel(known: FactKnown | undefined): FactLevel {
  const latest = known?.last[known.last.length - 1];
  if (latest === undefined) return 'new';
  if (!latest) return 'look-again';
  return known?.fast ? 'fast' : 'know-it';
}

/** The facts' records, by key: a fact never answered from memory has no entry. */
export type FactRecords = Readonly<Record<string, FactKnown | undefined>>;

/** How many of a table's facts are fast. */
export function tableFastCount(family: TableFamily, table: number, facts: FactRecords): number {
  return factsOfTable(family, table).filter((key) => factLevel(facts[key]) === 'fast').length;
}

/** A table is fast when all its facts but `allow` are (12 of 13). Read, never stored. */
export function tableFast(family: TableFamily, table: number, facts: FactRecords, rules: FactRules = family.rules.fast): boolean {
  return tableFastCount(family, table, facts) >= family.rows.length - rules.allow;
}

/** How many of some facts (all of the family's by default) are at each level. */
export function levelCounts(family: TableFamily, facts: FactRecords, keys: readonly string[] = allFacts(family)): Record<FactLevel, number> {
  const counts: Record<FactLevel, number> = { new: 0, 'look-again': 0, 'know-it': 0, fast: 0 };
  for (const key of keys) counts[factLevel(facts[key])] += 1;
  return counts;
}

/** How many of some facts (all of the family's by default) have a record whose day has come at `now`: for a grown-up's line, never shown to a child. */
export function dueCount(family: TableFamily, facts: FactRecords, now: number, keys: readonly string[] = allFacts(family)): number {
  return keys.filter((key) => {
    const known = facts[key];
    return known !== undefined && isDue(known.review, now);
  }).length;
}
