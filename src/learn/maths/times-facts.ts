// src/learn/maths/times-facts.ts — A fact's record and the fast rule (docs/times-tables-path.md, Part 2, "How well he knows each fact"): which
// of the 91 facts a question is, what he has shown of it wherever it was asked, and when it is fast. The times family bound to
// src/learn/table-family/facts.ts, every name the one the app has always imported. Data and pure code: no screen, no storage, and the clock is a
// parameter of every function that needs one. Where the records are kept is src/worlds/maths/fact-store.ts.

import * as family from '../table-family/index.ts';
import type { FactAnswer, FactKnown, FactLevel, FactRecords, FactRules } from '../table-family/index.ts';
import { TIMES } from './families/times.ts';

export type { FactAnswer, FactHow, FactKnown, FactLevel, FactRecords, FactRules } from '../table-family/index.ts';

/** The fast rule: all of it is here (the times family's `rules.fast`), and nothing outside this constant writes a number of it. */
export const FAST_RULES: FactRules = TIMES.rules.fast;

/** How much of a record is kept. */
export const FACT_KEEP = family.FACT_KEEP;

/** A fact's name: its smaller factor first, 'x' between, so 4 × 7 and 7 × 4 are both '4x7'. */
export const factKey = (a: number, b: number): string => family.factKey(TIMES, a, b);

/** All 91 facts, 0 × 0 to 12 × 12, each once (as its key): the smaller factor first, in order. */
export const ALL_FACTS: readonly string[] = family.allFacts(TIMES);

/** The 13 facts of a table (as keys), by the other factor 0 to 12. A fact of two tables is in both. */
export const factsOfTable = (table: number): string[] => family.factsOfTable(TIMES, table);

/**
 * The fast time of a fact, in ms: time to think and a tap for each one its answer needs, Check among them (the digits of the product and
 * one more), so 4000 for a product of one digit, 4500 for two and 5000 for three. The rules are a parameter so that a later story can read
 * the tap from the child's own pace.
 */
export const fastTime = (a: number, b: number, rules: FactRules = FAST_RULES): number => family.fastTime(TIMES, a, b, rules);

/**
 * The record after an answer at `now`, which is the one rule that changes a record (family.noteFact, for the times family: the rule is written
 * there). Throws on a key that names none of the 91 facts.
 */
export const noteFact = (known: FactKnown | undefined, answer: FactAnswer, now: number, rules: FactRules = FAST_RULES): FactKnown | undefined =>
  family.noteFact(TIMES, known, answer, now, rules);

/** New with no record; look again when his last answer from memory was a miss; know it when it was right; fast when it was and `fast` is set. */
export const factLevel = (known: FactKnown | undefined): FactLevel => family.factLevel(known);

/** How many of a table's facts are fast. */
export const tableFastCount = (table: number, facts: FactRecords): number => family.tableFastCount(TIMES, table, facts);

/** A table is fast when all its facts but `allow` are (12 of 13). Read, never stored. */
export const tableFast = (table: number, facts: FactRecords, rules: FactRules = FAST_RULES): boolean => family.tableFast(TIMES, table, facts, rules);

/** How many of some facts (the 91 by default) are at each level: "You know 34 of the 91. 21 are fast" is know-it plus fast, and fast. */
export const levelCounts = (facts: FactRecords, keys: readonly string[] = ALL_FACTS): Record<FactLevel, number> => family.levelCounts(TIMES, facts, keys);

/** How many of some facts (the 91 by default) have a record whose day has come at `now`: for a grown-up's line, never shown to a child. */
export const dueCount = (facts: FactRecords, now: number, keys: readonly string[] = ALL_FACTS): number => family.dueCount(TIMES, facts, now, keys);
