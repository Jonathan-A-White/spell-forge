// tests/unit/family-practice.test.tsx: Drill, Fill and Time me take a family (mw-9m54psq.26; docs/kestrel-home.md, section 2 and section 5). A made-up family that does not commute is
// asked as it writes its rows and graded by its answers: Drill's rows and banner, Fill's tray, Time me's fast time (the think time and a tap for each digit of the answer and for
// Check); a miss is one uncounted try under the family's own part of the keep and none under the times tables'; and never the answer, for the made-up family and for times.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { DURATION } from '../../src/look/motion';
import { FAST_RULES, TIMES, type MathsFamily } from '../../src/learn/maths';
import { TableDrill } from '../../src/worlds/maths/times-table-drill';
import { TableFill } from '../../src/worlds/maths/times-table-fill';
import { TableTimed } from '../../src/worlds/maths/times-table-timed';
import { memoryFactStore, type FactStore } from '../../src/worlds/maths/fact-store';
import { memoryKeep, type MathsKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { lookupLabel, openTablesOf, practiceFor, practiceLabel } from '../../src/worlds/maths/practice-table';
import { makeSolidLabel, notOpenLine, openedLabel, promiseLine, solidLine, stepsLabel } from '../../src/worlds/maths/solid-round';
import { drillItem, otherFactor, rowOf } from '../../src/worlds/maths/times-tables-list';

/**
 * A made-up family that does not commute: table t, row r is written (t + 6r) − t = 6r, kept as '<t+6r>m<t>'. Its answers are 0, 6 and 12, so one has two digits.
 * Four tables of three rows; each fact is in one table.
 */
const TAKE: MathsFamily = {
  ...TIMES,
  id: 'take',
  sign: '−',
  code: 'm',
  tables: [0, 1, 2, 3],
  rows: [0, 1, 2],
  order: [1, 2, 3],
  commutes: false,
  fact: (table, row) => ({ left: table + 6 * row, right: table, answer: 6 * row }),
  hint: () => 'Count back.',
  bites: [[0, 2]],
  words: {
    name: 'Take-away tables',
    table: (table) => `The take ${table} table`,
    short: (table) => `−${table}`,
    said: (table, row) => `${table + 6 * row} take away ${table} is ${6 * row}`,
  },
  picture: undefined,
  nodeId: 'subtract-within-20',
  view: 'take-tables',
};

const kept = (extra: Partial<MathsKept> = {}): MathsKept => ({ placement: null, tries: {}, tables: [4], ...extra });

const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(element));
};

/** Taps a row of Drill and answers it with the number tiles. */
const answer = async (label: string, digits: string): Promise<void> => {
  await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
  const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
  for (const digit of digits) fireEvent.click(within(pad).getByText(digit, { selector: 'button' }));
  await click(within(pad).getByText('Check', { selector: 'button' }));
};

beforeEach(() => {
  cleanup();
});

