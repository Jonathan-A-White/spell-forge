// mw-9m54psq.6: what Math says happened (src/worlds/maths/maths-earnings.ts), pure. From one answer (how it was given, the fact's
// record before and after, the table it made solid) the Earnings to feed `earn`; never a coin, never a price. Design:
// docs/kestrel-home.md, 'What Math earns, beside Spelling'.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Earning } from '../../src/rewards';
import { ALL_FACTS, factKey, noteFact, type FactAnswer, type FactKnown } from '../../src/learn/maths';
import { noteAnswers, memoryFactStore } from '../../src/worlds/maths/fact-store';
import type { MathsFamily } from '../../src/learn/maths';
import { TIMES } from '../../src/learn/maths';
import { answerEarnings, endSitting, factChanged, heldEarning, heldNow, madeFastLabel, noteAnswered, madeSolidLabel, sittingEarning, type Happened } from '../../src/worlds/maths/maths-earnings';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-12-18T09:00:00Z').getTime();

/** What noteAnswers would say of one answer to a fact with this record, at the day. */
function change(known: FactKnown | undefined, answer: FactAnswer, now = NOW) {
  const after = noteFact(known, answer, now);
  return { fact: answer.fact, before: known, after, due: false, ...(known === undefined ? { due: true } : {}) };
}

describe('a right answer feeds the creature (AC5)', () => {
  it('a right answer with no hint that is no times fact is a right', () => {
    expect(answerEarnings({ right: true, how: 'recalled' })).toEqual([{ kind: 'right', subject: 'maths' }]);
  });

  it('a wrong answer, a helped one and a chosen one are nothing', () => {
    expect(answerEarnings({ right: false, how: 'recalled' })).toEqual([]);
    expect(answerEarnings({ right: true, how: 'helped' })).toEqual([]);
    expect(answerEarnings({ right: true, how: 'chosen' })).toEqual([]);
  });

  it('a Fill or Learn answer gives none, right or wrong', () => {
    const fact = { key: '4x7', due: true, before: 'new', after: 'know-it' } as const;
    expect(answerEarnings({ right: true, how: 'chosen', fact })).toEqual([]);
    expect(answerEarnings({ right: false, how: 'chosen', fact })).toEqual([]);
  });

  it('a Drill first answer that is due gives one', () => {
    const fact = { key: '4x7', due: true, before: 'new', after: 'know-it' } as const;
    expect(answerEarnings({ right: true, how: 'recalled', fact })).toEqual([{ kind: 'right', subject: 'maths' }]);
  });

  it('a fact right a second time the same day gives no right', () => {
    const first = change(undefined, { fact: '4x7', right: true, how: 'recalled' });
    expect(first.due).toBe(true);
    const second = { ...change(first.after, { fact: '4x7', right: true, how: 'recalled' }), due: false };
    const happened: Happened = { right: true, how: 'recalled', fact: factChanged(second) };
    expect(happened.fact?.due).toBe(false);
    expect(answerEarnings(happened)).toEqual([]);
  });

  it('a fact whose day has come is due again, a day later', async () => {
    const store = memoryFactStore();
    const [first] = await noteAnswers(store, [{ fact: '4x7', right: true, how: 'recalled' }], NOW);
    expect(first).toMatchObject({ fact: '4x7', due: true, before: undefined });
    const [same] = await noteAnswers(store, [{ fact: '4x7', right: true, how: 'recalled' }], NOW + 1000);
    expect(same.due).toBe(false);
    const [later] = await noteAnswers(store, [{ fact: '4x7', right: true, how: 'recalled' }], NOW + 2 * DAY);
    expect(later.due).toBe(true);
  });
});

describe('noteAnswers says what changed (AC5)', () => {
  it('gives each changed fact its record before and after, and none for an answer that writes nothing', async () => {
    const store = memoryFactStore();
    const changes = await noteAnswers(
      store,
      [
        { fact: '4x7', right: true, how: 'recalled' },
        { fact: '3x3', right: true, how: 'chosen' },
        { fact: '2x3', right: false, how: 'recalled' },
      ],
      NOW,
    );
    expect(changes.map((c) => c.fact)).toEqual(['4x7', '2x3']);
    expect(changes[0].before).toBeUndefined();
    expect(changes[0].after?.last).toEqual([true]);
    expect(changes[1].after?.last).toEqual([false]);
  });
});

