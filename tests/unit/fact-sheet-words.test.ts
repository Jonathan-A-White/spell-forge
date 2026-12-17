// tests/unit/fact-sheet-words.test.ts: the words of the sheet a tap on the square opens (mw-g2cslw4.107): one fact, its level, how right he has been, how quick, and one next step by level.
// The tone is the point: true, short, and for motivation and direction, so no '%', no 'ms', no average and at most one numeral to a line.
import { describe, expect, it } from 'vitest';
import { FAST_RULES, fastTime, type FactKnown } from '../../src/learn/maths';
import { LEVEL_WORD, factSheetLines, factSheetWords } from '../../src/worlds/maths/fact-sheet-words';

const review = { step: 1, due: 0, lastWhen: 0, lapses: 0, rights: 0 };
const known = (extra: Partial<FactKnown> = {}): FactKnown => ({
  last: [true],
  review,
  ...extra,
});
const FAST_MS = fastTime(7, 8);

const newFact = undefined;
const lookAgain = known({ last: [true, true, false] });
const knowIt = known({
  last: [true, true, true, false, true],
  ms: [FAST_MS + 1000, FAST_MS - 500],
});
const fast = known({
  last: [true, true, true, true, true],
  ms: [FAST_MS - 1000, 2500],
  fast: true,
});

/** The numerals in a line: each run of digits (and a point inside one) is one number. */
const numerals = (line: string): string[] => line.match(/\d+(?:\.\d+)?/g) ?? [];

describe('the sheet of a fact', () => {
  it('names the fact large with its product, and its level in the square’s own words', () => {
    const words = factSheetWords('7x8', knowIt);
    expect(words.title).toBe('7 × 8 = 56');
    expect(words.level).toBe('know-it');
    expect(words.levelWord).toBe('Know it');
    expect(LEVEL_WORD).toEqual({
      new: 'New',
      'look-again': 'Look again',
      'know-it': 'Know it',
      fast: 'Fast',
    });
    expect(factSheetWords('0x5', undefined).title).toBe('0 × 5 = 0');
  });

  it('shows his last answers oldest first as ✓ and ✕, and says how many were right', () => {
    const words = factSheetWords('7x8', knowIt);
    expect(words.marks).toEqual(['✓', '✓', '✓', '✕', '✓']);
    expect(words.right).toBe('Right 4 times out of your last five.');
    expect(factSheetWords('7x8', known({ last: [true, true, true] })).right).toBe('Right every time in your last three.');
    expect(factSheetWords('7x8', known({ last: [false, false] })).right).toBe('Not right yet in your last two.');
    expect(factSheetWords('7x8', known({ last: [true] })).right).toBe('Your last answer was right.');
    expect(factSheetWords('7x8', known({ last: [false] })).right).toBe('Your last answer was not right.');
  });

  it('says a fact never answered is new, with no marks', () => {
    const words = factSheetWords('7x8', newFact);
    expect(words.level).toBe('new');
    expect(words.marks).toEqual([]);
    expect(words.right).toBe('Not answered yet.');
  });

  describe('Fast: the stats only', () => {
    const words = factSheetWords('7x8', fast);
    it('has the level, the marks and the times, and no next step and no Drill button', () => {
      expect(words.levelWord).toBe('Fast');
      expect(words.next).toEqual([]);
      expect(words.drill).toBeNull();
      expect(words.speed[0]).toBe('Your best: 2.5 seconds.');
    });
  });

  describe('Know it: what makes it fast, read from the fast rule, and how many he has so far', () => {
    it('names the rule’s count in words and the fast time, and the run he has', () => {
      const words = factSheetWords('7x8', knowIt);
      expect(words.drill).toBeNull();
      expect(FAST_RULES.inARow).toBe(2); // the words below are written for the rule as it stands; they read it, so they change with it
      expect(words.next).toEqual(['To make it Fast: get it right in Time me two times in a row, each in 4.5 seconds or less.', 'So far: 1 in a row.']);
    });

    it('counts none so far when his last timed answer was slow, and reads the count from FAST_RULES', () => {
      const slow = known({ last: [true], ms: [FAST_MS + 2000] });
      expect(factSheetWords('7x8', slow).next[1]).toBe('So far: none in a row.');
      const three = { ...FAST_RULES, inARow: 3 };
      expect(factSheetWords('7x8', knowIt, three).next[0]).toContain('three times in a row');
      const quicker = { ...FAST_RULES, think: 1000 };
      expect(factSheetWords('7x8', knowIt, quicker).next[0]).toContain(`each in ${(fastTime(7, 8, quicker) / 1000).toString()} seconds or less`);
    });

    it('says it plainly when he has no Time me times yet', () => {
      const words = factSheetWords('7x8', known({ last: [true, true] }));
      expect(words.speed[0]).toBe('Not timed yet: try Time me.');
      expect(words.next[1]).toBe('So far: none in a row.');
    });
  });

  describe.each([
    ['Look again', lookAgain, 'look-again'],
    ['New', newFact, 'new'],
  ] as const)('%s: what makes it Know it, and a way into Drill', (_name, record, level) => {
    it('names the know-it rule in words and offers Drill', () => {
      const words = factSheetWords('7x8', record);
      expect(words.level).toBe(level);
      expect(words.next).toEqual(['To make it Know it: answer it right from memory, with no hint.']);
      expect(words.drill).toBe('Look at it in Drill');
    });
  });

  describe('speed', () => {
    it('gives the best of his times in whole or half seconds beside the fast time', () => {
      const words = factSheetWords('7x8', known({ ms: [4210, 2740, 3100] }));
      expect(words.speed).toEqual(['Your best: 2.5 seconds.', 'Fast is 4.5 seconds or less.']);
      expect(factSheetWords('2x3', known({ ms: [3000] })).speed).toEqual(['Your best: 3 seconds.', 'Fast is 4 seconds or less.']);
      expect(factSheetWords('2x3', known({ ms: [1000] })).speed[0]).toBe('Your best: 1 second.');
    });

    it('says so, instead of an empty line, when there are no times', () => {
      for (const record of [newFact, lookAgain, known({ ms: [] })]) {
        const words = factSheetWords('7x8', record);
        expect(words.speed[0]).toBe('Not timed yet: try Time me.');
        expect(words.speed.every((line) => line.trim() !== '')).toBe(true);
      }
    });
  });

  it('carries no %, no ms, no average and at most one numeral to a line, at every level', () => {
    const records = [newFact, lookAgain, knowIt, fast, known({ last: [true, true], ms: [FAST_MS] }), known({ last: [false] })];
    for (const record of records) {
      const lines = factSheetLines(factSheetWords('7x8', record));
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) {
        expect(line, line).not.toMatch(/%|\bms\b|millisecond|average|mean\b/i);
        expect(numerals(line).length, line).toBeLessThanOrEqual(1);
      }
    }
  });
});
