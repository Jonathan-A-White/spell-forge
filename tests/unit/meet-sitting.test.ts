// tests/unit/meet-sitting.test.ts: one sitting of new facts as pure code (mw-r3lxnc9.13; docs/make-it-stick.md, decisions 1, 2 and 7): the order of its
// cards, a miss mended, a fact put down, its end and its early end. A and B are facts being taught; k1, k2 … are facts he knows.
import { describe, expect, it } from 'vitest';
import {
  MEET_RULES,
  marked,
  nextCard,
  sittingAnswered as answered,
  sittingResult,
  startSitting,
  type KnownAsk,
  type Sitting,
  type SittingCard,
} from '../../src/learn/table-family';

const knownFacts = (count: number, sure = true): KnownAsk[] => Array.from({ length: count }, (_, i) => ({ fact: `k${i + 1}`, sure }));

/** How a card is written here: 'A look', 'A', 'k' (any known fact), 'mend A', 'mend A otherWay'. */
const written = (card: SittingCard): string => {
  if (card.kind === 'end') return 'end';
  const fact = card.fact.startsWith('k') ? 'k' : card.fact;
  if (card.kind === 'look') return `${fact} look`;
  if (card.kind === 'mend') return `mend ${fact}${card.otherWay ? ' otherWay' : ''}`;
  return fact;
};

/** What is answered to the card shown: for a look card, whether he marks it got. The nth asking of each fact is counted from 1. */
type Child = (card: SittingCard & { fact: string }, nth: number) => boolean;
const allRight: Child = () => true;

interface Played {
  sitting: Sitting;
  cards: SittingCard[];
  shown: string[];
}

function play(sitting: Sitting, child: Child = allRight): Played {
  const cards: SittingCard[] = [];
  const asked: Record<string, number> = {};
  let now = sitting;
  for (let guard = 0; guard < 200; guard += 1) {
    const card = nextCard(now);
    if (card.kind === 'end') return { sitting: now, cards, shown: cards.map(written) };
    cards.push(card);
    if (card.kind === 'ask') asked[card.fact] = (asked[card.fact] ?? 0) + 1;
    const right = child(card, asked[card.fact] ?? 0);
    now = card.kind === 'look' ? marked(now, right) : answered(now, right);
  }
  throw new Error('The sitting does not end');
}

const sit = (teach: readonly string[], known: readonly KnownAsk[] = knownFacts(12), child: Child = allRight): Played =>
  play(startSitting({ teach, known }), child);

const askings = (cards: readonly SittingCard[]): string[] => cards.filter((card) => card.kind === 'ask').map(written);

const TWO = 'A look, k, A, B look, k, B, A, k, B, k, A, k, B'.split(', ');

describe('AC1: the worked sitting of two new facts', () => {
  it('is the 13 cards of the design, in its order, and both are in for today', () => {
    const { shown, sitting } = sit(['A', 'B']);
    expect(shown).toEqual(TWO);
    expect(sittingResult(sitting).facts).toEqual([
      { fact: 'A', asks: 3, misses: 0, in: true, down: false },
      { fact: 'B', asks: 3, misses: 0, in: true, down: false },
    ]);
    expect(sittingResult(sitting).tired).toBe(false);
  });

  it('asks a known fact cold and a taught fact not, each known fact once while another is left', () => {
    const { cards, sitting } = sit(['A', 'B']);
    const asks = cards.filter((card) => card.kind === 'ask');
    for (const card of asks) expect(card.cold).toBe(card.fact.startsWith('k'));
    expect(sittingResult(sitting).known).toEqual(['k1', 'k2', 'k3', 'k4', 'k5'].map((fact) => ({ fact, right: true })));
  });

  it('goes round the known facts again when all have been asked', () => {
    const { shown, sitting } = sit(['A', 'B'], knownFacts(1));
    expect(shown).toEqual(TWO);
    expect(sittingResult(sitting).known.map(({ fact }) => fact)).toEqual(['k1', 'k1', 'k1', 'k1', 'k1']);
  });

  it('changes no sitting in place', () => {
    const start = startSitting({ teach: ['A', 'B'], known: knownFacts(12) });
    const before = JSON.stringify(start);
    const played = play(start);
    expect(JSON.stringify(start)).toBe(before);
    expect(nextCard(start)).toEqual({ kind: 'look', fact: 'A' });
    expect(nextCard(played.sitting)).toEqual({ kind: 'end' });
    expect(answered(played.sitting, true)).toBe(played.sitting);
    expect(marked(played.sitting, true)).toBe(played.sitting);
    expect(answered(start, false)).toBe(start);
  });
});

