// tests/unit/learn-keep.test.ts: what a sitting of Learn keeps (mw-r3lxnc9.16; docs/make-it-stick.md, decisions 2, 5 and 7): a meeting for each taught fact that was asked, the mark of a fact in
// for today raised to nearly, a known fact asked cold written and paid as any answer is, and nothing else: no mark missed, no try, no record for a fact being taught. The screen's side is
// learn-cards.test.tsx's, and the test over a stored child's progress is meet-nothing-lost.test.tsx's.
import { nextReview } from 'learn-kit/graph';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TIMES, type MathsFamily } from '../../src/learn/maths';
import { atOnceNext, emptyMeets, nextCard, settled, sittingResult, type Meets, type RowMark } from '../../src/learn/table-family';
import type { Earning } from '../../src/rewards';
import { memoryFactStore, type FactsKept, type FactStore } from '../../src/worlds/maths/fact-store';
import { answerBetween, answerOf, cardOf, cardsOver, factsToLearn, resultOf, startCards, tapCard, type CardRun, type Knows } from '../../src/worlds/maths/learn-cards.ts';
import { sittingKeeper } from '../../src/worlds/maths/learn-keep.ts';
import { memoryKeep, type MathsKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { memoryMeetStore, storageMeetStore, type MeetStore } from '../../src/worlds/maths/meet-store';

const NOW = Date.UTC(2026, 11, 24, 17);
const DAY = 86_400_000;

/** ×3 with ×1 and ×2 open and solid, so that 3 × 0, 3 × 1 and 3 × 2 are probably known and 3 × 3 and 3 × 4 are taught. */
const kept: MathsKept = { placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': [true, true, true, true, true], '2': [true, true, true, true, true] } };
/** 2 × 8 is at know it, 1 × 9 too: the sure known facts. */
const records: FactsKept['facts'] = Object.fromEntries(['2x8', '1x9'].map((fact, i) => [fact, { last: [true], review: nextReview(undefined, true, NOW - 3 * DAY + i) }]));

let keep: MathsKeep;
let facts: FactStore;
let meets: MeetStore;
let paid: Earning[];

beforeEach(() => {
  keep = memoryKeep(kept);
  facts = memoryFactStore({ facts: records, times: {} });
  meets = memoryMeetStore();
  paid = [];
});

const stores = (family: MathsFamily = TIMES) => ({ family, table: 3, open: [1, 2, 3], keep, facts, meets, earn: async (earning: Earning) => void paid.push(earning) });

const knows = (over: Partial<Knows> = {}): Knows => ({ table: 3, marks: {}, records, solid: [1, 2], open: [1, 2, 3], ...over });

/** Which of the pad's askings are missed: by the fact and whether it is asked cold. */
type Misses = (fact: string, cold: boolean) => boolean;
const NONE: Misses = () => false;

/** A sitting played through the keeper as the screen plays it, to its end, or left when `leave` says so. */
async function sit(misses: Misses = NONE, leave: (run: CardRun) => boolean = () => false, at = NOW): Promise<CardRun> {
  const keeper = sittingKeeper(stores());
  let run = startCards(TIMES, knows(), at)!;
  const taps = (next: CardRun): void => {
    const answer = answerBetween(run.sitting, next.sitting);
    if (answer) keeper.answered(answer, at);
    run = next;
  };
  while (nextCard(run.sitting).kind !== 'end' && !leave(run)) {
    const card = nextCard(run.sitting);
    if (card.kind === 'look') for (const tap of ['my-turn', 'flip', 'got-it'] as const) taps(tapCard(run, tap));
    else if (card.kind === 'mend') taps(tapCard(run, 'mended'));
    else if (card.kind === 'ask') taps(tapCard(run, misses(card.fact, card.cold) ? 'miss' : 'right'));
  }
  const left = nextCard(run.sitting).kind !== 'end';
  await keeper.over({ ...sittingResult(run.sitting), ...(left ? { left: true as const } : {}) }, at);
  return run;
}

const marks = async (): Promise<Record<string, string>> => (await keep.load()).tablePath?.['3']?.rows ?? {};
const meetingsOf = async (): Promise<Meets['facts']> => (await meets.load()).facts;
const rights = () => paid.filter((earning) => earning.kind === 'right');
const sittings = () => paid.filter((earning) => earning.kind === 'sitting');

describe('AC1: the meetings and the marks', () => {
  it('after a sitting of two with every answer right there is one meeting for each, in for today, and both rows are nearly', async () => {
    await sit();
    const met = await meetingsOf();
    expect(Object.keys(met).sort()).toEqual(['3x3', '3x4']);
    for (const fact of ['3x3', '3x4']) {
      expect(met[fact]!.meetings).toEqual([{ at: NOW, way: 'coins', asks: expect.any(Number), misses: 0, in: true }]);
      expect(met[fact]!.meetings[0].asks).toBeGreaterThanOrEqual(3);
    }
    expect(await marks()).toEqual({ '3': 'nearly', '4': 'nearly' });
    expect((await meets.load()).sittings).toEqual([NOW]);
  });

  it('a family with no picture is met the plain way', async () => {
    const plain: MathsFamily = { ...TIMES, picture: undefined };
    await sittingKeeper(stores(plain)).over({ tired: false, known: [], facts: [{ fact: '3x3', asks: 3, misses: 0, in: true, down: false }] }, NOW);
    expect((await meetingsOf())['3x3']!.meetings[0].way).toBe('plain');
  });

  it('a fact put down has `down` and no mark, and no mark is set to missed and no try written', async () => {
    await sit((fact) => fact === '3x3');
    const met = await meetingsOf();
    expect(met['3x3']!.meetings[0]).toMatchObject({ in: false, down: true, misses: 3 });
    expect(met['3x4']!.meetings[0]).not.toHaveProperty('down');
    expect(await marks()).toEqual({ '4': 'nearly' });
    expect((await keep.load()).tableTries).toEqual(kept.tableTries);
    expect((await facts.load()).facts).not.toHaveProperty('3x3');
  });

  it('a mark he has is never lowered', async () => {
    keep = memoryKeep({ ...kept, tablePath: { '3': { rows: { '3': 'missed', '6': 'known' } } } });
    await sit();
    expect(await marks()).toEqual({ '3': 'nearly', '4': 'nearly', '6': 'known' });
  });

  it('a sitting left after the first look writes no meeting for a fact never asked, and no sitting', async () => {
    await sit(NONE, (run) => nextCard(run.sitting).kind === 'ask');
    expect(await meetingsOf()).toEqual({});
    expect(await marks()).toEqual({});
    expect(paid).toEqual([]);
  });

  it('a sitting left writes its meetings, counts neither against a fact nor toward the day, and pays its sitting', async () => {
    await sit((fact) => fact === '3x3', (run) => run.sitting.taught.some((t) => t.down));
    const met = await meetingsOf();
    expect(met['3x3']!.meetings[0]).toMatchObject({ at: NOW, in: false });
    expect(met['3x3']!.meetings[0]).not.toHaveProperty('down');
    expect((await meets.load()).sittings).toEqual([]);
    expect(atOnceNext(await meets.load(), NOW)).toBe(2);
    expect(sittings()).toHaveLength(1);
  });

  it('a sitting that ended early writes its meetings as tired', async () => {
    // the sitting's facts were asked once before the two sure misses end it
    await sit((_, cold) => cold);
    const met = await meetingsOf();
    for (const one of Object.values(met)) expect(one!.meetings[0].tired).toBe(true);
    expect(Object.keys(met).length).toBeGreaterThan(0);
  });
});

describe('AC2: the facts he knows, and the pay', () => {
  it('a known fact asked cold and right is written as a recalled right and paid once', async () => {
    await sit();
    const after = (await facts.load()).facts;
    // probably known and never answered: now it has a record; a new fact being taught has none
    for (const fact of ['0x3', '1x3', '2x3']) expect(after[fact]!.last).toEqual([true]);
    expect(after).not.toHaveProperty('3x3');
    expect(after).not.toHaveProperty('3x4');
    const asked = Object.keys(after).filter((fact) => after[fact] !== records[fact] && JSON.stringify(after[fact]) !== JSON.stringify(records[fact]));
    expect(rights()).toHaveLength(asked.length);
  });

  it('a known fact asked twice in a sitting is paid once', async () => {
    const keeper = sittingKeeper(stores());
    keeper.answered({ fact: '2x8', cold: true, right: true }, NOW);
    keeper.answered({ fact: '2x8', cold: true, right: true }, NOW + 1000);
    await keeper.over({ tired: false, known: [], facts: [] }, NOW + 2000);
    expect(rights()).toHaveLength(1);
    expect((await facts.load()).facts['2x8']!.last).toEqual([true, true, true]);
    expect(paid.map((earning) => earning.kind)).toEqual(['right', 'sitting']);
    expect(sittings()[0]).toMatchObject({ answered: 2, right: 2 });
  });

  it('a known fact missed is written as a miss only once the sitting has ended, and only if he has had it', async () => {
    const save = vi.spyOn(facts, 'save');
    const keeper = sittingKeeper(stores());
    keeper.answered({ fact: '2x8', cold: true, right: false }, NOW);
    keeper.answered({ fact: '0x3', cold: true, right: false }, NOW);
    await Promise.resolve();
    expect(save).not.toHaveBeenCalled();
    await keeper.over({ tired: false, facts: [], known: [{ fact: '2x8', right: false }, { fact: '0x3', right: false }] }, NOW + 5000);
    const after = (await facts.load()).facts;
    expect(after['2x8']!.last).toEqual([true, false]);
    expect(after['2x8']!.review.lastWhen).toBe(NOW + 5000);
    expect(after).not.toHaveProperty('0x3');
    expect(rights()).toEqual([]);
  });

  it('a sitting that ended early writes no miss', async () => {
    await sittingKeeper(stores()).over({ tired: true, facts: [], known: [{ fact: '2x8', right: false }, { fact: '1x9', right: false }] }, NOW);
    expect((await facts.load()).facts).toEqual(records);
  });

  it('nothing is paid for "I got it" or for an answer to a fact being taught but the sitting’s own', async () => {
    const run = await sit((_, cold) => cold === false && false);
    const taughtAsks = run.sitting.taught.reduce((sum, t) => sum + t.asks.length, 0);
    expect(sittings()).toHaveLength(1);
    expect(sittings()[0]).toMatchObject({ answered: taughtAsks + run.sitting.knownAsked.length, right: taughtAsks + run.sitting.knownAsked.length });
    // the only other earnings are the known facts' rights
    expect(rights().length).toBeLessThanOrEqual(new Set(run.sitting.knownAsked.map((k) => k.fact)).size);
    expect(paid.filter((earning) => earning.kind !== 'right' && earning.kind !== 'sitting')).toEqual([]);
  });

  it('a sitting with no known fact pays nothing but itself', async () => {
    const keeper = sittingKeeper(stores());
    keeper.answered({ fact: '3x3', cold: false, right: true }, NOW);
    await keeper.over({ tired: false, known: [], facts: [{ fact: '3x3', asks: 1, misses: 0, in: false, down: false }] }, NOW);
    expect(paid.map((earning) => earning.kind)).toEqual(['sitting']);
    expect((await facts.load()).facts).toEqual(records);
  });
});

describe('mw-r3lxnc9.39: the write on hiding and the end’s write', () => {
  const asked = { fact: '3x3', asks: 1, misses: 0, in: false, down: false };
  const ended = { fact: '3x3', asks: 3, misses: 0, in: true, down: false };

  it('called at once, the end’s values stand: one meeting, one sitting in the day, paid once', async () => {
    const keeper = sittingKeeper(stores());
    keeper.answered({ fact: '3x3', cold: false, right: true }, NOW);
    keeper.hidden({ tired: false, known: [], facts: [asked], left: true }, NOW);
    await keeper.over({ tired: false, known: [], facts: [ended] }, NOW + 1000);
    expect((await meetingsOf())['3x3']!.meetings).toEqual([{ at: NOW + 1000, way: 'coins', asks: 3, misses: 0, in: true }]);
    expect((await meets.load()).sittings).toEqual([NOW + 1000]);
    expect(sittings()).toHaveLength(1);
  });

  it('keeps the meetings of earlier sittings, and the next sitting’s write adds to this one’s', async () => {
    const old = { at: NOW - DAY, way: 'coins' as const, asks: 3, misses: 0, in: false };
    const full = Array.from({ length: 12 }, (_, i) => ({ ...old, at: NOW - DAY + i }));
    meets = memoryMeetStore({ ...emptyMeets(), facts: { '3x3': { meetings: full, before: 0 } } });
    const keeper = sittingKeeper(stores());
    keeper.hidden({ tired: false, known: [], facts: [asked], left: true }, NOW);
    keeper.hidden({ tired: false, known: [], facts: [asked], left: true }, NOW + 1);
    await keeper.over({ tired: false, known: [], facts: [ended] }, NOW + 2);
    expect((await meetingsOf())['3x3']).toMatchObject({ before: 1 });
    expect((await meetingsOf())['3x3']!.meetings.map((one) => one.at)).toEqual([...full.slice(1).map((one) => one.at), NOW + 2]);
    await keeper.over({ tired: false, known: [], facts: [ended] }, NOW + 3);
    expect((await meetingsOf())['3x3']!.meetings.slice(-2).map((one) => one.at)).toEqual([NOW + 2, NOW + 3]);
  });
});

describe('which facts a sitting teaches, with what is kept of the ones before', () => {
  const meeting = (over: Partial<Meets['facts'][string] extends infer F ? (F extends { meetings: readonly (infer M)[] } ? M : never) : never> = {}) => ({
    at: NOW - DAY,
    way: 'coins' as const,
    asks: 3,
    misses: 0,
    in: true,
    ...over,
  });
  const met = (all: Record<string, ReturnType<typeof meeting>>): Meets => ({
    ...emptyMeets(),
    facts: Object.fromEntries(Object.entries(all).map(([fact, one]) => [fact, { meetings: [one], before: 0 }])),
  });
  const teach = (keptMeets: Meets, over: Partial<Knows> = {}) => factsToLearn(TIMES, knows({ meets: keptMeets, ...over }), [], NOW);

  it('teaches three once the last sitting’s facts were all held', () => {
    expect(teach(met({ '2x6': meeting({ next: 'held' }), '2x7': meeting({ next: 'held' }) }))).toHaveLength(3);
  });

  it('takes a fact begun first, one of the sitting’s places, and no new one too like it', () => {
    expect(teach(met({ '3x4': meeting({ in: false, down: true }) }))).toEqual(['3x4', '3x3']);
    expect(teach(met({ '3x9': meeting({ in: false }) }))).toEqual(['3x9', '3x5']);
    expect(teach(met({ '3x9': meeting({ next: 'lost' }), '3x11': meeting({ in: false }) }))).toEqual(['3x9', '3x11']);
  });

  it('does not teach again a fact in for today that waits for its check, however long ago', () => {
    expect(teach(met({ '3x3': meeting() }))).not.toContain('3x3');
    expect(teach(met({ '3x3': meeting({ at: NOW - 30 * DAY }) }))).not.toContain('3x3');
  });

  it('keeps a new fact unlike those taught in the last seven days', () => {
    // 3 × 7 is made of the same digits as 3 × 4
    const marked: Knows['marks'] = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 8, 10, 11, 12].map((row) => [String(row), 'known']));
    expect(teach(met({ '3x4': meeting({ next: 'held' }) }), { marks: marked })).toEqual(['3x9']);
    expect(teach(met({ '3x4': meeting({ next: 'held', at: NOW - 8 * DAY }) }), { marks: marked })).toEqual(['3x7']);
  });

  it('starts no sitting after two in a day that had a fact in for today', () => {
    const two: Meets = { ...emptyMeets(), sittings: [NOW - 3600_000, NOW - 1000] };
    expect(startCards(TIMES, knows({ meets: two }), NOW)).toBeNull();
    expect(startCards(TIMES, knows({ meets: two }), NOW + DAY)).not.toBeNull();
    expect(startCards(TIMES, knows({ meets: { ...two, sittings: [NOW - DAY, NOW - 1000] } }), NOW)).not.toBeNull();
  });
});

