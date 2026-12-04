// src/learn/maths/times-facts.ts — A fact's record and the fast rule (docs/times-tables-path.md, Part 2, "How well he knows each fact"): which
// of the 91 facts a question is, what he has shown of it wherever it was asked, and when it is fast. Data and pure code: no screen, no storage,
// and the clock is a parameter of every function that needs one. Where the records are kept is a later story (src/worlds/maths/fact-store.ts).

import { isDue, nextReview, type Schedule } from 'learn-kit/graph';
import { ALL_TABLES, FACTS_PER_TABLE } from './times-tables.ts';

/** What he has shown of one fact, wherever it was asked. */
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

/** The fast rule: all of it is here, and nothing outside this constant writes a number of it. */
export const FAST_RULES = {
  /** Time to think, in ms, for any fact. */
  think: 3000,
  /** Time for each tap its answer needs, in ms. */
  tap: 500,
  /** How many right answers in a row in Time me, each inside the fast time, make a fact fast. */
  inARow: 2,
  /** How many facts of a table may be not fast for the table still to be fast. */
  allow: 1,
};

/** The rules `fastTime`, `noteFact` and `tableFast` read: `FAST_RULES` unless a caller gives others. */
export type FactRules = typeof FAST_RULES;

/** How much of a record is kept. */
export const FACT_KEEP = {
  /** Answers from memory. */
  last: 5,
  /** Times of right answers in Time me. */
  ms: 3,
};

/** A fact's name: its smaller factor first, 'x' between, so 4 × 7 and 7 × 4 are both '4x7'. */
export function factKey(a: number, b: number): string {
  return `${Math.min(a, b)}x${Math.max(a, b)}`;
}

/** The two factors of a key, smaller first, or null when it names none of the 91 facts. */
function factorsOf(key: string): [number, number] | null {
  const match = /^(\d+)x(\d+)$/.exec(key);
  if (!match) return null;
  const a = Number(match[1]);
  const b = Number(match[2]);
  const last = ALL_TABLES[ALL_TABLES.length - 1] ?? 12;
  return a <= b && b <= last ? [a, b] : null;
}

/** All 91 facts, 0 × 0 to 12 × 12, each once (as its key): the smaller factor first, in order. */
export const ALL_FACTS: readonly string[] = ALL_TABLES.flatMap((a) => ALL_TABLES.filter((b) => b >= a).map((b) => factKey(a, b)));

/** The 13 facts of a table (as keys), by the other factor 0 to 12. A fact of two tables is in both. */
export function factsOfTable(table: number): string[] {
  return Array.from({ length: FACTS_PER_TABLE }, (_, k) => factKey(table, k));
}

/**
 * The fast time of a fact, in ms: time to think and a tap for each one its answer needs, Check among them (the digits of the product and
 * one more), so 4000 for a product of one digit, 4500 for two and 5000 for three. The rules are a parameter so that a later story can read
 * the tap from the child's own pace.
 */
export function fastTime(a: number, b: number, rules: FactRules = FAST_RULES): number {
  const taps = String(a * b).length + 1;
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
 * given a new one, or the very record that came in (undefined for a fact with none) when the answer writes nothing.
 *
 * - 'chosen' writes nothing, right or wrong; 'helped' writes nothing when right and is a miss when wrong.
 * - A right gains a right in `last`. It moves the review on (the kit's 'some', or 'well' for a timed right inside the fast time) only when
 *   the fact is due or has no record: right today counts once. A timed right's time joins `ms`; `fast` is set when the last `inARow` times
 *   are all inside the fast time, and a slow right never takes it away.
 * - A miss always counts: a miss in `last`, the review as the kit's 'not', `ms` emptied and `fast` removed.
 */
export function noteFact(known: FactKnown | undefined, answer: FactAnswer, now: number, rules: FactRules = FAST_RULES): FactKnown | undefined {
  const factors = factorsOf(answer.fact);
  if (!factors) throw new Error(`Not a times fact: ${answer.fact}`);
  if (answer.how === 'chosen' || (answer.how === 'helped' && answer.right)) return known;
  const last = lastN([...(known?.last ?? []), answer.right], FACT_KEEP.last);
  if (!answer.right) return { last, review: nextReview(known?.review, false, now) };

  const timed = answer.how === 'timed' && answer.ms !== undefined;
  const limit = fastTime(factors[0], factors[1], rules);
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

/** New with no record; look again when his last answer from memory was a miss; know it when it was right; fast when it was and `fast` is set. */
export function factLevel(known: FactKnown | undefined): FactLevel {
  const latest = known?.last[known.last.length - 1];
  if (latest === undefined) return 'new';
  if (!latest) return 'look-again';
  return known?.fast ? 'fast' : 'know-it';
}

/** The facts' records, by key: a fact never answered from memory has no entry. */
export type FactRecords = Readonly<Record<string, FactKnown | undefined>>;

/** How many of a table's facts are fast. */
export function tableFastCount(table: number, facts: FactRecords): number {
  return factsOfTable(table).filter((key) => factLevel(facts[key]) === 'fast').length;
}

/** A table is fast when all its facts but `allow` are (12 of 13). Read, never stored. */
export function tableFast(table: number, facts: FactRecords, rules: FactRules = FAST_RULES): boolean {
  return tableFastCount(table, facts) >= FACTS_PER_TABLE - rules.allow;
}

/** How many of some facts (the 91 by default) are at each level: "You know 34 of the 91. 21 are fast" is know-it plus fast, and fast. */
export function levelCounts(facts: FactRecords, keys: readonly string[] = ALL_FACTS): Record<FactLevel, number> {
  const counts: Record<FactLevel, number> = { new: 0, 'look-again': 0, 'know-it': 0, fast: 0 };
  for (const key of keys) counts[factLevel(facts[key])] += 1;
  return counts;
}

/** How many of some facts (the 91 by default) have a record whose day has come at `now`: for a grown-up's line, never shown to a child. */
export function dueCount(facts: FactRecords, now: number, keys: readonly string[] = ALL_FACTS): number {
  return keys.filter((key) => {
    const known = facts[key];
    return known !== undefined && isDue(known.review, now);
  }).length;
}
