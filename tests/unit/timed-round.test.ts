// tests/unit/timed-round.test.ts — The round of Time me and which round is the best, as pure code (docs/times-tables-path.md, Part 2, Story 20). The clock is a
// parameter of every function, so no test waits on a real one.
import { describe, expect, it } from 'vitest';
import {
  TIMED_RULES,
  answered,
  betterRun,
  currentAsk,
  factsOfTable,
  paused,
  resultOf,
  roundState,
  shown,
  startTimed,
  type TimedRound,
  type TimedRun,
} from '../../src/learn/maths';

const run = (right: number, ms: number, at = 0, of = 13): TimedRun => ({ right, of, ms, at });

/** Plays a round: each answer taken `took` ms after its question is shown, the next question shown `gap` ms after the answer. */
function play(round: TimedRound, rights: readonly boolean[], took: number | readonly number[], gap = 5000): { round: TimedRound; clock: number } {
  let clock = 1_000;
  let now = round;
  rights.forEach((right, i) => {
    if (roundState(now) !== 'asking') return;
    now = shown(now, clock);
    clock += typeof took === 'number' ? took : (took[i] as number);
    now = answered(now, right, clock);
    clock += gap;
  });
  return { round: now, clock };
}

describe('the rules', () => {
  it('are three away, twenty seconds and five kept', () => {
    expect(TIMED_RULES).toEqual({ awayAt: 3, cap: 20000, keep: 5 });
  });
});

describe('startTimed', () => {
  it("asks each of the table's 13 facts once", () => {
    for (const table of [0, 4, 7, 12]) {
      const round = startTimed(table, 11);
      expect(round.asks).toHaveLength(13);
      expect([...round.asks.map((a) => a.fact)].sort()).toEqual([...factsOfTable(table)].sort());
      expect(new Set(round.asks.map((a) => a.fact)).size).toBe(13);
      expect(round.asks.every((a) => a.table === table)).toBe(true);
    }
  });

  it("is not in the table's order, whatever the seed", () => {
    const inOrder = factsOfTable(4);
    for (let seed = 0; seed < 200; seed += 1) {
      const facts = startTimed(4, seed).asks.map((a) => a.fact);
      expect(facts).not.toEqual(inOrder);
      expect(facts).not.toEqual([...inOrder].reverse());
    }
  });

  it('is the same for the same seed and differs for others, and asks some facts either way round', () => {
    expect(startTimed(6, 5)).toEqual(startTimed(6, 5));
    const orders = new Set(Array.from({ length: 20 }, (_, seed) => startTimed(6, seed).asks.map((a) => a.fact).join()));
    expect(orders.size).toBeGreaterThan(1);
    const swaps = new Set(Array.from({ length: 20 }, (_, seed) => startTimed(6, seed).asks.map((a) => a.swapped)).flat());
    expect(swaps).toEqual(new Set([true, false]));
  });

  it('begins asking its first question, with nothing shown, answered or timed', () => {
    const round = startTimed(4, 1);
    expect(roundState(round)).toBe('asking');
    expect(currentAsk(round)).toEqual(round.asks[0]);
    expect(round.times).toEqual([]);
    expect(resultOf(round, 0)).toBeNull();
  });
});

describe('the time of the round', () => {
  it("is the sum of its answers' times, with no time for the gaps between", () => {
    const took = Array.from({ length: 13 }, (_, i) => 1000 + i * 100);
    const { round } = play(startTimed(4, 3), Array(13).fill(true), took, 60_000);
    expect(roundState(round)).toBe('done');
    expect(resultOf(round, 99)).toEqual({ right: 13, of: 13, ms: took.reduce((a, b) => a + b, 0), at: 99 });
  });

  it('does not start before the question is shown, and the time before it is shown is nobody', () => {
    const round = startTimed(4, 3);
    // Answered with nothing shown: nothing is written.
    expect(answered(round, true, 5000)).toEqual(round);
    const timed = answered(shown(round, 10_000), true, 12_500);
    expect(timed.times).toEqual([2500]);
  });

  it('counts an answer over the cap as the cap', () => {
    const { round } = play(startTimed(4, 3), Array(13).fill(true), [TIMED_RULES.cap + 1, 90_000, ...Array(11).fill(1000)]);
    expect(round.times.slice(0, 2)).toEqual([TIMED_RULES.cap, TIMED_RULES.cap]);
    expect(resultOf(round, 0)?.ms).toBe(2 * TIMED_RULES.cap + 11 * 1000);
  });

  it('counts an answer at exactly the cap as the cap, and a backwards clock as nothing', () => {
    let round = shown(startTimed(4, 3), 1000);
    round = answered(round, true, 1000 + TIMED_RULES.cap);
    expect(round.times).toEqual([TIMED_RULES.cap]);
    round = answered(shown(round, 50_000), true, 40_000);
    expect(round.times[1]).toBe(0);
  });

  it('is changed by no call: each returns a new round', () => {
    const start = startTimed(4, 3);
    const snapshot = structuredClone(start);
    const a = shown(start, 100);
    answered(a, false, 200);
    paused(a);
    expect(start).toEqual(snapshot);
  });
});

