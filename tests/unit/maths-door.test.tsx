// Kestrel home, story maths-door (mw-9m54psq.16): the screen behind the Math door (docs/kestrel-home.md section 2, "The Math door", and section 6): Start Math,
// then under "Tables" one row for each family of the registry, then Games. The component names no family: the rows come from the `families` prop, and a row
// carries the two lines familyDoorLine gives for the child's keep and facts. It tells the tutor where he is.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { levelsOf } from '../../src/learn/table-family';
import { MATHS_FAMILIES, TIMES, mathsGraph, type MathsFamily, type MathsNode } from '../../src/learn/maths';
import { familyDoorLine, mathsDoorLine } from '../../src/features/home/door-lines';
import { currentScreen } from '../../src/shell/report-screen';
import { openView, viewRoute, viewWorld } from '../../src/shell/worlds';
import { storageFactStore, storageKeep, triesSolid } from '../../src/worlds/maths';
import { storageMeetStore } from '../../src/worlds/maths/meet-store';
import { MathsDoor, type MathsDoorProps } from '../../src/worlds/maths/MathsDoor';

const PROFILE = 'kid';

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** A family that does not exist yet, made up here: the door must draw it from the prop alone. */
const MADE_UP: MathsFamily = {
  ...TIMES,
  id: 'divide',
  sign: '÷',
  code: 'd',
  words: { ...TIMES.words, name: 'Division tables', short: (table) => `÷${table}` },
  nodeId: 'divide-tables',
  view: 'maths-home',
};

function props(over: Partial<MathsDoorProps> = {}): MathsDoorProps {
  return { profileId: PROFILE, families: MATHS_FAMILIES, coins: 7, freePlay: false, onOpen: vi.fn(), onBack: vi.fn(), ...over };
}

async function draw(over: Partial<MathsDoorProps> = {}) {
  const p = props(over);
  render(<MathsDoor {...p} />);
  await screen.findByRole('button', { name: /^Start Math/ });
  return p;
}

/** The child's keep as it is when ×6 is open and the facts are as they are: read by the same functions the door's lines are made from. */
async function keepTable6() {
  await storageKeep(PROFILE).save({ placement: null, tries: {}, tables: [6] });
}

const linesOf = (text: string): string => text.replace(/\s+/g, ' ');

describe('the view', () => {
  it('is maths-door in the maths world at /maths/maths-door, opened by its id', () => {
    expect(viewRoute('maths-door')).toBe('/maths/maths-door');
    expect(viewWorld('maths-door')).toBe('maths');
    const open = vi.fn();
    expect(openView('maths-door', open)).toBe(true);
    expect(open).toHaveBeenCalledWith('maths-door');
  });
});

describe('MathsDoor, Start Math', () => {
  it("is large, under the heading 'Math', and opens maths-home", async () => {
    const p = await draw();
    expect(screen.getByRole('heading', { name: 'Math' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Start Math/ }));
    expect(p.onOpen).toHaveBeenCalledTimes(1);
    expect(p.onOpen).toHaveBeenCalledWith('maths-home');
  });

  it("carries the Math door's next line, for a child who has not begun", async () => {
    await draw();
    const want = mathsDoorLine({ kept: { placement: null, tries: {} }, facts: {}, solidSkills: 0 });
    expect(screen.getByRole('button', { name: /^Start Math/ })).toHaveTextContent(want.next);
  });

  it('carries the lines of a child with ×6 open', async () => {
    await keepTable6();
    await draw();
    const want = mathsDoorLine({ kept: { placement: null, tries: {}, tables: [6] }, facts: {}, solidSkills: 0 });
    const first = screen.getByRole('button', { name: /^Start Math/ });
    expect(first).toHaveTextContent(want.next);
    expect(want.next).toContain('×6');
  });
});

describe('MathsDoor, Tables', () => {
  it("has the heading 'Tables' over a row for the Times tables, which opens times-tables", async () => {
    const p = await draw();
    expect(screen.getByRole('heading', { name: 'Tables' })).toBeInTheDocument();
    const row = screen.getByRole('button', { name: /^Times tables/ });
    fireEvent.click(row);
    expect(p.onOpen).toHaveBeenCalledWith('times-tables');
  });

  it("carries the lines familyDoorLine gives for the child's keep and facts", async () => {
    await keepTable6();
    const facts = { facts: {}, times: {} };
    await storageFactStore(PROFILE).save(facts);
    await draw();
    const kept = await storageKeep(PROFILE).load();
    const rule = (mathsGraph.byId.get(TIMES.nodeId) as MathsNode).solid;
    const want = familyDoorLine(TIMES, {
      open: kept.tables ?? [],
      solid: (table) => levelsOf(TIMES, kept, (tries) => triesSolid(tries, rule)).get(`${TIMES.code}${table}`) === 'solid',
      paths: kept.tablePath ?? {},
      facts: facts.facts,
      timing: true,
    });
    expect(want.next).toContain('×6');
    const row = linesOf(screen.getByRole('button', { name: /^Times tables/ }).textContent ?? '');
    if (want.done) expect(row).toContain(want.done);
    expect(row).toContain(want.next);
  });

  it('says what finds out where to start when no table is open', async () => {
    await draw();
    const want = familyDoorLine(TIMES, { open: [], solid: () => false, paths: {}, facts: {}, timing: true });
    expect(screen.getByRole('button', { name: /^Times tables/ })).toHaveTextContent(want.next);
  });

  it('lists the families in the order of the prop, each opening its own view, and needs no change for a new one', async () => {
    const p = await draw({ families: [TIMES, MADE_UP] });
    const rows = screen.getAllByRole('button').map((b) => b.textContent ?? '');
    const times = rows.findIndex((t) => t.includes('Times tables'));
    const divide = rows.findIndex((t) => t.includes('Division tables'));
    expect(times).toBeGreaterThan(-1);
    expect(divide).toBeGreaterThan(times);
    const want = familyDoorLine(MADE_UP, { open: [], solid: () => false, paths: {}, facts: {}, timing: true });
    expect(screen.getByRole('button', { name: /^Division tables/ })).toHaveTextContent(want.next);
    fireEvent.click(screen.getByRole('button', { name: /^Division tables/ }));
    expect(p.onOpen).toHaveBeenLastCalledWith(MADE_UP.view);
  });

  it('draws no row when the prop has no family', async () => {
    await draw({ families: [] });
    expect(screen.queryByRole('button', { name: /tables/ })).toBeNull();
  });

  it('names no family itself', () => {
    const source = readFileSync('src/worlds/maths/MathsDoor.tsx', 'utf8');
    expect(source).not.toMatch(/times|Times/);
  });
});