describe('a fact made fast pays once (AC4, AC5)', () => {
  const fast = { key: '2x3', due: true, before: 'know-it', after: 'fast' } as const;

  it('a fact whose level became fast is mastered, with its once id and a label', () => {
    expect(answerEarnings({ right: true, how: 'timed', fact: fast })).toEqual([
      { kind: 'right', subject: 'maths' },
      { kind: 'mastered', subject: 'maths', label: '2 × 3 made fast', once: 'maths:times:2x3:fast' },
    ]);
  });

  it('a fact already fast is not mastered again, and one that stays below fast is not mastered', () => {
    expect(answerEarnings({ right: true, how: 'timed', fact: { ...fast, due: false, before: 'fast' } })).toEqual([]);
    expect(answerEarnings({ right: true, how: 'timed', fact: { ...fast, after: 'know-it' } })).toEqual([{ kind: 'right', subject: 'maths' }]);
  });

  it('the label names the fact, never the product', () => {
    expect(madeFastLabel('7x8')).toBe('7 × 8 made fast');
  });
});

describe('a table made solid pays once (AC3, AC5)', () => {
  it('a table that became solid is a set, with its once id and a label', () => {
    expect(answerEarnings({ right: true, how: 'recalled', solidTable: 4 })).toEqual([
      { kind: 'right', subject: 'maths' },
      { kind: 'set', subject: 'maths', label: '×4 made solid', once: 'maths:times:x4:solid' },
    ]);
  });

  it('a solid table pays even when the answer itself paid no right (the fact was not due)', () => {
    const fact = { key: '4x7', due: false, before: 'know-it', after: 'know-it' } as const;
    expect(answerEarnings({ right: true, how: 'recalled', fact, solidTable: 4 })).toEqual([
      { kind: 'set', subject: 'maths', label: '×4 made solid', once: 'maths:times:x4:solid' },
    ]);
  });

  it('no label holds a product', () => {
    const labels: string[] = [madeSolidLabel(12)];
    for (const key of ALL_FACTS) labels.push(madeFastLabel(key));
    for (const key of ALL_FACTS) {
      const [a, b] = key.split('x').map(Number);
      // the only numbers in a label are the two factors: the product is not one of them
      expect((madeFastLabel(factKey(a, b)).match(/\d+/g) ?? []).map(Number)).toEqual([a, b]);
    }
    for (const label of labels) expect(label).toMatch(/^(\d+ × \d+|×\d+) made (fast|solid)$/);
  });
});

describe('a sitting (AC2)', () => {
  it('is what he answered, how many were right and when, and none when nothing was answered', () => {
    expect(sittingEarning({ answered: 10, right: 7, startedAt: 5, endedAt: 9 })).toEqual({
      kind: 'sitting',
      subject: 'maths',
      answered: 10,
      right: 7,
      startedAt: 5,
      endedAt: 9,
    });
    expect(sittingEarning({ answered: 0, right: 0, startedAt: 5, endedAt: 9 })).toBeNull();
  });
});

describe('a sitting begins at its first answer (mw-9m54psq.42)', () => {
  afterEach(() => vi.useRealTimers());

  it('a Math left open a long time before the first answer records a sitting that begins at that answer', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const held = heldNow();
    const said: Earning[] = [];
    vi.setSystemTime(NOW + 10 * 60 * 1000);
    noteAnswered(held, true);
    vi.setSystemTime(NOW + 10 * 60 * 1000 + 4000);
    noteAnswered(held, false);
    vi.setSystemTime(NOW + 10 * 60 * 1000 + 9000);
    endSitting(held, async (earning) => Promise.resolve(said.push(earning)));
    expect(said).toEqual([
      { kind: 'sitting', subject: 'maths', answered: 2, right: 1, startedAt: NOW + 10 * 60 * 1000, endedAt: NOW + 10 * 60 * 1000 + 9000 },
    ]);
  });

  it('the next sitting begins at its own first answer, not when the last one ended', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const held = heldNow();
    const said: Earning[] = [];
    noteAnswered(held, true);
    endSitting(held, async (earning) => Promise.resolve(said.push(earning)));
    vi.setSystemTime(NOW + 60 * 1000);
    noteAnswered(held, true);
    vi.setSystemTime(NOW + 61 * 1000);
    endSitting(held, async (earning) => Promise.resolve(said.push(earning)));
    expect(said[1]).toMatchObject({ startedAt: NOW + 60 * 1000, endedAt: NOW + 61 * 1000 });
  });

  it('a sitting with no answer says nothing', () => {
    const said: Earning[] = [];
    endSitting(heldNow(), async (earning) => Promise.resolve(said.push(earning)));
    expect(said).toEqual([]);
  });
});