describe('AC2: three new facts', () => {
  it('are 17 cards, each new fact after the one before it has had its first asking', () => {
    const { shown, sitting } = sit(['A', 'B', 'C']);
    expect(shown).toEqual('A look, k, A, B look, k, B, A, C look, B, C, A, k, C, B, k, k, C'.split(', '));
    expect(shown.indexOf('B look')).toBeGreaterThan(shown.indexOf('A'));
    expect(shown.indexOf('C look')).toBeGreaterThan(shown.indexOf('B'));
    expect(sittingResult(sitting).facts.map((fact) => fact.in)).toEqual([true, true, true]);
  });
});

/** Misses the askings of A whose numbers are given. */
const missesA =
  (...nth: number[]): Child =>
  (card, n) =>
    !(card.kind === 'ask' && card.fact === 'A' && nth.includes(n));

describe('AC3: a miss', () => {
  it('gives a mend, and the fact comes back after 1 other card', () => {
    const { shown, sitting } = sit(['A', 'B'], knownFacts(12), missesA(1));
    expect(shown.slice(0, 6)).toEqual(['A look', 'k', 'A', 'mend A', 'B look', 'A']);
    expect(sittingResult(sitting).facts[0]).toEqual({ fact: 'A', asks: 4, misses: 1, in: true, down: false });
  });

  it('goes back to the first gap from a later one', () => {
    const { shown } = sit(['A', 'B'], knownFacts(12), missesA(2));
    const at = shown.indexOf('mend A');
    expect(shown[at - 1]).toBe('A');
    expect(shown[at + 1]).not.toBe('A');
    expect(shown[at + 2]).toBe('A');
  });

  it('gives a mend drawn the other way at the second miss', () => {
    const { shown } = sit(['A', 'B'], knownFacts(12), missesA(1, 2));
    expect(shown.filter((card) => card.startsWith('mend'))).toEqual(['mend A', 'mend A otherWay']);
  });

  it('puts the fact down at the third, brings none in its place, and the sitting ends', () => {
    const { shown, sitting } = sit(['A', 'B'], knownFacts(12), missesA(1, 2, 3));
    const result = sittingResult(sitting);
    expect(result.facts).toEqual([
      { fact: 'A', asks: 3, misses: 3, in: false, down: true },
      { fact: 'B', asks: 3, misses: 0, in: true, down: false },
    ]);
    expect(shown.filter((card) => card.endsWith('look'))).toEqual(['A look', 'B look']);
    expect(shown.lastIndexOf('A')).toBeLessThan(shown.lastIndexOf('B'));
    expect(nextCard(sitting)).toEqual({ kind: 'end' });
  });

  it('brings no further new fact once two are put down', () => {
    const rules = { ...MEET_RULES, downAt: 1 };
    const child: Child = (card) => card.kind !== 'ask' || card.fact.startsWith('k');
    const { shown, sitting } = play(startSitting({ teach: ['A', 'B', 'C'], known: knownFacts(12), rules }), child);
    expect(shown).toEqual(['A look', 'k', 'A', 'mend A', 'B look', 'k', 'B', 'mend B', 'k']);
    expect(sittingResult(sitting).facts.map(({ fact, down }) => [fact, down])).toEqual([
      ['A', true],
      ['B', true],
    ]);
  });

  it('mends a known fact and does not ask it again', () => {
    const { cards, sitting } = sit(['A', 'B'], knownFacts(2, false), (card) => card.fact !== 'k1');
    const k1 = cards.filter((card) => card.kind !== 'end' && card.fact === 'k1');
    expect(k1).toEqual([
      { kind: 'ask', fact: 'k1', cold: true },
      { kind: 'mend', fact: 'k1', otherWay: false },
    ]);
    expect(sittingResult(sitting).known.filter(({ fact }) => fact === 'k1')).toEqual([{ fact: 'k1', right: false }]);
    expect(sittingResult(sitting).facts.map((fact) => fact.in)).toEqual([true, true]);
  });
});