// mw-r3lxnc9.18, AC2: facts in for today at an earlier day's sitting are owed a check, and the family's row says so
describe('MathsDoor, a check that is waiting', () => {
  const HOUR = 3_600_000;
  /** 07:00 on the morning after, and 19:00 the evening before it. */
  const MORNING = Date.UTC(2026, 11, 24, 7);
  const EVENING = MORNING - 12 * HOUR;
  const WAITING = 'Are your ×3 facts still there?';

  /** ×1 to ×3 open, and two facts of ×3 in for today at the evening's sitting. */
  async function taught(next?: 'held' | 'lost', facts: readonly string[] = ['3x4', '3x6']) {
    await storageKeep(PROFILE).save({ placement: null, tries: {}, tables: [1, 2, 3] });
    const meeting = { at: EVENING, way: 'coins' as const, asks: 3, misses: 0, in: true, ...(next ? { next } : {}) };
    await storageMeetStore(PROFILE, TIMES).save({
      atOnce: 2,
      sittings: [EVENING],
      facts: Object.fromEntries(facts.map((fact) => [fact, { meetings: [meeting], before: 0 }])),
    });
  }

  async function timesRow(now: number): Promise<string> {
    vi.useFakeTimers({ toFake: ['Date'], now });
    await draw();
    return linesOf(screen.getByRole('button', { name: /^Times tables/ }).textContent ?? '');
  }

  it('says it the next day', async () => {
    await taught();
    expect(await timesRow(MORNING)).toContain(WAITING);
  });

  it('does not say it the same evening', async () => {
    await taught();
    expect(await timesRow(EVENING + HOUR)).not.toContain('still there');
  });

  it.each(['held', 'lost'] as const)('does not say it once the check is done (%s)', async (next) => {
    await taught(next);
    expect(await timesRow(MORNING)).not.toContain('still there');
  });

  it('does not say it when another screen has asked the facts since', async () => {
    await taught();
    const review = { step: 1, due: MORNING + 24 * HOUR, lastWhen: MORNING - HOUR / 2, lapses: 0, rights: 1 };
    await storageFactStore(PROFILE).save({ facts: { '3x4': { last: [true], review }, '3x6': { last: [true], review } }, times: {} });
    expect(await timesRow(MORNING)).not.toContain('still there');
  });

  it("leaves Start Math's own lines as they are", async () => {
    await taught();
    await timesRow(MORNING);
    expect(screen.getByRole('button', { name: /^Start Math/ })).not.toHaveTextContent('still there');
  });

  it('names the table of the sitting by its marks, for one fact that two open tables hold', async () => {
    await taught(undefined, ['3x4']);
    await storageKeep(PROFILE).save({ placement: null, tries: {}, tables: [3, 4], tablePath: { '3': { rows: { '4': 'nearly' } } } });
    expect(await timesRow(MORNING)).toContain(WAITING);
  });
});

describe('MathsDoor, Games and Back', () => {
  it('shows his coins and opens practice-games', async () => {
    const p = await draw();
    const games = screen.getByRole('button', { name: /^Games/ });
    expect(games).toHaveTextContent('7 coins');
    fireEvent.click(games);
    expect(p.onOpen).toHaveBeenCalledWith('practice-games');
  });

  it("says 'Free play!' when every word is known, and one coin for one", async () => {
    await draw({ freePlay: true });
    expect(screen.getByRole('button', { name: /^Games/ })).toHaveTextContent('Free play!');
    cleanup();
    await draw({ coins: 1 });
    expect(screen.getByRole('button', { name: /^Games/ })).toHaveTextContent('1 coin');
    expect(screen.getByRole('button', { name: /^Games/ })).not.toHaveTextContent('coins');
  });

  it('calls onBack', async () => {
    const p = await draw();
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(p.onBack).toHaveBeenCalledTimes(1);
  });

  it('comes in the order Start Math, Tables, Games', async () => {
    await draw();
    const names = screen.getAllByRole('button').map((b) => b.textContent ?? '');
    const at = (start: string) => names.findIndex((t) => t.includes(start));
    expect(at('Start Math')).toBeLessThan(at('Times tables'));
    expect(at('Times tables')).toBeLessThan(at('Games'));
  });
});

describe('MathsDoor, telling the tutor where he is', () => {
  it("reports its name, 'Math', and 'Choosing what to do', and goes when it does", async () => {
    const { unmount } = render(<MathsDoor {...props()} />);
    await screen.findByRole('button', { name: /^Start Math/ });
    expect(currentScreen()).toEqual({ name: 'Math', facts: ['Choosing what to do'] });
    unmount();
    expect(currentScreen()).toBeUndefined();
  });
});
