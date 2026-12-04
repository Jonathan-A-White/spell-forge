// src/learn/maths/timed-round.ts — The round of Time me and which round is the best, as pure code (docs/times-tables-path.md, Part 2, Time me). Data and
// pure code: no screen, no storage, no timer. The clock is a parameter of every function that needs one, and each answer reads it twice: when its question
// is shown and when he answers. So nothing is left ticking, and the time between an answer and the next question being shown is never in the round.

import { factsOfTable } from './times-facts.ts';

/** The rules of a round: all of them are here, and nothing outside this constant writes a number of it. */
export const TIMED_RULES = {
  /** The misses that put the clock away: the path's struggling mark for a whole table. */
  awayAt: 3,
  /** The longest an answer counts for, in ms: a slower answer counts as this. */
  cap: 20000,
  /** How many rounds of a table are kept. */
  keep: 5,
};

/** The rules `startTimed` and `betterRun` read: `TIMED_RULES` unless a caller gives others. */
export type TimedRules = typeof TIMED_RULES;

/** One round of Time me that ran to its end. */
export interface TimedRun {
  right: number;
  of: number;
  /** The sum of his answer times, in ms. */
  ms: number;
  /** When it ended (ms since the epoch). */
  at: number;
}

/** One question of a round: a fact of the table, asked either way round. */
export interface TimedAsk {
  /** The fact's key ('4x7'). */
  fact: string;
  /** The table it is asked of. */
  table: number;
  /** The table's number second ('7 × 4') instead of first ('4 × 7'): `factItem(fact, table, swapped)` draws it. */
  swapped: boolean;
}

/** A round in progress. A value: every function below gives a new one and changes none. */
export interface TimedRound {
  table: number;
  /** The table's 13 facts once each, in the order they are asked. */
  asks: readonly TimedAsk[];
  /** The question he is on: an index into `asks`; `asks.length` when every question has been answered. */
  index: number;
  /** When the open question was shown (the clock's reading), or null when none is open. */
  shownAt: number | null;
  /** The time of each answer so far, in ms, each at most the cap. */
  times: readonly number[];
  /** The facts he has missed (or was not sure of), in the order asked. */
  missed: readonly string[];
  /** The rules this round runs by. */
  rules: TimedRules;
}

/** Where a round is: asking a question, done (every question answered), or away (the third miss put the clock away). */
export type TimedState = 'asking' | 'done' | 'away';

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

const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * A round of a table: its 13 facts, each once, in an order the seed decides and never the table's own (up or down: a child who can count on by the table is not
 * remembering it), each asked either way round. The same seed gives the same round. No question is shown yet.
 */
export function startTimed(table: number, seed: number, rules: TimedRules = TIMED_RULES): TimedRound {
  const next = generator(seed);
  const inOrder = factsOfTable(table);
  const backwards = [...inOrder].reverse();
  let facts = shuffled(inOrder, next);
  for (let tries = 0; tries < 20 && (same(facts, inOrder) || same(facts, backwards)); tries += 1) facts = shuffled(inOrder, next);
  // Twenty shuffles all in order is not a thing that happens; a turn of the table is the certain way out.
  if (same(facts, inOrder) || same(facts, backwards)) facts = [...inOrder.slice(1), ...inOrder.slice(0, 1)];
  const asks = facts.map((fact): TimedAsk => ({ fact, table, swapped: next() < 0.5 }));
  return { table, asks, index: 0, shownAt: null, times: [], missed: [], rules };
}

/** Where the round is. The third miss puts the clock away even on the last question. */
export function roundState(round: TimedRound): TimedState {
  if (round.missed.length >= round.rules.awayAt) return 'away';
  return round.index >= round.asks.length ? 'done' : 'asking';
}

/** The question he is on, or null when the round is over. */
export function currentAsk(round: TimedRound): TimedAsk | null {
  return roundState(round) === 'asking' ? (round.asks[round.index] ?? null) : null;
}

/** The open question was drawn at `now`: his time for it runs from here. Showing it again restarts the time; a round that is over shows nothing. */
export function shown(round: TimedRound, now: number): TimedRound {
  return roundState(round) === 'asking' ? { ...round, shownAt: now } : round;
}

/**
 * He answered the open question at `now`, right or not (Not sure is not right). The answer's time is from its question being shown to `now`, at most the cap and
 * never less than nothing; the next question is not open until it is shown, so no time runs between. An answer with no question open writes nothing.
 */
export function answered(round: TimedRound, right: boolean, now: number): TimedRound {
  const ask = currentAsk(round);
  if (!ask || round.shownAt === null) return round;
  const took = Math.min(Math.max(now - round.shownAt, 0), round.rules.cap);
  return {
    ...round,
    index: round.index + 1,
    shownAt: null,
    times: [...round.times, took],
    missed: right ? round.missed : [...round.missed, ask.fact],
  };
}

/** The page was hidden while a question was open: its time is thrown away and the same question waits to be shown again. */
export function paused(round: TimedRound): TimedRound {
  return round.shownAt === null ? round : { ...round, shownAt: null };
}

/**
 * The result of a round that ran to its end, as it ended at `now`: how many right, of how many, in how long (the sum of his answers' times). A round the clock was
 * put away in, or one not yet over, has none.
 */
export function resultOf(round: TimedRound, now: number): TimedRun | null {
  if (roundState(round) !== 'done') return null;
  return {
    right: round.times.length - round.missed.length,
    of: round.asks.length,
    ms: round.times.reduce((sum, ms) => sum + ms, 0),
    at: now,
  };
}

/** Whether every question of a round was answered right. */
const allRight = (run: Pick<TimedRun, 'right' | 'of'>): boolean => run.right === run.of;

/**
 * Whether `run` is a better round than `best`, which is none when he has not timed the table. More right beats faster. Among rounds with every answer right, less
 * time is better. Below all right time decides nothing, so two rounds of the same count are equal, and so are two of the same time: the earlier stands. Rushing
 * cannot pay: until a round is all right the only way to a better one is one more right, and after it the only way is faster with every answer still right.
 */
export function betterRun(run: Pick<TimedRun, 'right' | 'of' | 'ms'>, best: Pick<TimedRun, 'right' | 'of' | 'ms'> | undefined): boolean {
  if (!best) return true;
  if (run.right !== best.right) return run.right > best.right;
  return allRight(run) && allRight(best) && run.ms < best.ms;
}