describe('AC4: the most it asks, and how it ends', () => {
  it('ends within 24 askings when every answer is a miss, on a mend', () => {
    const { shown, cards } = sit(['A', 'B', 'C'], knownFacts(40, false), () => false);
    expect(askings(cards).length).toBeLessThanOrEqual(MEET_RULES.asksMost);
    expect(shown[shown.length - 1]).toMatch(/^mend/);
  });

  it('never asks more than asksMost, and the last it may ask is a known fact', () => {
    // every other asking of a taught fact is missed: neither is ever in for today, nor missed three times with downAt out of reach
    const sitting = startSitting({ teach: ['A', 'B'], known: knownFacts(40), rules: { ...MEET_RULES, downAt: 99 } });
    const { cards } = play(sitting, (card, n) => card.kind !== 'ask' || card.fact.startsWith('k') || n % 2 === 0);
    expect(askings(cards)).toHaveLength(MEET_RULES.asksMost);
    expect(askings(cards)[MEET_RULES.asksMost - 1]).toBe('k');
  });

  it('asks one known fact more when the last asking was a miss', () => {
    // B's third asking is the last card of the worked sitting: missed there twice more, it is put down on the last asking
    const { shown, sitting } = sit(['A', 'B'], knownFacts(12), (card, n) => !(card.kind === 'ask' && card.fact === 'B' && n >= 3));
    expect(sittingResult(sitting).facts[1]).toMatchObject({ fact: 'B', misses: 3, down: true });
    expect(shown.slice(-3)).toEqual(['B', 'mend B otherWay', 'k']);
  });

  it('holds a known fact for each fact taught when there are that many', () => {
    const rules = { ...MEET_RULES, knownToNew: 4 };
    const { sitting } = play(startSitting({ teach: ['A', 'B'], known: knownFacts(12), rules }));
    expect(new Set(sittingResult(sitting).known.map(({ fact }) => fact)).size).toBe(8);
    const few = play(startSitting({ teach: ['A', 'B'], known: knownFacts(3), rules }));
    expect(new Set(sittingResult(few.sitting).known.map(({ fact }) => fact)).size).toBe(3);
  });
});

/** Misses the known facts given. */
const missesKnown =
  (...facts: string[]): Child =>
  (card) =>
    !(card.kind === 'ask' && facts.includes(card.fact));

describe('AC5: worn out', () => {
  it('ends after two sure known facts missed one after the other, with one mend of the last', () => {
    const { cards, shown, sitting } = sit(['A', 'B'], knownFacts(12), missesKnown('k1', 'k2'));
    expect(shown).toEqual(['A look', 'k', 'mend k', 'A', 'B look', 'k', 'mend k']);
    expect(cards[cards.length - 1]).toEqual({ kind: 'mend', fact: 'k2', otherWay: false });
    expect(sittingResult(sitting).tired).toBe(true);
    expect(sittingResult(sitting).known).toEqual([
      { fact: 'k1', right: false },
      { fact: 'k2', right: false },
    ]);
    expect(sittingResult(sitting).facts).toEqual([{ fact: 'A', asks: 1, misses: 0, in: false, down: false }]);
  });

  it('does not with a right between them', () => {
    const { sitting } = sit(['A', 'B'], knownFacts(12), missesKnown('k1', 'k3'));
    expect(sittingResult(sitting).tired).toBe(false);
    expect(sittingResult(sitting).facts.map((fact) => fact.in)).toEqual([true, true]);
  });

  it('does not when one of the two is not sure', () => {
    for (const unsure of ['k1', 'k2']) {
      const known = knownFacts(12).map((k) => (k.fact === unsure ? { ...k, sure: false } : k));
      const { sitting } = sit(['A', 'B'], known, missesKnown('k1', 'k2'));
      expect(sittingResult(sitting).tired, unsure).toBe(false);
    }
  });
});

