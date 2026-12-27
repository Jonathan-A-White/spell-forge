// mw-w87e3oc.2, AC3: Grown-ups > Math: Times tables shows a tick for each table, x0 to x12, to open or close one.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { db } from '../../src/data/db';
import { ParentScreen } from '../../src/worlds/grown-ups/parent-screen';
import { TimesTablesRow } from '../../src/worlds/grown-ups/times-tables-row';
import { memoryFactStore, memoryKeep, type FactsKept, type MathsKeep, type TimedRun } from '../../src/worlds/maths';

let keep: MathsKeep;

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
  keep = memoryKeep();
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

async function openRow(): Promise<void> {
  render(<TimesTablesRow profileId="p1" keep={keep} />);
  fireEvent.click(screen.getByRole('button', { name: /Times tables/ }));
  await screen.findByRole('checkbox', { name: '×0 table' });
}

const box = (n: number): HTMLInputElement => screen.getByRole('checkbox', { name: `×${n} table` }) as HTMLInputElement;

describe('the Times tables row', () => {
  it('is on the Grown-ups screen', async () => {
    render(<ParentScreen profileId="p1" onBack={() => undefined} />);
    expect(await screen.findByRole('button', { name: /Times tables/ })).toBeInTheDocument();
  });

  it('has a tick for each table from x0 to x12', async () => {
    await openRow();
    expect(screen.getAllByRole('checkbox')).toHaveLength(13);
    for (let n = 0; n <= 12; n += 1) expect(box(n)).toBeInTheDocument();
  });

  it('ticks the open tables the child has', async () => {
    await keep.save({ placement: null, tries: {}, tables: [1, 2] });
    await openRow();
    await waitFor(() => expect(box(1).checked).toBe(true));
    expect(box(2).checked).toBe(true);
    expect(box(3).checked).toBe(false);
  });

  it('says so when no table is chosen yet, and ticks none', async () => {
    await openRow();
    expect(await screen.findByText(/Math mixes the tables from ×2 to ×10/)).toBeInTheDocument();
    expect(box(1).checked).toBe(false);
  });

  it('ticking a table opens it and unticking closes it, kept for the child', async () => {
    await keep.save({ placement: null, tries: {}, tables: [1] });
    await openRow();
    await waitFor(() => expect(box(1).checked).toBe(true));
    fireEvent.click(box(2));
    await waitFor(async () => expect((await keep.load()).tables).toEqual([1, 2]));
    expect(box(2).checked).toBe(true);
    fireEvent.click(box(1));
    await waitFor(async () => expect((await keep.load()).tables).toEqual([2]));
    expect(box(1).checked).toBe(false);
  });

  it('closing the last open table goes back to the mix', async () => {
    await keep.save({ placement: null, tries: {}, tables: [3] });
    await openRow();
    await waitFor(() => expect(box(3).checked).toBe(true));
    fireEvent.click(box(3));
    await waitFor(async () => expect((await keep.load()).tables).toBeUndefined());
  });
});

// mw-g2cslw4.70, AC1: three controls under the ticks, each shown from the keep and written through Story 17's writers.
const DAY = Date.UTC(2026, 10, 3, 12);
const onlySwitch = (): HTMLElement => screen.getByRole('switch', { name: 'Only times tables in Math' });
const timeSwitch = (): HTMLElement => screen.getByRole('switch', { name: 'Time me' });
const pool = (label: string): HTMLInputElement => screen.getByRole('radio', { name: label }) as HTMLInputElement;
const tickedNow = (): number[] =>
  Array.from({ length: 13 }, (_, n) => n).filter((n) => box(n).checked);