describe('the words of a family: the labels, the rows and the question', () => {
  it('words the buttons from the family, and the times tables’ as they always were', () => {
    expect(practiceLabel(4)).toBe('Practice the x4 table');
    expect(lookupLabel(4)).toBe('Find it in the x4 table');
    expect(makeSolidLabel(4)).toBe('Make ×4 solid');
    expect(practiceLabel(2, TAKE)).toBe('Practice the m2 table');
    expect(lookupLabel(2, TAKE)).toBe('Find it in the m2 table');
    expect(makeSolidLabel(2, TAKE)).toBe('Make −2 solid');
    expect(promiseLine({ table: 2, right: 4, of: 5 }, TAKE)).toBe('5 questions. 4 right makes −2 solid.');
    expect(stepsLabel({ table: 2, right: 4, of: 5 }, 1, TAKE)).toBe('1 of 4 steps to −2 solid');
    expect(solidLine(2, TAKE)).toBe('−2 is solid! You earned that.');
    expect(openedLabel(3, TAKE)).toBe('Go to the −3 table');
    expect(notOpenLine(3, TAKE)).toBe('−3 is not open yet.');
    expect(solidLine(4)).toBe('×4 is solid! You earned that.');
  });

  it('asks a row as the family writes it, with the family’s answer and hint', () => {
    expect(drillItem(2, 2, TAKE)).toMatchObject({ problem: '14 − 2 = ?', answer: '12', hint: 'Count back.' });
    expect(drillItem(2, 1, TAKE)).toMatchObject({ problem: '8 − 2 = ?', answer: '6' });
  });

  it('names the practice table and the row to ring as the family writes them', () => {
    expect(practiceFor('8 − 2 = ?', undefined, TAKE)).toEqual({ table: 2, ring: '8 − 2' });
    expect(practiceFor('8 − 2 = ?', 2, TAKE)).toEqual({ table: 2, ring: '8 − 2' });
    // no turning about: 2 − 8 is no fact of this family, and a times fact is none either
    expect(practiceFor('4 × 2 = ?', undefined, TAKE)).toBeNull();
    expect(practiceFor('What is 5 + 3?', undefined, TAKE)).toBeNull();
  });

  it('counts the open tables of a family by its own needs', () => {
    const levels = new Map([
      ['m1', 'frontier'],
      ['m2', 'solid'],
      ['m3', 'notYet'],
      ['x4', 'frontier'],
    ] as const);
    expect(openTablesOf(levels, TAKE)).toEqual([1, 2]);
    expect(openTablesOf(levels)).toEqual([4]);
  });

  it('names a missed fact’s row as the family writes it', () => {
    expect(otherFactor(2, '14m2', TAKE)).toBe(2);
    expect(rowOf(2, '14m2', TAKE)).toBe('14 − 2');
    expect(rowOf(4, '4x7')).toBe('4 × 7');
  });
});

describe('Drill takes a family', () => {
  const draw = (keep: MathsKeep, facts?: FactStore) => render(createElement(TableDrill, { table: 2, keep, family: TAKE, ...(facts ? { facts } : {}) }));

  it('lists its rows as the family writes them, and grades by the family’s answer', async () => {
    draw(memoryKeep(kept()));
    const rows = within(screen.getByRole('list', { name: 'Drill the take 2 table' })).getAllByRole('listitem');
    expect(rows.map((li) => li.getAttribute('data-testid'))).toEqual(['row-2 − 2', 'row-8 − 2', 'row-14 − 2']);
    await click(within(screen.getByTestId('row-14 − 2')).getByRole('button'));
    expect(screen.getByText('14 − 2 = ?')).toBeInTheDocument();
    cleanup();
    draw(memoryKeep(kept()));
    // 14 × 2 would be 28 and 14 + 2 is 16: only the family’s answer is right
    await answer('14 − 2', '28');
    expect(screen.getByTestId('row-14 − 2')).toHaveAttribute('data-state', 'missed');
    cleanup();
    draw(memoryKeep(kept()));
    await answer('14 − 2', '12');
    expect(screen.getByTestId('row-14 − 2')).toHaveAttribute('data-state', 'right');
    expect(screen.getByTestId('row-14 − 2')).toHaveTextContent('= 12');
    expect(screen.getByTestId('drill-note')).toHaveTextContent('Right! 14 − 2 = 12. Well done.');
  });

  it('writes one uncounted try under the family’s part of the keep, and none under the times tables’', async () => {
    const keep = memoryKeep(kept({ tableTries: { '2': [true, true] }, families: { take: { tables: [2] } } }));
    draw(keep);
    await answer('2 − 2', '5');
    await answer('8 − 2', '7');
    const after = await keep.load();
    expect(after.families?.take?.tableTries).toEqual({ '2': [false] });
    expect(after.families?.take?.tables).toEqual([2]);
    expect(after.tableTries).toEqual({ '2': [true, true] });
  });

  it('writes nothing for a run of rights', async () => {
    const before = kept({ families: { take: { tables: [2] } } });
    const keep = memoryKeep(before);
    draw(keep);
    await answer('2 − 2', '0');
    await answer('8 − 2', '6');
    expect(await keep.load()).toEqual(before);
  });

  it('writes each fact’s record in the family’s own facts, under its own key', async () => {
    const facts = memoryFactStore();
    draw(memoryKeep(kept()), facts);
    await answer('8 − 2', '6');
    await answer('14 − 2', '3');
    await act(async () => undefined);
    const all = (await facts.load()).facts;
    expect(Object.keys(all).sort()).toEqual(['14m2', '8m2']);
    expect(all['8m2']?.last).toEqual([true]);
    expect(all['14m2']?.last).toEqual([false]);
  });

  it('the banner after a miss names the row and holds no answer', async () => {
    draw(memoryKeep(kept()));
    await answer('8 − 2', '5');
    const note = screen.getByTestId('drill-note');
    expect(note).toHaveTextContent('Not quite: 8 − 2 is missed.');
    expect(note).toHaveTextContent('Count back.');
    expect(note.textContent).not.toMatch(/\b6\b/);
    // a made-up family has no picture: no "Visualize it"
    expect(screen.queryByRole('button', { name: /visualize/i })).toBeNull();
    cleanup();
    // Not sure is a miss too, and the row of the bigger answer says nothing of it
    draw(memoryKeep(kept()));
    await click(within(screen.getByTestId('row-14 − 2')).getByRole('button'));
    await click(screen.getByRole('button', { name: 'Not sure' }));
    expect(screen.getByTestId('drill-note').textContent).not.toMatch(/\b12\b/);
  });

  it('the banner after a miss in the times tables names the row and holds no answer', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await answer('4 × 3', '11');
    const note = screen.getByTestId('drill-note');
    expect(note).toHaveTextContent('Not quite: 4 × 3 is missed.');
    expect(note.textContent).not.toMatch(/\b12\b/);
    expect(drillItem(4, 3).hint).not.toMatch(/\b12\b/);
  });

  it('Drill the ones I missed asks the family’s rows again', async () => {
    const keep = memoryKeep(kept());
    draw(keep);
    await answer('2 − 2', '1');
    await answer('8 − 2', '6');
    await answer('14 − 2', '12');
    expect(screen.getByTestId('score')).toHaveTextContent('2 right, 1 missed');
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (1)' }));
    await answer('2 − 2', '0');
    expect(screen.getByTestId('score')).toHaveTextContent('1 right, 0 missed');
  });
});