describe('mw-r3lxnc9.38: every answer missed, the facts taught put down before a sure known fact is reached', () => {
  const unsureThenSure = (sure: number): KnownAsk[] => [
    { fact: 'k1', sure: false },
    { fact: 'k2', sure: false },
    ...Array.from({ length: sure }, (_, i) => ({ fact: `k${i + 3}`, sure: true })),
  ];
  const allMissed: Child = () => false;
  const missesAllBut =
    (fact: string): Child =>
    (card) =>
      card.kind === 'ask' && card.fact === fact;

  it('asks a second sure fact before ending, and missed too he is tired', () => {
    const { cards, sitting } = sit(['A', 'B'], unsureThenSure(2), allMissed);
    const result = sittingResult(sitting);
    expect(result.facts.map((fact) => fact.down)).toEqual([true, true]);
    expect(result.known.map(({ fact }) => fact)).toEqual(['k1', 'k2', 'k3', 'k4']);
    expect(cards[cards.length - 1]).toEqual({ kind: 'mend', fact: 'k4', otherWay: false });
    expect(result.tired).toBe(true);
  });

  it('ends on the second sure fact answered right, and holds the one miss', () => {
    const { cards, sitting } = sit(['A', 'B'], unsureThenSure(2), missesAllBut('k4'));
    const result = sittingResult(sitting);
    expect(result.tired).toBe(false);
    expect(cards[cards.length - 1]).toEqual({ kind: 'ask', fact: 'k4', cold: true });
    expect(result.known.slice(2)).toEqual([
      { fact: 'k3', right: false },
      { fact: 'k4', right: true },
    ]);
  });

  it('still ends with only one sure fact, within asksMost', () => {
    const { cards, sitting } = sit(['A', 'B'], unsureThenSure(1), allMissed);
    expect(cards[cards.length - 1]).toEqual({ kind: 'mend', fact: 'k3', otherWay: false });
    expect(askings(cards).length).toBeLessThanOrEqual(MEET_RULES.asksMost);
    expect(sittingResult(sitting).tired).toBe(false);
    // the first sure fact is the last it may ask: the second is not asked
    const rules = { ...MEET_RULES, asksMost: askings(cards).length };
    const capped = play(startSitting({ teach: ['A', 'B'], known: unsureThenSure(2), rules }), allMissed);
    expect(askings(capped.cards)).toHaveLength(rules.asksMost);
    expect(sittingResult(capped.sitting).known.map(({ fact }) => fact)).toEqual(['k1', 'k2', 'k3']);
  });
});

