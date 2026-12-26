// tests/unit/family-flow.test.ts: Math's focus, sets of 10 and aimed rounds take a family, and a family's screen is a route of the registry (mw-9m54psq.27;
// docs/kestrel-home.md, section 2: What a table family is, How today's times code maps onto it, What is kept). A made-up family that does not commute, bound
// to a node of the graph, is registered beside the times tables: in focus, a set of 10 asks only its facts; a round aimed at one of its tables goes solid by its
// node's rule and opens the next in its order; what it writes is under families.<id> and its own facts key, and the times tables' places are as they were.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryFreshStore } from 'learn-kit/fresh';
import { memoryStore } from 'learn-kit/graph';
import { MATHS_FAMILIES, TIMES, mathsGraph, type MathsFamily, type MathsNode } from '../../src/learn/maths';
import { readFact } from '../../src/learn/table-family';
import { createMathsFlow, focusedFamily, familiesOpen, memoryKeep, setFocus, setOpenTables, storageKeep, type MathsKept } from '../../src/worlds/maths/maths-flow';
import { familyFactStore } from '../../src/worlds/maths/family-store';
import { FocusSwitch } from '../../src/worlds/maths/focus-switch';
import { MathsWorld as MathsScreen } from '../../src/shell/screens/maths';
import { AppProvider } from '../../src/shell/app-context';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import type { ViewId } from '../../src/shell/worlds';

/**
 * A made-up family that does not commute: table t, row r is written (t + r) − t = r, kept as '<t+r>m<t>'. Six tables of ten rows, opening 1 to 5 in order
 * (0 a grown-up's), each fact in one table. Its node is the graph's 'subtract-within-20' (4 right of the last 5).
 */
const TAKE: MathsFamily = {
  ...TIMES,
  id: 'take',
  sign: '−',
  code: 'm',
  tables: [0, 1, 2, 3, 4, 5],
  rows: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  order: [1, 2, 3, 4, 5],
  commutes: false,
  fact: (table, row) => ({ left: table + row, right: table, answer: row }),
  hint: () => 'Count back.',
  bites: [[0, 4], [5, 9]],
  words: {
    name: 'Take-away tables',
    table: (table) => `The take ${table} table`,
    short: (table) => `−${table}`,
    said: (table, row) => `${table + row} take away ${table} is ${row}`,
  },
  picture: undefined,
  nodeId: 'subtract-within-20',
  view: 'take-tables',
};

const REGISTRY: readonly MathsFamily[] = [TIMES, TAKE];
const NOW = Date.UTC(2026, 11, 18, 9);
const SOLID = [true, true, true, true, true];

/** The times tables' places, as a child who has used them keeps them. */
const TIMES_PART: Pick<MathsKept, 'tables' | 'tableTries' | 'tablePath'> = {
  tables: [1, 2],
  tableTries: { '1': SOLID, '2': [true, false] },
  tablePath: { '1': { rows: { '3': 'known', '4': 'nearly' }, held: [[0, 3]] } },
};
const TIMES_FACTS = { facts: { '1x3': { last: [true], review: { step: 1, due: NOW + 1000, lastWhen: NOW - 1000, lapses: 0, rights: 1 }, ms: [], fast: 0 } }, times: {} };

const timesPlaces = (kept: MathsKept) => ({ tables: kept.tables, tableTries: kept.tableTries, tablePath: kept.tablePath });

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('sf-maths-facts:p1', JSON.stringify(TIMES_FACTS));
});
afterEach(cleanup);

/** A flow over the made-up family's part of a keep, its facts at its own key, the registry above. */
function flowOf(kept: MathsKept, aim: Parameters<typeof createMathsFlow>[0]['aim']) {
  const keep = memoryKeep(kept);
  const flow = createMathsFlow({
    store: memoryStore(),
    keep,
    facts: familyFactStore(TIMES, 'p1'),
    familyFacts: (family) => familyFactStore(family, 'p1'),
    families: REGISTRY,
    fresh: new MemoryFreshStore(),
    now: () => NOW,
    seed: 11,
    aim,
  });
  return { keep, flow };
}

describe('the focus is a family’s node', () => {
  it('a keep with focus "times-tables" reads as the times family in focus, as today', () => {
    expect(focusedFamily({ placement: null, tries: {}, focus: 'times-tables', tables: [1] })).toBe(TIMES);
    expect(focusedFamily({ placement: null, tries: {}, focus: 'times-tables', tables: [1] }, MATHS_FAMILIES)).toBe(TIMES);
    // no table open: no focus, as today
    expect(focusedFamily({ placement: null, tries: {}, focus: 'times-tables' })).toBeNull();
    expect(focusedFamily({ placement: null, tries: {}, tables: [1] })).toBeNull();
  });

  it('the made-up family’s node in focus reads as the made-up family, its tables open under its own part', () => {
    const kept: MathsKept = { placement: null, tries: {}, focus: TAKE.nodeId, families: { take: { tables: [1] } } };
    expect(focusedFamily(kept, REGISTRY)).toBe(TAKE);
    expect(focusedFamily(kept)).toBeNull();
    expect(familiesOpen(kept, REGISTRY)).toEqual([TAKE]);
    expect(familiesOpen({ ...kept, ...TIMES_PART }, REGISTRY)).toEqual([TIMES, TAKE]);
  });

  it('setFocus keeps a family’s node and the day it was turned on', async () => {
    const keep = memoryKeep({ placement: null, tries: {} });
    await setFocus(keep, TAKE.nodeId, () => NOW);
    expect(await keep.load()).toMatchObject({ focus: 'subtract-within-20', focusSince: NOW });
    await setFocus(keep, null);
    expect((await keep.load()).focus).toBeUndefined();
  });

  it('setOpenTables opens a family’s tables under its own part, the times tables’ as they were', async () => {
    const keep = memoryKeep({ placement: null, tries: {}, ...TIMES_PART });
    await setOpenTables(keep, [3, 1, 9], TAKE);
    const kept = await keep.load();
    expect(kept.families?.take?.tables).toEqual([1, 3]);
    expect(timesPlaces(kept)).toEqual(TIMES_PART);
  });
});