describe('mw-r3lxnc9.61: a fact taken as known that he misses is taught from then on', () => {
  const LATER = NOW + 60_000;

  /** A whole sitting as the screen plays it, its check too, from what is kept now. `missed` is met with a miss each time it is asked. */
  async function playOut(missed: (fact: string) => boolean, over: Partial<Knows> = {}, leave: (run: CardRun) => boolean = () => false) {
    const keeper = sittingKeeper(stores());
    let run = startCards(TIMES, knows({ records: (await facts.load()).facts, meets: await meets.load(), ...over }), NOW)!;
    const asked: string[] = [];
    const taps = (next: CardRun): void => {
      const answer = answerOf(run, next);
      if (answer?.owed) keeper.checked(answer, NOW);
      else if (answer) keeper.answered(answer, NOW);
      run = next;
    };
    while (!cardsOver(run) && !leave(run)) {
      const card = cardOf(run);
      if (card.kind === 'look') for (const tap of ['my-turn', 'flip', 'got-it'] as const) taps(tapCard(run, tap));
      else if (card.kind === 'mend') taps(tapCard(run, 'mended'));
      else if (card.kind === 'ask') {
        if (card.cold) asked.push(card.fact);
        taps(tapCard(run, missed(card.fact) ? 'miss' : 'right'));
      }
    }
    await keeper.over({ ...resultOf(run), ...(cardsOver(run) ? {} : { left: true as const }) }, NOW);
    return { run, asked };
  }

  const next = async (over: Partial<Knows> = {}) =>
    factsToLearn(TIMES, knows({ records: (await facts.load()).facts, meets: await meets.load(), ...over }), [], LATER);

  /** A fact met yesterday and in for today, so that a sitting opens on its check. */
  const oweCheck = (...owedFacts: string[]): Meets => ({
    ...emptyMeets(),
    facts: Object.fromEntries(owedFacts.map((fact) => [fact, { meetings: [{ at: NOW - DAY, way: 'coins' as const, asks: 3, misses: 0, in: true }], before: 0 }])),
  });

  /** ×3 row 6 marked known with no record: taken as known by its mark alone (3 × 6 is not probably known, ×6 being neither solid nor left out of the order). */
  const marked: Record<string, RowMark> = { '6': 'known' };

  it.each([
    { kind: 'probably known', where: 'between the new facts', fact: '1x3', row: '1', rows: {}, start: undefined },
    { kind: 'marked', where: 'between the new facts', fact: '3x6', row: '6', rows: marked, start: undefined },
    { kind: 'probably known', where: 'in the check', fact: '0x3', row: '0', rows: {}, start: ['3x4'] },
    { kind: 'marked', where: 'in the check', fact: '3x6', row: '6', rows: marked, start: ['3x4', '3x7'] },
  ])('a $kind fact missed $where is among the facts the next sitting teaches', async ({ kind, fact, row, rows, start }) => {
    keep = memoryKeep({ ...kept, tablePath: { '3': { rows } } });
    // with no sure fact the check asks the ones taken as known, and a sitting reaches the marked row
    facts = memoryFactStore({ facts: start || kind === 'marked' ? {} : records, times: {} });
    if (start) meets = memoryMeetStore(oweCheck(...start));
    const before = { records: (await facts.load()).facts, meets: await meets.load() };

    const { asked, run } = await playOut((one) => one === fact, { marks: rows });

    expect(asked).toContain(fact);
    expect(resultOf(run).tired).toBe(false);
    expect(await next({ marks: rows })).toContain(fact);
    // no entry in his record and no mark lowered
    expect((await facts.load()).facts[fact]).toEqual(before.records[fact]);
    expect((await facts.load()).facts).not.toHaveProperty(fact);
    expect((await marks())[row]).toBe((rows as Record<string, string>)[row]);
    // no failure of the fact, no way to compare, no sitting of the day
    const met = (await meets.load()).facts[fact]!;
    expect(met.meetings).toEqual([]);
    expect(met.before).toBe(0);
  });

  it('is taught in the next sitting, and no longer asked as one he knows', async () => {
    await playOut((fact) => fact === '1x3');
    const { run, asked } = await playOut(() => false);
    expect(run.sitting.taught.map((taught) => taught.fact)).toContain('1x3');
    expect(asked).not.toContain('1x3');
  });

  it('counts toward no day’s sittings and changes no count of how many at once', async () => {
    await sittingKeeper(stores()).over({ tired: false, facts: [], known: [{ fact: '1x3', right: false }] }, NOW);
    const after = await meets.load();
    expect(after.sittings).toEqual([]);
    expect(atOnceNext(after, LATER)).toBe(2);
  });

  it('leaves the count of a sitting whose facts were all held as it was', async () => {
    await sittingKeeper(stores()).over({ tired: false, facts: [{ fact: '3x3', asks: 3, misses: 0, in: true, down: false }], known: [{ fact: '1x3', right: false }] }, NOW);
    const held = settled(await meets.load(), '3x3', true);
    expect(atOnceNext(held, LATER + DAY)).toBe(3);
  });

  it('is kept over the phone’s storage, and by a sitting he left', async () => {
    localStorage.clear();
    meets = storageMeetStore('kit', TIMES);
    await playOut((fact) => fact === '1x3', {}, (run) => cardOf(run).kind === 'ask' && (run.sitting.knownAsked.some((k) => !k.right)));
    expect(factsToLearn(TIMES, knows({ meets: await storageMeetStore('kit', TIMES).load() }), [], LATER)).toContain('1x3');
  });

  it('a fact with a record that he misses is written in his record, not in the meetings', async () => {
    await sittingKeeper(stores()).over({ tired: false, facts: [], known: [{ fact: '2x8', right: false }] }, NOW);
    expect((await meets.load()).facts).not.toHaveProperty('2x8');
    // nor one he had right earlier in the same sitting
    const keeper = sittingKeeper(stores());
    keeper.answered({ fact: '1x3', cold: true, right: true }, NOW);
    await keeper.over({ tired: false, facts: [], known: [{ fact: '1x3', right: true }, { fact: '1x3', right: false }] }, NOW);
    expect((await meets.load()).facts).not.toHaveProperty('1x3');
  });

  it('after a sitting that ended early it is not among them', async () => {
    const { run } = await playOut((fact) => !['3x3', '3x4'].includes(fact));
    expect(resultOf(run).tired).toBe(true);
    expect(resultOf(run).known.filter(({ right }) => !right).map(({ fact }) => fact)).toContain('1x3');
    expect((await meets.load()).facts).not.toHaveProperty('1x3');
    expect(await next()).not.toContain('1x3');
  });

  it('written on hiding, it is taken back when the sitting then ends early, and kept once when it does not', async () => {
    const miss = [{ fact: '1x3', right: false }];
    const worn = sittingKeeper(stores());
    worn.hidden({ tired: false, facts: [], known: miss, left: true }, NOW);
    await worn.over({ tired: true, facts: [], known: [...miss, { fact: '2x8', right: false }, { fact: '1x9', right: false }] }, NOW);
    expect((await meets.load()).facts).not.toHaveProperty('1x3');

    const keeper = sittingKeeper(stores());
    keeper.hidden({ tired: false, facts: [], known: miss, left: true }, NOW);
    keeper.hidden({ tired: false, facts: [], known: miss, left: true }, NOW + 1);
    await vi.waitFor(async () => expect(await next()).toContain('1x3'));
    await keeper.over({ tired: false, facts: [], known: miss }, NOW + 2);
    expect((await meets.load()).facts['1x3']).toMatchObject({ meetings: [], before: 0 });
  });
});