describe('the questions', () => {
  it('go one at a time, and a right answer moves to the next', () => {
    const start = startTimed(7, 2);
    const after = answered(shown(start, 0), true, 1000);
    expect(currentAsk(after)).toEqual(start.asks[1]);
    expect(after.shownAt).toBeNull();
  });

  it('are not asked again after a miss: the next one comes', () => {
    const start = startTimed(7, 2);
    const after = answered(shown(start, 0), false, 1000);
    expect(currentAsk(after)).toEqual(start.asks[1]);
    expect(after.missed).toEqual([start.asks[0]?.fact]);
  });

  it('end the round after the thirteenth, with its result', () => {
    const { round } = play(startTimed(7, 2), [...Array(12).fill(true), false], 2000);
    expect(roundState(round)).toBe('done');
    expect(resultOf(round, 7)).toEqual({ right: 12, of: 13, ms: 26_000, at: 7 });
    expect(currentAsk(round)).toBeNull();
  });
});

describe('a pause', () => {
  it("throws the open question's time away, and the same question is asked again", () => {
    const start = startTimed(7, 2);
    const open = shown(start, 1000);
    const away = paused(open);
    expect(away.shownAt).toBeNull();
    expect(away.times).toEqual([]);
    expect(currentAsk(away)).toEqual(start.asks[0]);
    // He is back an hour later: the question is drawn again and timed from then.
    const back = answered(shown(away, 3_601_000), true, 3_602_500);
    expect(back.times).toEqual([1500]);
    expect(currentAsk(back)).toEqual(start.asks[1]);
  });

  it('with no question open changes nothing', () => {
    const start = startTimed(7, 2);
    expect(paused(start)).toEqual(start);
  });

  it('does not touch answers already given', () => {
    const one = answered(shown(startTimed(7, 2), 0), true, 1800);
    expect(paused(shown(one, 9000)).times).toEqual([1800]);
  });
});

describe('the clock put away', () => {
  it('is at the third miss: the round ends away, with no result', () => {
    const { round } = play(startTimed(7, 2), [true, false, true, false, true, false, true, true], 1500);
    expect(roundState(round)).toBe('away');
    expect(round.missed).toHaveLength(TIMED_RULES.awayAt);
    expect(round.times).toHaveLength(6);
    expect(resultOf(round, 0)).toBeNull();
    expect(currentAsk(round)).toBeNull();
  });

  it('is not at two misses', () => {
    const { round } = play(startTimed(7, 2), [false, false, ...Array(11).fill(true)], 1500);
    expect(roundState(round)).toBe('done');
    expect(resultOf(round, 0)).toMatchObject({ right: 11, of: 13 });
  });

  it('ignores a later answer, a later question shown and a pause', () => {
    const { round } = play(startTimed(7, 2), [false, false, false], 1000);
    expect(answered(shown(round, 99_999), true, 100_000)).toEqual(round);
    expect(paused(round)).toEqual(round);
  });

  it('is read from the rules given', () => {
    let round = startTimed(7, 2, { ...TIMED_RULES, awayAt: 1 });
    round = answered(shown(round, 0), false, 100);
    expect(roundState(round)).toBe('away');
  });
});

describe('betterRun', () => {
  it('prefers more right to faster', () => {
    expect(betterRun(run(13, 60_000), run(12, 30_000))).toBe(true);
    expect(betterRun(run(12, 30_000), run(13, 60_000))).toBe(false);
    expect(betterRun(run(12, 90_000), run(11, 20_000))).toBe(true);
  });

  it('prefers the faster of two all-right rounds, and an equal time stands as it was', () => {
    expect(betterRun(run(13, 41_000), run(13, 47_000))).toBe(true);
    expect(betterRun(run(13, 47_000), run(13, 41_000))).toBe(false);
    expect(betterRun(run(13, 47_000), run(13, 47_000))).toBe(false);
  });

  it('does not let time decide below all right: the earlier of two equal counts stands', () => {
    expect(betterRun(run(12, 10_000, 2), run(12, 50_000, 1))).toBe(false);
    expect(betterRun(run(12, 50_000, 2), run(12, 10_000, 1))).toBe(false);
  });

  it('takes a first round against none', () => {
    expect(betterRun(run(5, 99_000), undefined)).toBe(true);
  });

  it('rushing cannot pay: a faster round with fewer right is no better', () => {
    expect(betterRun(run(10, 5000), run(11, 90_000))).toBe(false);
  });
});