describe('a set of 10 takes the family in focus', () => {
  it('asks only the made-up family’s facts, writes their records at its own key, and leaves the times tables’ places as they were', async () => {
    const kept: MathsKept = { placement: null, tries: {}, ...TIMES_PART, focus: TAKE.nodeId, families: { take: { tables: [1, 2], tableTries: { '1': SOLID } } } };
    const family = focusedFamily(kept, REGISTRY);
    expect(family).toBe(TAKE);
    const { keep, flow } = flowOf(kept, { set: 'solid+frontier', family: family as MathsFamily });
    const round = await flow.round?.();
    expect(round).toMatchObject({ pool: 'solid+frontier', size: 10 });
    const asked: string[] = [];
    for (let i = 0; i < 10; i += 1) {
      const question = await flow.question();
      expect(question).not.toBeNull();
      if (!question) break;
      asked.push(question.item.problem);
      expect(question.nodeId).toBe(TAKE.nodeId);
      expect(readFact(TAKE, question.item.problem)).not.toBeNull();
      expect(readFact(TIMES, question.item.problem)).toBeNull();
      expect([1, 2]).toContain(question.item.table);
      await flow.answer(question.item.answer);
    }
    expect(await flow.question()).toBeNull();
    expect(new Set(asked).size).toBe(10);

    const after = await keep.load();
    expect(timesPlaces(after)).toEqual(TIMES_PART);
    expect(after.focus).toBe(TAKE.nodeId);
    const take = after.families?.take;
    expect(Object.keys(take?.tablePath ?? {}).length).toBeGreaterThan(0);
    expect(Object.values(take?.tablePath ?? {}).flatMap((path) => Object.values(path.rows ?? {}))).toContain('known');
    const records = JSON.parse(localStorage.getItem('sf-maths-facts.take:p1') ?? '{}') as { facts: Record<string, unknown> };
    expect(Object.keys(records.facts)).toHaveLength(10);
    for (const key of Object.keys(records.facts)) expect(key).toMatch(/^\d+m\d+$/);
    expect(JSON.parse(localStorage.getItem('sf-maths-facts:p1') ?? '{}')).toEqual(TIMES_FACTS);
  });
});

describe('a round aimed at one of the family’s tables', () => {
  it('goes solid by its node’s rule, opens the next in its order, and keeps all of it under families.take', async () => {
    const rule = (mathsGraph.byId.get(TAKE.nodeId) as MathsNode).solid;
    const kept: MathsKept = { placement: null, tries: {}, ...TIMES_PART, families: { take: { tables: [1] } } };
    const { keep, flow } = flowOf(kept, { table: 1, family: TAKE });
    expect(await flow.round?.()).toEqual({ table: 1, right: rule.right, of: rule.of, toGo: rule.right, asked: 0 });
    let last;
    for (let i = 0; i < rule.right; i += 1) {
      const question = await flow.question();
      expect(question?.nodeId).toBe(TAKE.nodeId);
      expect(readFact(TAKE, question?.item.problem ?? '')?.[1]).toBe(1);
      last = await flow.answer(question?.item.answer ?? '');
    }
    expect(last).toMatchObject({ table: 1, tableSolid: true, toGo: 0, opened: 2 });
    expect(await flow.question()).toBeNull();

    const after = await keep.load();
    expect(after.families?.take?.tables).toEqual([1, 2]);
    expect(after.families?.take?.tableTries?.['1']).toEqual([true, true, true, true]);
    expect(Object.keys(after.families?.take?.tablePath?.['1']?.rows ?? {})).toHaveLength(rule.right);
    expect(timesPlaces(after)).toEqual(TIMES_PART);
    const records = JSON.parse(localStorage.getItem('sf-maths-facts.take:p1') ?? '{}') as { facts: Record<string, unknown> };
    expect(Object.keys(records.facts)).toHaveLength(rule.right);
    expect(JSON.parse(localStorage.getItem('sf-maths-facts:p1') ?? '{}')).toEqual(TIMES_FACTS);
  });

  it('a table of the family that is not open is asked nothing', async () => {
    const { flow } = flowOf({ placement: null, tries: {}, ...TIMES_PART, families: { take: { tables: [1] } } }, { table: 3, family: TAKE });
    expect(await flow.question()).toBeNull();
  });

  it('a round on its red rows asks the family’s rows and marks them under its own part', async () => {
    const kept: MathsKept = {
      placement: null,
      tries: {},
      ...TIMES_PART,
      families: { take: { tables: [1], tablePath: { '1': { rows: { '4': 'missed', '6': 'nearly', '2': 'known' } } } } },
    };
    const { keep, flow } = flowOf(kept, { red: 1, family: TAKE });
    expect(await flow.round?.()).toMatchObject({ red: 1, rows: 2, size: 4 });
    for (let i = 0; i < 4; i += 1) {
      const question = await flow.question();
      expect(['5 − 1 = ?', '7 − 1 = ?']).toContain(question?.item.problem);
      await flow.answer(question?.item.answer ?? '');
    }
    const after = await keep.load();
    expect(after.families?.take?.tablePath?.['1']?.rows).toEqual({ '4': 'known', '6': 'known', '2': 'known' });
    expect(timesPlaces(after)).toEqual(TIMES_PART);
  });
});