describe('Fill takes a family', () => {
  const draw = (keep: MathsKeep) => render(createElement(TableFill, { table: 2, keep, family: TAKE, random: () => 0.3 }));
  const tiles = (): string[] => within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button').map((b) => b.textContent ?? '');

  it('lays out the family’s answers as its tiles and its rows as it writes them', () => {
    draw(memoryKeep(kept()));
    expect(tiles().sort()).toEqual(['0', '12', '6']);
    const rows = within(screen.getByRole('list', { name: 'Fill the take 2 table' })).getAllByRole('listitem');
    expect(rows.map((li) => li.getAttribute('data-testid'))).toEqual(['row-2 − 2', 'row-8 − 2', 'row-14 − 2']);
  });

  it('a right tile stays in its row; a wrong one goes back, the row is missed and one uncounted try goes under the family’s part', async () => {
    const keep = memoryKeep(kept({ tableTries: { '2': [true] }, families: { take: { tables: [2] } } }));
    draw(keep);
    const tile = (form: string) => within(screen.getByRole('list', { name: 'Tiles' })).getByText(form, { selector: 'button' });
    await click(tile('12'));
    await click(within(screen.getByTestId('row-14 − 2')).getByRole('button'));
    expect(screen.getByTestId('row-14 − 2')).toHaveAttribute('data-state', 'filled');
    expect(screen.getByTestId('row-14 − 2')).toHaveTextContent('= 12');
    await click(tile('6'));
    await click(within(screen.getByTestId('row-2 − 2')).getByRole('button'));
    expect(screen.getByTestId('row-2 − 2')).toHaveAttribute('data-state', 'missed');
    expect(screen.getByTestId('fill-note')).toHaveTextContent('2 − 2 is missed');
    const after = await keep.load();
    expect(after.families?.take?.tableTries).toEqual({ '2': [false] });
    expect(after.tableTries).toEqual({ '2': [true] });
  });
});

