// tests/unit/grown-ups-families.test.tsx: Grown-ups draws one row for each family of the registry (mw-9m54psq.27, AC4; docs/kestrel-home.md, How today's times code maps
// onto it: the Grown-ups row). A made-up family registered beside the times tables has a row of its own: ticking one of its tables opens it under its own part of
// the keep (families.<id>), and the times tables' ticks are as they were.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { db } from '../../src/data/db';
import { TIMES, type MathsFamily } from '../../src/learn/maths';
import { ParentScreen } from '../../src/worlds/grown-ups/parent-screen';
import { FamilyRow } from '../../src/worlds/grown-ups/times-tables-row';
import { memoryKeep, type MathsKept } from '../../src/worlds/maths';

/** A made-up family that does not commute: table t, row r is written (t + r) − t = r. */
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
  bites: [[0, 9]],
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

const KEPT: MathsKept = { placement: null, tries: {}, tables: [1, 2], tableTries: { '1': [true, true, true, true, true] } };
const keptNow = (): MathsKept => JSON.parse(localStorage.getItem('sf-maths-keep:p1') ?? '{}') as MathsKept;

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
  localStorage.setItem('sf-maths-keep:p1', JSON.stringify(KEPT));
});
afterEach(cleanup);

/** Opens a family's row by its heading button. */
async function openRow(name: string): Promise<HTMLElement> {
  const button = await screen.findByRole('button', { name: new RegExp(`^Math: ${name}`) });
  fireEvent.click(button);
  return button.closest('section') as HTMLElement;
}

describe('Grown-ups: a row for each family', () => {
  it('draws one row for each family of the registry, in its order', async () => {
    render(<ParentScreen profileId="p1" onBack={() => undefined} families={[TIMES, TAKE]} />);
    await screen.findByRole('button', { name: /^Math: Times tables/ });
    expect(screen.getAllByRole('button', { name: /^Math: .+ tables/ }).map((b) => b.textContent?.replace(/[+−]$/, ''))).toEqual(['Math: Times tables', 'Math: Take-away tables']);
  });

  it('draws the times tables’ row alone with the app’s registry', async () => {
    render(<ParentScreen profileId="p1" onBack={() => undefined} />);
    await screen.findByRole('button', { name: /^Math: Times tables/ });
    expect(screen.getAllByRole('button', { name: /^Math: .+ tables/ })).toHaveLength(1);
  });

  it('ticking a table of the made-up family opens it under its own part, and the times tables’ ticks are as they were', async () => {
    render(<ParentScreen profileId="p1" onBack={() => undefined} families={[TIMES, TAKE]} />);
    const times = await openRow('Times tables');
    await waitFor(() => expect((within(times).getByRole('checkbox', { name: '×1 table' }) as HTMLInputElement).checked).toBe(true));
    const take = await openRow('Take-away tables');
    const box = await within(take).findByRole('checkbox', { name: '−2 table' });
    expect(within(take).getAllByRole('checkbox')).toHaveLength(TAKE.tables.length);
    expect(within(take).getByText('No table is chosen yet. Tick one to open it.')).toBeInTheDocument();
    fireEvent.click(box);
    await waitFor(() => expect(keptNow().families?.take?.tables).toEqual([2]));
    await waitFor(() => expect((within(take).getByRole('checkbox', { name: '−2 table' }) as HTMLInputElement).checked).toBe(true));
    expect(keptNow().tables).toEqual([1, 2]);
    expect(keptNow().tableTries).toEqual(KEPT.tableTries);
    expect((within(times).getByRole('checkbox', { name: '×1 table' }) as HTMLInputElement).checked).toBe(true);
    expect((within(times).getByRole('checkbox', { name: '×2 table' }) as HTMLInputElement).checked).toBe(true);
    expect((within(times).getByRole('checkbox', { name: '×3 table' }) as HTMLInputElement).checked).toBe(false);
  });

  it('a family’s row turns its own focus on, with its own words, and the times row reads it as off', async () => {
    const keep = memoryKeep({ placement: null, tries: {}, families: { take: { tables: [1] } } });
    render(<FamilyRow profileId="p1" family={TAKE} keep={keep} />);
    fireEvent.click(screen.getByRole('button', { name: /^Math: Take-away tables/ }));
    const only = await screen.findByRole('switch', { name: 'Only take-away tables in Math' });
    expect(screen.getByText('Math asks sets of take-away facts and nothing else.')).toBeInTheDocument();
    fireEvent.click(only);
    await waitFor(async () => expect((await keep.load()).focus).toBe('subtract-within-20'));
    await waitFor(() => expect(only).toHaveAttribute('aria-checked', 'true'));
    // the set's pool and Time me are the child's, one setting for every family
    fireEvent.click(screen.getByRole('radio', { name: 'Solid only' }));
    await waitFor(async () => expect((await keep.load()).sets).toBe('solid'));
    cleanup();
    render(<FamilyRow profileId="p1" family={TIMES} keep={keep} />);
    fireEvent.click(screen.getByRole('button', { name: /^Math: Times tables/ }));
    fireEvent.click(await screen.findByRole('checkbox', { name: '×1 table' }));
    const timesOnly = await screen.findByRole('switch', { name: 'Only times tables in Math' });
    expect(timesOnly).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('radio', { name: 'Solid only' })).toBeChecked();
  });
});