describe('the focus selector lists All math and each family with a table open', () => {
  it('draws one button for each family it is given, its name its label', () => {
    const onChange = vi.fn();
    render(createElement(FocusSwitch, { focus: TAKE.nodeId, families: [TIMES, TAKE], onChange }));
    const group = screen.getByRole('group', { name: 'Math asks' });
    expect(within(group).getAllByRole('button').map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([
      ['All math', 'false'],
      ['Times tables', 'false'],
      ['Take-away tables', 'true'],
    ]);
    fireEvent.click(within(group).getByRole('button', { name: 'Times tables' }));
    expect(onChange).toHaveBeenCalledWith('times-tables');
  });

  // jsdom has no layout: what keeps three buttons inside a narrow page is that they may stand one under the other and no words are held to one line (mw-r3lxnc9.83)
  it('lets three buttons go under one another and wrap, each a tap target both ways', () => {
    render(createElement(FocusSwitch, { focus: null, families: [TIMES, TAKE], onChange: vi.fn() }));
    const group = screen.getByRole('group', { name: 'Math asks' });
    expect(group).toHaveClass('flex-wrap');
    const buttons = within(group).getAllByRole('button');
    expect(buttons).toHaveLength(3);
    for (const button of buttons) {
      expect(button).not.toHaveClass('whitespace-nowrap');
      expect(button.style.minWidth).toBe('var(--sf-tap-target-size)');
      expect(button.style.minHeight).toBe('var(--sf-tap-target-size)');
    }
  });
});

describe('a family’s screen is a route of the registry', () => {
  let profileId: string;
  beforeEach(async () => {
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
    await db.delete();
    await db.open();
    profileId = (await profileRepo.create({ name: 'Rowan', avatar: 'dragon-forge-1', themeId: 'dragon-forge', createdAt: new Date(), settings: { ...DEFAULT_SETTINGS }, status: 'active' })).id;
  });

  const draw = (view: string | undefined) =>
    act(async () => void render(createElement(AppProvider, null, createElement(MathsScreen, { view: view as ViewId | undefined, families: REGISTRY, forms: ['type'] }))));

  it('the made-up family’s view draws its own screen, with its own tables', async () => {
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, families: { take: { tables: [1] } } }));
    await draw('take-tables');
    expect(await screen.findByRole('heading', { level: 1, name: 'Take-away tables' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Take-away tables' })).toBeInTheDocument();
  });

  it('the times family’s view draws the times tables, as it always did', async () => {
    await draw('times-tables');
    expect(await screen.findByRole('heading', { level: 1, name: 'Times tables' })).toBeInTheDocument();
  });

  it('Math’s selector lists the families with a table open, and the made-up family in focus asks its set', async () => {
    localStorage.setItem(
      `sf-maths-keep:${profileId}`,
      JSON.stringify({ placement: null, tries: {}, focus: TAKE.nodeId, families: { take: { tables: [1], tableTries: { '1': SOLID } } } }),
    );
    await draw('maths-home');
    const group = await screen.findByRole('group', { name: 'Math asks' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['All math', 'Take-away tables']);
    expect(within(group).getByRole('button', { name: 'Take-away tables' })).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText('10 questions')).toBeInTheDocument();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Start' })));
    const problem = await screen.findByText(/^\d+ − [12] = \?$/);
    expect(readFact(TAKE, problem.textContent ?? '')).not.toBeNull();
  });
});

describe('the keep through storage', () => {
  it('the made-up family’s open tables are kept beside the times tables’, in the one keep value', async () => {
    const keep = storageKeep('p1');
    await keep.save({ placement: null, tries: {}, ...TIMES_PART });
    await setOpenTables(keep, [2], TAKE);
    const raw = JSON.parse(localStorage.getItem('sf-maths-keep:p1') ?? '{}') as MathsKept;
    expect(raw.families).toEqual({ take: { tables: [2] } });
    expect(timesPlaces(raw)).toEqual(TIMES_PART);
  });
});
