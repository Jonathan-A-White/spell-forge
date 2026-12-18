// src/learn/maths/timed-round.ts — The round of Time me and which round is the best, as pure code (docs/times-tables-path.md, Part 2, Time me). The times family bound
// to src/learn/table-family/timed.ts, every name the one the app has always imported. Data and pure code: no screen, no storage, no timer. The clock is a parameter of
// every function that needs one, and each answer reads it twice: when its question is shown and when he answers.

import * as family from '../table-family/index.ts';
import type { TimedRound, TimedRules } from '../table-family/index.ts';
import { TIMES } from './families/times.ts';

export type { TimedAsk, TimedRound, TimedRules, TimedRun, TimedState } from '../table-family/index.ts';

/** The rules of a round (the times family's `rules.timed`): all of them are here, and nothing outside src/learn/table-family/timed.ts writes a number of it. */
export const TIMED_RULES: TimedRules = TIMES.rules.timed;

/** A round of a table: its 13 facts, each once, in an order the seed decides and never the table's own. The same seed gives the same round. */
export const startTimed = (table: number, seed: number, rules: TimedRules = TIMED_RULES): TimedRound => family.startTimed(TIMES, table, seed, rules);

export const { answered, betterRun, currentAsk, paused, resultOf, roundState, shown } = family;
