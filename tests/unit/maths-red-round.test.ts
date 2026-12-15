// mw-g2cslw4.106: "Math on my red rows": a Math round (createMathsFlow aim: { red: table }) of only the table's look-again and nearly rows, shuffled, each asked twice,
// never the same fact twice running (one asking of a solid fact between when there is a single row). Marks by the round's own rule; no try toward solid.
import { beforeEach, describe, expect, it } from 'vitest';
import { memoryStore, type GraphStore } from 'learn-kit/graph';
import { factOf, wrongAnswerFor, type RowMark } from '../../src/learn/maths';
import { createMathsFlow, memoryKeep, type MathsFlow, type MathsKeep, type MathsQuestion } from '../../src/worlds/maths/maths-flow';
import { memoryFactStore, type FactStore } from '../../src/worlds/maths/fact-store';

const NOW = Date.UTC(2026, 11, 15, 9, 0, 0);

let store: GraphStore;
let keep: MathsKeep;
let facts: FactStore;

/** The row of a question of the ×4 table: its other factor. */
const rowOf = (q: MathsQuestion, table = 4): number => {
  const [a, b] = factOf(q.item.problem) as [number, number];
  return a === table ? b : a;
};

async function redFlow(rows: Record<string, RowMark>, seed = 7, table = 4): Promise<MathsFlow> {
  store = memoryStore();
  facts = memoryFactStore();
  keep = memoryKeep({ placement: null, tries: {}, tables: [table], tablePath: { [String(table)]: { rows } } });
  return createMathsFlow({ store, keep, facts, now: () => NOW, seed, aim: { red: table } });
}

/** Asks and answers to the end: `how(row, nth)` says whether the nth asking (1 or 2) of a row is answered right, wrong or right after a hint. */
async function play(flow: MathsFlow, how: (row: number, nth: number) => 'right' | 'wrong' | 'hinted'): Promise<MathsQuestion[]> {
  const asked: MathsQuestion[] = [];
  const seen = new Map<number, number>();
  for (let guard = 0; guard < 80; guard += 1) {
    const q = await flow.question();
    if (!q) break;
    asked.push(q);
    const row = rowOf(q);
    const nth = (seen.get(row) ?? 0) + 1;
    seen.set(row, nth);
    const plan = how(row, nth);
    await flow.answer(plan === 'wrong' ? wrongAnswerFor(q.item) : q.item.answer, { hinted: plan === 'hinted' });
  }
  return asked;
}

const marks = async (): Promise<Record<string, RowMark>> => (await keep.load()).tablePath?.['4']?.rows ?? {};

beforeEach(() => {
  store = memoryStore();
});

describe('a Math round on a table\'s red rows', () => {
  const RED = { '3': 'missed', '7': 'nearly', '9': 'missed', '2': 'known', '5': 'known' } as const;

  it('asks each look-again and nearly row exactly twice, never the same fact twice in a row, and no known row', async () => {
    for (const seed of [1, 2, 3, 7, 11, 42, 99]) {
      const flow = await redFlow(RED, seed);
      const asked = await play(flow, () => 'right');
      const rows = asked.map((q) => rowOf(q));
      expect(rows.length).toBe(6);
      for (const row of [3, 7, 9]) expect(rows.filter((r) => r === row).length).toBe(2);
      for (let i = 1; i < rows.length; i += 1) expect(rows[i]).not.toBe(rows[i - 1]);
      for (const q of asked) {
        expect(q.item.table).toBe(4);
        expect(q.stage).not.toBe('placement');
      }
    }
  });

  it('with one red row, the second asking comes after one solid fact of the same table', async () => {
    const one = await redFlow({ '6': 'missed', '2': 'known', '5': 'known' }, 5);
    const asked = await play(one, () => 'right');
    const rows = asked.map((q) => rowOf(q));
    expect(rows.length).toBe(3);
    expect(rows[0]).toBe(6);
    expect(rows[2]).toBe(6);
    expect([2, 5]).toContain(rows[1]);
  });

  it('the round is over after its last asking, and a table that is not open is asked nothing', async () => {
    const flow = await redFlow(RED);
    await play(flow, () => 'right');
    expect(await flow.question()).toBeNull();
    const closed = createMathsFlow({ store, keep: memoryKeep({ placement: null, tries: {}, tables: [1], tablePath: { '4': { rows: { '3': 'missed' } } } }), now: () => NOW, seed: 7, aim: { red: 4 } });
    expect(await closed.question()).toBeNull();
  });

  it('a row with nothing red or nearly in the table asks nothing', async () => {
    const flow = await redFlow({ '2': 'known' });
    expect(await flow.question()).toBeNull();
  });

  it('marks by the rule: both right with no hint is Know it, one right is Nearly, none right is look again', async () => {
    const flow = await redFlow({ '3': 'missed', '7': 'nearly', '9': 'missed', '2': 'known' });
    await play(flow, (row, nth) => (row === 3 ? 'right' : row === 7 ? (nth === 1 ? 'right' : 'wrong') : 'wrong'));
    expect(await marks()).toMatchObject({ '3': 'known', '7': 'nearly', '9': 'missed', '2': 'known' });
  });

  it('a wrong first asking and a right second is Nearly, and a right with a hint is not Know it', async () => {
    const flow = await redFlow({ '3': 'missed', '7': 'missed' });
    await play(flow, (row, nth) => (row === 3 ? (nth === 1 ? 'wrong' : 'right') : nth === 1 ? 'hinted' : 'right'));
    expect(await marks()).toMatchObject({ '3': 'nearly', '7': 'nearly' });
  });

  it('the second asking is not a repeat: no question is marked repeat, and a wrong first asking does not add a third', async () => {
    const flow = await redFlow(RED);
    const asked = await play(flow, () => 'wrong');
    expect(asked.length).toBe(6);
    expect(asked.some((q) => q.repeat)).toBe(false);
  });

  it('writes no try toward solid and never moves the node', async () => {
    const flow = await redFlow(RED);
    await play(flow, () => 'right');
    const kept = await keep.load();
    expect(kept.tries).toEqual({});
    expect(kept.tableTries).toBeUndefined();
    expect(kept.placement).toBeNull();
    expect((await store.get('times-tables'))?.level).not.toBe('solid');
  });

  it('writes each answer\'s fact record as recalled, and a right after a hint writes nothing', async () => {
    const flow = await redFlow({ '3': 'missed' });
    await play(flow, (_row, nth) => (nth === 1 ? 'right' : 'hinted'));
    const record = (await facts.load()).facts['3x4'];
    expect(record).toBeDefined();
    expect(record.last).toEqual([true]);
  });

  it('says what the round is and what is green and what is left, from the marks', async () => {
    const flow = await redFlow(RED);
    expect(await flow.round!()).toMatchObject({ red: 4, rows: 3, size: 6, asked: 0, left: 3 });
    await play(flow, (row, nth) => (row === 9 ? 'wrong' : row === 7 && nth === 2 ? 'wrong' : 'right'));
    expect(await flow.round!()).toMatchObject({ red: 4, rows: 3, size: 6, asked: 6, green: 1, left: 2 });
  });
});