describe('Time me takes a family', () => {
  let now = 0;
  const clock = (): number => now;
  const settle = async (ms = 0): Promise<void> => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };
  const pad = (): HTMLElement => screen.getByTestId('answer-zone').closest('form') as HTMLElement;

  /** The question on the screen, as '14 − 2 = ?': what it asks and the family's answer. */
  const question = (): { left: number; right: number; answer: number } => {
    const text = screen.getByText(/^\d+ − \d+ = \?$/).textContent as string;
    const [left = 0, right = 0] = text.replace(' = ?', '').split(' − ').map(Number);
    return { left, right, answer: left - right };
  };

  const give = async (digits: string, after: number): Promise<void> => {
    now += after;
    for (const digit of digits) fireEvent.click(within(pad()).getByText(digit, { selector: 'button' }));
    await click(within(pad()).getByText('Check', { selector: 'button' }));
  };

  /** A whole round of three questions, every answer right, each taking `after` ms. */
  const rightRound = async (after: number): Promise<void> => {
    for (let i = 0; i < 3; i += 1) {
      await give(String(question().answer), after);
      now += 700;
      await settle(DURATION.quick + 50);
    }
    await settle(DURATION.quick + 50);
  };

  beforeEach(() => {
    now = 1000;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const draw = async (keep: MathsKeep, facts: FactStore) => {
    render(createElement(TableTimed, { table: 2, keep, facts, family: TAKE, clock, seed: 7 }));
    await settle();
    await click(screen.getByRole('button', { name: 'Go' }));
    await settle();
  };

  it('asks the family’s facts of the table, once each, as it writes them', async () => {
    await draw(memoryKeep(kept()), memoryFactStore());
    const seen: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      seen.push(screen.getByText(/^\d+ − \d+ = \?$/).textContent as string);
      await give(String(question().answer), 100);
      now += 700;
      await settle(DURATION.quick + 50);
    }
    expect(seen.sort()).toEqual(['14 − 2 = ?', '2 − 2 = ?', '8 − 2 = ?']);
  });

  it('the fast time is the think time and a tap for each digit of the family’s answer and for Check', async () => {
    const facts = memoryFactStore();
    await draw(memoryKeep(kept()), facts);
    // each answer in the time a two-digit answer is fast in (think + 3 taps): fast for 12, not for 0 or 6, which have one digit and so a tap less
    const twoDigits = FAST_RULES.think + 3 * FAST_RULES.tap;
    expect(twoDigits).toBe(FAST_RULES.think + String(12).length * FAST_RULES.tap + FAST_RULES.tap);
    await rightRound(twoDigits);
    const records = async () => (await facts.load()).facts;
    expect(Object.keys(await records()).sort()).toEqual(['14m2', '2m2', '8m2']);
    await click(screen.getByRole('button', { name: 'Go again' }));
    await settle();
    await rightRound(twoDigits);
    const all = await records();
    expect(all['14m2']?.fast).toBe(true);
    expect(all['8m2']?.fast).toBeUndefined();
    expect(all['2m2']?.fast).toBeUndefined();
  });

  it('writes the row marks under the family’s part, no try anywhere, and the round’s result under the family’s facts', async () => {
    const keep = memoryKeep(kept({ tableTries: { '2': [true] } }));
    const facts = memoryFactStore();
    await draw(keep, facts);
    await rightRound(1000);
    const after = await keep.load();
    expect(after.families?.take?.tablePath?.['2']?.rows).toEqual({ '0': 'known', '1': 'known', '2': 'known' });
    expect(after.families?.take?.tableTries).toBeUndefined();
    expect(after.tablePath).toBeUndefined();
    expect(after.tableTries).toEqual({ '2': [true] });
    expect((await facts.load()).times['2']?.best.right).toBe(3);
  });

  it('after a miss it names no answer: the nudge is the family’s, and the clock put away says only how many to look at', async () => {
    await draw(memoryKeep(kept()), memoryFactStore());
    for (let i = 0; i < 3; i += 1) {
      const { answer: right } = question();
      await give(String(right + 1), 1000);
      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('Not yet. A nudge: Count back.');
      expect(status.textContent).not.toContain(String(right));
      await click(screen.getByRole('button', { name: 'Next' }));
      await settle();
    }
    const headline = screen.getByTestId('timed-headline');
    expect(headline).toHaveTextContent("Let's put the clock away for now. 3 to look at.");
    expect(document.body.textContent).not.toMatch(/\b12\b/);
  });
});
