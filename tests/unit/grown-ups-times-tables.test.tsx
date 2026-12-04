// mw-w87e3oc.2, AC3: Grown-ups > Math: Times tables shows a tick for each table, x0 to x12, to open or close one.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { ParentScreen } from '../../src/worlds/grown-ups/parent-screen';
import { TimesTablesRow } from '../../src/worlds/grown-ups/times-tables-row';
import { memoryKeep, type MathsKeep } from '../../src/worlds/maths';

let keep: MathsKeep;

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
  keep = memoryKeep();
});
afterEach(cleanup);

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