/** A made-up family: adding. Its code 'p' and sign '+' are its own, so no id or label of times can be right for it. */
const PLUS: MathsFamily = {
  ...TIMES,
  id: 'plus',
  sign: '+',
  code: 'p',
  fact: (table, row) => ({ left: table, right: row, answer: table + row }),
  words: { name: 'Adding', table: (table) => `Adding ${table}`, short: (table) => `+${table}`, said: (table, row) => `${table} plus ${row}` },
  nodeId: 'plus-tables',
  view: 'plus-tables',
};

describe('another family is paid under ids and words of its own (mw-9m54psq.47)', () => {
  const fast = { key: '2p3', due: true, before: 'know-it', after: 'fast' } as const;

  it('a fact made fast is mastered once, under the family id, worded with its sign', () => {
    expect(answerEarnings({ right: true, how: 'timed', fact: fast, family: PLUS })).toEqual([
      { kind: 'right', subject: 'maths' },
      { kind: 'mastered', subject: 'maths', label: '2 + 3 made fast', once: 'maths:plus:2p3:fast' },
    ]);
  });

  it('a table made solid is a set once, under the family id, worded with its own short name', () => {
    expect(answerEarnings({ right: true, how: 'recalled', solidTable: 4, family: PLUS })).toEqual([
      { kind: 'right', subject: 'maths' },
      { kind: 'set', subject: 'maths', label: '+4 made solid', once: 'maths:plus:p4:solid' },
    ]);
  });

  it('no id of another family is a times id, and a label never holds a product', () => {
    const earnings = answerEarnings({ right: true, how: 'recalled', fact: fast, solidTable: 4, family: PLUS });
    for (const earning of earnings) {
      if ('once' in earning && earning.once) expect(earning.once).not.toMatch(/^maths:times:/);
    }
    expect(madeFastLabel('2p3', PLUS)).toBe('2 + 3 made fast');
    expect(madeSolidLabel(4, PLUS)).toBe('+4 made solid');
  });

  it('the times tables are paid exactly as before, with the family given or not', () => {
    const times = { key: '2x3', due: true, before: 'know-it', after: 'fast' } as const;
    const expected = [
      { kind: 'right', subject: 'maths' },
      { kind: 'mastered', subject: 'maths', label: '2 × 3 made fast', once: 'maths:times:2x3:fast' },
      { kind: 'set', subject: 'maths', label: '×4 made solid', once: 'maths:times:x4:solid' },
    ];
    expect(answerEarnings({ right: true, how: 'timed', fact: times, solidTable: 4 })).toEqual(expected);
    expect(answerEarnings({ right: true, how: 'timed', fact: times, solidTable: 4, family: TIMES })).toEqual(expected);
    expect(madeFastLabel('7x8', TIMES)).toBe('7 × 8 made fast');
    expect(madeSolidLabel(12, TIMES)).toBe('×12 made solid');
  });
});

describe('a fact there the next day pays once (mw-r3lxnc9.17)', () => {
  it('is a step with its once id and a label that names the fact, never the product', () => {
    expect(heldEarning('3x4')).toEqual({ kind: 'step', subject: 'maths', label: '3 × 4 still there', once: 'maths:times:3x4:held' });
  });

  it('is kept under another family’s own id, sign and code', () => {
    expect(heldEarning('4p3', { id: 'plus', sign: '+', code: 'p' })).toEqual({ kind: 'step', subject: 'maths', label: '4 + 3 still there', once: 'maths:plus:4p3:held' });
  });
});