describe('mw-r3lxnc9.87: a check left on the mend of a sure miss', () => {
  const owedFacts = ['3x6', '3x7', '3x8'];
  const oweCheck = (): Meets => ({
    ...emptyMeets(),
    facts: Object.fromEntries(owedFacts.map((fact) => [fact, { meetings: [{ at: NOW - DAY, way: 'coins' as const, asks: 3, misses: 0, in: true }], before: 0 }])),
  });

  /** Records at know it: the two of the file, and those given. */
  const knowing = (...more: string[]): FactsKept['facts'] => ({
    ...records,
    ...Object.fromEntries(more.map((fact, i) => [fact, { last: [true], review: nextReview(undefined, true, NOW - 2 * DAY + i) }])),
  });

  /** Plays the check of three owed facts, missing what `missed` says, and leaves it on the mend of the `nth` miss of a fact with a record. */
  async function leaveOnMend(had: FactsKept['facts'], missed: (fact: string) => boolean, nth: number) {
    facts = memoryFactStore({ facts: had, times: {} });
    meets = memoryMeetStore(oweCheck());
    const keeper = sittingKeeper(stores());
    let run = startCards(TIMES, knows({ records: had, meets: await meets.load() }), NOW)!;
    let sure = 0;
    for (let taps = 0; taps < 30; taps += 1) {
      const card = cardOf(run);
      if (card.kind !== 'ask' && card.kind !== 'mend') break;
      if (card.kind === 'mend' && card.fact in had && ++sure === nth) break;
      const next = tapCard(run, card.kind === 'mend' ? 'mended' : missed(card.fact) ? 'miss' : 'right');
      const answer = answerOf(run, next);
      if (answer?.owed) keeper.checked(answer, NOW);
      else if (answer) keeper.answered(answer, NOW);
      run = next;
    }
    expect(cardOf(run).kind).toBe('mend');
    const result = resultOf(run);
    await keeper.over({ ...result, left: true }, NOW);
    return result;
  }

  it('on the second sure miss he is worn out: the records are unchanged and no missed fact is kept', async () => {
    // every known fact he can be asked has a record, so that two sure ones stand next to each other; the owed one between them is missed too
    const had = knowing('0x3', '1x3', '2x3');
    const result = await leaveOnMend(had, () => true, 2);
    expect(result.known.filter(({ right }) => !right)).toHaveLength(2);
    expect(result.tired).toBe(true);
    expect((await facts.load()).facts).toEqual(had);
    expect(Object.values((await meets.load()).facts).filter((one) => one?.missed !== undefined)).toEqual([]);
  });

  it('on the first sure miss what he missed is kept', async () => {
    // 0 x 3 is probably known and has no record; the second sure fact asked is missed, after it
    const had = knowing('1x3', '2x3');
    let asked = 0;
    const result = await leaveOnMend(had, (fact) => fact === '0x3' || (fact in had && ++asked === 2), 1);
    expect(result.tired).toBe(false);
    const after = (await facts.load()).facts;
    const [{ fact: lost }] = result.known.filter(({ fact, right }) => !right && fact in had);
    expect(after[lost].last).toEqual([true, false]);
    expect((await meets.load()).facts['0x3']).toMatchObject({ meetings: [], before: 0 });
  });
});