describe('the three controls under the ticks', () => {
  it('draws none of the three while no table is ticked', async () => {
    await openRow();
    await screen.findByText(/Math mixes the tables from ×2 to ×10/);
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByText('Sets of 10 draw on')).toBeNull();
  });

  it('shows the keep: focus off, the default pool and Time me on, each with a hint', async () => {
    await keep.save({ placement: null, tries: {}, tables: [2] });
    await openRow();
    await waitFor(() => expect(onlySwitch()).toBeInTheDocument());
    expect(onlySwitch().getAttribute('aria-checked')).toBe('false');
    expect(timeSwitch().getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('Sets of 10 draw on')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(pool('Solid and frontier').checked).toBe(true);
    expect(pool('Solid only').checked).toBe(false);
    expect(screen.getByText('Tables you know, and the ones you are learning.')).toBeInTheDocument();
    expect(onlySwitch()).toHaveAccessibleDescription(/\S/);
    expect(timeSwitch()).toHaveAccessibleDescription(/\S/);
    expect(screen.queryByText(/Any asks tables your child has not met/)).toBeNull();
  });

  it('shows the keep when it holds other values', async () => {
    await keep.save({ placement: null, tries: {}, tables: [2], focus: 'times-tables', focusSince: DAY, sets: 'frontier', timing: false });
    await openRow();
    await waitFor(() => expect(onlySwitch().getAttribute('aria-checked')).toBe('true'));
    expect(timeSwitch().getAttribute('aria-checked')).toBe('false');
    expect(pool('Frontier only').checked).toBe(true);
    expect(screen.getByText('Just the tables you are learning.')).toBeInTheDocument();
  });

  it('Only times tables in Math writes the focus, and the ticks stay as they were', async () => {
    await keep.save({ placement: null, tries: {}, tables: [1, 4] });
    await openRow();
    await waitFor(() => expect(box(4).checked).toBe(true));
    const before = tickedNow();
    fireEvent.click(onlySwitch());
    await waitFor(async () => expect((await keep.load()).focus).toBe('times-tables'));
    expect(typeof (await keep.load()).focusSince).toBe('number');
    expect(onlySwitch().getAttribute('aria-checked')).toBe('true');
    expect(tickedNow()).toEqual(before);
    expect((await keep.load()).tables).toEqual([1, 4]);
    fireEvent.click(onlySwitch());
    await waitFor(async () => expect((await keep.load()).focus).toBeUndefined());
    expect((await keep.load()).focusSince).toBeUndefined();
    expect(tickedNow()).toEqual(before);
  });

  it('with the focus on, the row names the day it was turned on, and not with it off', async () => {
    await keep.save({ placement: null, tries: {}, tables: [2] });
    await openRow();
    await waitFor(() => expect(onlySwitch()).toBeInTheDocument());
    expect(screen.queryByText(/Turned on/)).toBeNull();
    cleanup();
    await keep.save({ placement: null, tries: {}, tables: [2], focus: 'times-tables', focusSince: DAY });
    await openRow();
    expect(await screen.findByText('Turned on November 3, 2026.')).toBeInTheDocument();
  });

  // mw-r3lxnc9.90: the day is the phone's own, not UTC's. The gate runs in UTC, so the case sets a zone west of it.
  it('turned on at 9 in the evening in New York, it names that day and not the next', async () => {
    vi.stubEnv('TZ', 'America/New_York');
    await keep.save({ placement: null, tries: {}, tables: [2], focus: 'times-tables', focusSince: new Date(2026, 10, 3, 21).getTime() });
    await openRow();
    expect(await screen.findByText('Turned on November 3, 2026.')).toBeInTheDocument();
  });

  it('a pool is kept when chosen, and the ticks stay as they were', async () => {
    await keep.save({ placement: null, tries: {}, tables: [3, 5] });
    await openRow();
    await waitFor(() => expect(box(5).checked).toBe(true));
    const before = tickedNow();
    fireEvent.click(pool('Solid only'));
    await waitFor(async () => expect((await keep.load()).sets).toBe('solid'));
    expect(pool('Solid only').checked).toBe(true);
    expect(screen.getByText('Tables you know.')).toBeInTheDocument();
    expect(tickedNow()).toEqual(before);
    expect((await keep.load()).tables).toEqual([3, 5]);
  });

  it('choosing Any shows the warning, and choosing another takes it away', async () => {
    await keep.save({ placement: null, tries: {}, tables: [3] });
    await openRow();
    await waitFor(() => expect(pool('Any')).toBeInTheDocument());
    fireEvent.click(pool('Any'));
    await waitFor(async () => expect((await keep.load()).sets).toBe('any'));
    expect(screen.getByText('Any asks tables your child has not met. For most children that is too much.')).toBeInTheDocument();
    expect(screen.getByText('Every table, even ones you have not met.')).toBeInTheDocument();
    fireEvent.click(pool('Solid only'));
    await waitFor(async () => expect((await keep.load()).sets).toBe('solid'));
    expect(screen.queryByText(/Any asks tables your child has not met/)).toBeNull();
  });

  it('Time me writes off and on, and the ticks stay as they were', async () => {
    await keep.save({ placement: null, tries: {}, tables: [6] });
    await openRow();
    await waitFor(() => expect(timeSwitch()).toBeInTheDocument());
    const before = tickedNow();
    fireEvent.click(timeSwitch());
    await waitFor(async () => expect((await keep.load()).timing).toBe(false));
    expect(timeSwitch().getAttribute('aria-checked')).toBe('false');
    expect(tickedNow()).toEqual(before);
    fireEvent.click(timeSwitch());
    await waitFor(async () => expect((await keep.load()).timing).toBeUndefined());
    expect(timeSwitch().getAttribute('aria-checked')).toBe('true');
    expect((await keep.load()).tables).toEqual([6]);
  });

  it('unticking the last table takes the three away again', async () => {
    await keep.save({ placement: null, tries: {}, tables: [3] });
    await openRow();
    await waitFor(() => expect(onlySwitch()).toBeInTheDocument());
    fireEvent.click(box(3));
    await waitFor(() => expect(screen.queryByRole('switch')).toBeNull());
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

// mw-g2cslw4.76, AC1: under the ticks, the times of each ticked table that was timed, the line of facts due, and "All the facts" with the square of Story 23.
const NOW = Date.UTC(2026, 10, 10, 12);
const run = (right: number, ms: number, day: number, of = 13): TimedRun => ({ right, of, ms, at: Date.UTC(2026, 10, day, 9) });
const review = (due: number) => ({ step: 1, due, lastWhen: NOW - 86_400_000, lapses: 0, rights: 1 });

async function openReport(kept: FactsKept, tables: number[] = [2, 3], timing = true): Promise<void> {
  await keep.save({ placement: null, tries: {}, tables, ...(timing ? {} : { timing: false }) });
  render(<TimesTablesRow profileId="p1" keep={keep} facts={memoryFactStore(kept)} now={() => NOW} />);
  fireEvent.click(screen.getByRole('button', { name: /Times tables/ }));
  await screen.findByTestId('times-report');
}

const TIMED: FactsKept = {
  facts: {},
  times: {
    '2': {
      best: run(13, 41_000, 5),
      runs: [run(13, 52_000, 3), run(12, 47_000, 4), run(13, 41_000, 5), run(13, 44_000, 6), run(13, 49_000, 7)],
    },
  },
};

describe('the times of a ticked table', () => {
  it('shows the best and the last rounds, newest first, with the count, the time and the day', async () => {
    await openReport(TIMED);
    const block = screen.getByTestId('times-2');
    expect(within(block).getByText('Best: 13 of 13 in 41 seconds.')).toBeInTheDocument();
    const rounds = within(block).getAllByRole('listitem').map((li) => li.textContent);
    expect(rounds).toEqual([
      '13 of 13 in 49 seconds, November 7, 2026',
      '13 of 13 in 44 seconds, November 6, 2026',
      '13 of 13 in 41 seconds, November 5, 2026',
      '12 of 13, November 4, 2026',
      '13 of 13 in 52 seconds, November 3, 2026',
    ]);
  });

  // mw-r3lxnc9.90: the day is the phone's own, not UTC's. The gate runs in UTC, so the case sets a zone west of it.
  it('lists a round played at 9 in the evening in New York under that day and not the next', async () => {
    vi.stubEnv('TZ', 'America/New_York');
    const evening = { right: 13, of: 13, ms: 41_000, at: new Date(2026, 10, 3, 21).getTime() };
    await openReport({ facts: {}, times: { '2': { best: evening, runs: [evening] } } });
    const rounds = within(screen.getByTestId('times-2')).getAllByRole('listitem').map((li) => li.textContent);
    expect(rounds).toEqual(['13 of 13 in 41 seconds, November 3, 2026']);
  });

  it('says how many of the 13 facts of the table are fast', async () => {
    const fast = { last: [true, true], review: review(NOW + 1), ms: [2000, 2000], fast: true as const };
    await openReport({ ...TIMED, facts: { '0x2': fast, '1x2': fast, '2x2': fast, '2x3': { last: [true], review: review(NOW + 1) } } });
    expect(within(screen.getByTestId('times-2')).getByText('3 of its 13 facts are fast.')).toBeInTheDocument();
  });

  it('shows nothing for a table never timed, or one that is not ticked', async () => {
    await openReport(TIMED);
    expect(screen.queryByTestId('times-3')).toBeNull();
    cleanup();
    await openReport(TIMED, [3, 4]);
    expect(screen.queryByTestId('times-2')).toBeNull();
    expect(screen.queryByText(/^Best:/)).toBeNull();
  });

  it('with Time me off draws no time and still draws the facts', async () => {
    const slow = { last: [true, false], review: review(NOW - 1) };
    await openReport({ ...TIMED, facts: { '4x7': slow } }, [2], false);
    expect(screen.queryByTestId('times-2')).toBeNull();
    expect(screen.queryByText(/Best:/)).toBeNull();
    expect(screen.getByTestId('facts-due')).toHaveTextContent('1 fact is due for a check.');
    fireEvent.click(screen.getByRole('button', { name: 'All the facts' }));
    expect(screen.getByTestId('fact-square')).toBeInTheDocument();
    const listed = document.querySelector('li[data-fact="4x7"]') as HTMLElement;
    expect(listed.textContent).toContain('4 × 7');
    expect(listed.textContent).not.toMatch(/Usual time|No time yet/);
  });
});

describe('the line of facts due', () => {
  it('counts the facts whose review is due at the clock given, and none without a record', async () => {
    const facts = {
      '2x3': { last: [true], review: review(NOW - 1) },
      '2x4': { last: [true], review: review(NOW) },
      '2x5': { last: [true], review: review(NOW + 1) },
    };
    await openReport({ facts, times: {} });
    expect(screen.getByTestId('facts-due')).toHaveTextContent('2 facts are due for a check.');
  });

  it('says none are due for a store with nothing in it', async () => {
    await openReport({ facts: {}, times: {} });
    expect(screen.getByTestId('facts-due')).toHaveTextContent('No facts are due for a check.');
  });

  it('is on the Grown-ups side only: no child screen of the times tables says what is due', () => {
    for (const file of ['TimesTables.tsx', 'fact-square.tsx', 'set-cards.tsx', 'fact-square-words.ts']) {
      expect(readFileSync(join(__dirname, '../../src/worlds/maths', file), 'utf8')).not.toMatch(/dueCount|are due for a check/);
    }
  });
});

describe('All the facts', () => {
  const facts: FactsKept['facts'] = {
    '4x7': { last: [true, false, true, true, false], review: review(NOW + 1) },
    '3x3': { last: [true], review: review(NOW + 1) },
  };

  it('opens the square of Story 23 and closes again', async () => {
    await openReport({ facts, times: {} });
    expect(screen.queryByTestId('fact-square')).toBeNull();
    const button = screen.getByRole('button', { name: 'All the facts' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const square = screen.getByTestId('fact-square');
    expect(square.querySelectorAll('[data-cell]')).toHaveLength(169);
    expect(square.querySelector('[data-fact="3x3"]')?.getAttribute('data-state')).toBe('know-it');
    expect(square.querySelector('[data-row="4"][data-col="7"]')?.getAttribute('data-state')).toBe('look-again');
    expect(square.querySelector('[data-row="7"][data-col="4"]')?.getAttribute('data-state')).toBe('look-again');
    expect(screen.getByTestId('square-words')).toHaveTextContent('You know 1 of the 91.');
    fireEvent.click(button);
    expect(screen.queryByTestId('fact-square')).toBeNull();
  });

  it('lists each fact to look at with its last five answers, newest first, and no product', async () => {
    await openReport({ facts, times: {} });
    fireEvent.click(screen.getByRole('button', { name: 'All the facts' }));
    const listed = document.querySelector('li[data-fact="4x7"]') as HTMLElement;
    expect(listed.textContent).toContain('4 × 7: last answers, newest first: missed, right, right, missed, right.');
    expect(listed.textContent).toContain('No time yet.');
    expect(document.querySelector('li[data-fact="3x3"]')).toBeNull();
    expect(screen.getByTestId('times-report').textContent).not.toMatch(/28|= ?\d/);
  });

  it('gives a fact its usual time, the middle of its times, and "No time yet" when it has none', async () => {
    const timed = { last: [true, false], review: review(NOW + 1), ms: [2000, 4000, 3000] };
    await openReport({ facts: { ...facts, '5x6': { ...timed, ms: [2000, 3000] }, '4x7': timed, '6x6': { last: [false], review: review(NOW + 1) } }, times: {} });
    fireEvent.click(screen.getByRole('button', { name: 'All the facts' }));
    expect(document.querySelector('li[data-fact="4x7"]')?.textContent).toContain('Usual time 3.0 seconds.');
    expect(document.querySelector('li[data-fact="5x6"]')?.textContent).toContain('Usual time 2.5 seconds.');
    expect(document.querySelector('li[data-fact="6x6"]')?.textContent).toContain('No time yet.');
  });
});
