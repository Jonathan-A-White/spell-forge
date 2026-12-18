// src/learn/maths/times-sets.ts — The set of 10 (docs/times-tables-path.md, Part 2, "Sets of 10 questions" and "How the 10 are picked"): which facts a
// set draws on, which of them come first, and which table each is asked of. The times family bound to src/learn/table-family/sets.ts, every name the one the app has
// always imported. Data and pure code: no screen, no storage, no clock and no chance of its own: the day, the tables' levels, the facts' records and the seed are
// all parameters, so the same ones give the same set.

import type { Levels } from 'learn-kit/table';
import * as family from '../table-family/index.ts';
import type { FactPool, SetOptions, SetPick, SetPool, SetRules } from '../table-family/index.ts';
import { TIMES } from './families/times.ts';
import type { MathsItem } from './items.ts';

export type { FactPool, SetOptions, SetPick, SetPool, SetRules } from '../table-family/index.ts';

/** The four pools in order, from the facts he has to the facts he has not met: Solid only, Solid and frontier, Frontier only, Any. */
export const SET_POOLS: readonly SetPool[] = family.SET_POOLS;

/** The rules of a set (the times family's `rules.sets`): all of them are here, and nothing outside src/learn/table-family/sets.ts writes a number of them. */
export const SET_RULES: SetRules = TIMES.rules.sets;

/** The level of a fact (by its key, '4x7') from the levels of its two tables ('x4' and 'x7' in `levels`, as `tableLevels` gives them). */
export const poolOf = (fact: string, levels: Levels): FactPool => family.poolOf(TIMES, fact, levels);

/**
 * A fact as a question, asked of one table: '4 × 7 = ?' (or '7 × 4 = ?' when `swapped`), with the answer and the table's own hint. The table must be
 * one of the fact's two factors; it decides whose try the answer is.
 */
export const factItem = (fact: string, table: number, swapped = false): MathsItem => family.factItem(TIMES, fact, table, swapped);

/** The questions of one set: which facts, each asked of one table either way round, in an order, the whole of it fixed by the seed (family.pickSet: the rules are written there). */
export const pickSet = (options: SetOptions): SetPick[] => family.pickSet(TIMES, options);