describe('AC7: the mark, and no known facts', () => {
  it.each([['A'], ['B'], ['A', 'B']])('a Not yet on %s adds its mend before the first asking and changes no asking', (...facts) => {
    const { shown } = sit(['A', 'B'], knownFacts(12), (card) => card.kind !== 'look' || !facts.includes(card.fact));
    for (const fact of facts) expect(shown[shown.indexOf(`${fact} look`) + 1]).toBe(`mend ${fact}`);
    expect(shown.filter((card) => !card.startsWith('mend'))).toEqual(TWO);
  });

  it('fills the gaps with facts already in for today', () => {
    const { shown, sitting } = sit(['A', 'B', 'C'], []);
    // A is in for today at card 10 and B at card 12: the cards 11 and 14 to 16, when nothing is due, are theirs
    expect(shown).toEqual(['A look', 'B look', 'A', 'B', 'C look', 'A', 'C', 'B', 'C', 'A', 'A', 'B', 'C', 'A', 'B', 'A', 'C']);
    expect(sittingResult(sitting).facts.map((fact) => fact.in)).toEqual([true, true, true]);
    expect(sittingResult(sitting).known).toEqual([]);
  });

  it('still ends when nothing can stand between the askings', () => {
    // no run of right answers is long enough here (mw-r3lxnc9.30 puts a lone fact in after inARowAlone of them), so the cap is what ends it
    const rules = { ...MEET_RULES, inARowAlone: MEET_RULES.asksMost + 1 };
    const { cards, sitting } = play(startSitting({ teach: ['A'], known: [], rules }));
    expect(askings(cards)).toHaveLength(MEET_RULES.asksMost);
    expect(sittingResult(sitting).facts[0]).toMatchObject({ in: false, down: false });
  });

  it('is over at once with nothing to teach', () => {
    expect(nextCard(startSitting({ teach: [], known: knownFacts(3) }))).toEqual({ kind: 'end' });
  });

  it('never asks cold a fact it teaches', () => {
    const { cards } = sit(['A', 'B'], [{ fact: 'A', sure: true }, ...knownFacts(3)]);
    for (const card of cards) if (card.kind === 'ask' && card.cold) expect(card.fact).not.toBe('A');
  });
});

describe('mw-r3lxnc9.30: no known fact and none in for today, so nothing can stand between two askings', () => {
  const fewerThanAll = (cards: readonly SittingCard[]): void => expect(askings(cards).length).toBeLessThan(MEET_RULES.asksMost);
  const facts = (sitting: Sitting) => sittingResult(sitting).facts.map(({ fact, in: isIn }) => [fact, isIn]);
  const bothIn = [
    ['A', true],
    ['B', true],
  ];

  it('AC1: two new facts are both in for today', () => {
    const { cards, shown, sitting } = sit(['A', 'B'], []);
    fewerThanAll(cards);
    expect(facts(sitting)).toEqual(bothIn);
    // A is in after its third asking; it can stand between then, so B waits for two right answers with 2 or more other cards since
    expect(shown).toEqual(['A look', 'B look', 'A', 'B', 'A', 'B', 'A', 'A', 'A', 'B', 'A', 'A', 'A', 'B']);
  });

  it('AC2: one new fact is in for today after three right answers', () => {
    const { shown, sitting } = sit(['A'], []);
    expect(shown).toEqual(['A look', 'A', 'A', 'A']);
    expect(facts(sitting)).toEqual([['A', true]]);
  });

  it('AC3: a miss starts the count of three again', () => {
    const { shown, sitting } = sit(['A'], [], missesA(3));
    expect(shown).toEqual(['A look', 'A', 'A', 'A', 'mend A', 'A', 'A', 'A']);
    expect(sittingResult(sitting).facts).toEqual([{ fact: 'A', asks: 6, misses: 1, in: true, down: false }]);
  });

  it('AC4: the only known fact missed', () => {
    const { cards, sitting } = sit(['A', 'B'], [{ fact: 'K', sure: false }], missesKnown('K'));
    fewerThanAll(cards);
    expect(sittingResult(sitting).known).toEqual([{ fact: 'K', right: false }]);
    expect(facts(sitting)).toEqual(bothIn);
  });

  it('every known fact missed', () => {
    const { cards, sitting } = sit(['A', 'B'], knownFacts(2, false), missesKnown('k1', 'k2'));
    fewerThanAll(cards);
    expect(sittingResult(sitting).known.map(({ right }) => right)).toEqual([false, false]);
    expect(facts(sitting)).toEqual(bothIn);
  });
});