describe('mw-r3lxnc9.88: facts already begun are kept apart from each other', () => {
  /** Begun by being missed as ones he knows, the first given the oldest. */
  const begunOf = (...all: string[]): Meets => ({
    ...emptyMeets(),
    facts: Object.fromEntries(all.map((fact, i) => [fact, { meetings: [], before: 0, missed: NOW - DAY + i }])),
  });
  const teach = (keptMeets: Meets, over: Partial<Knows> = {}) => factsToLearn(TIMES, knows({ meets: keptMeets, ...over }), [], NOW);
  /** Every row of x3 marked known but those given. */
  const allBut = (...open: number[]): Knows['marks'] => Object.fromEntries(TIMES.rows.filter((row) => !open.includes(row)).map((row) => [String(row), 'known']));

  it('gives only the first of two look-alikes, and the unlike fact after them in the second place', () => {
    expect(teach(begunOf('3x4', '3x7'), { marks: allBut() })).toEqual(['3x4']);
    expect(teach(begunOf('3x4', '3x7', '3x9'), { marks: allBut() })).toEqual(['3x4', '3x9']);
  });

  it('gives the second place to a new fact when no other one begun is unlike', () => {
    expect(teach(begunOf('3x4', '3x7'), { marks: allBut(9) })).toEqual(['3x4', '3x9']);
  });

  it('gives the one passed over in the next sitting', () => {
    const kept = begunOf('3x4', '3x7');
    const after: Meets = { ...kept, facts: { ...kept.facts, '3x4': { meetings: [{ at: NOW, way: 'coins', asks: 3, misses: 0, in: true }], before: 0 } } };
    expect(teach(after, { marks: allBut() })).toEqual(['3x7']);
  });

  it('always gives one fact begun alone', () => {
    expect(teach(begunOf('3x7'), { marks: allBut() })).toEqual(['3x7']);
  });
});
