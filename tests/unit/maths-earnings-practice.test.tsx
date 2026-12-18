// mw-9m54psq.6: what Drill and Fill say to `earn` (docs/kestrel-home.md, 'What Math earns, beside Spelling'): a first answer from memory in a full Drill round that was due
// is a right and writes its fact; a round of missed rows writes a fact only for a miss and earns no right; Fill earns no answer; a round that ends is one sitting.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import type { Earning } from '../../src/rewards';
import { TableDrill } from '../../src/worlds/maths/times-table-drill';
import { TableFill } from '../../src/worlds/maths/times-table-fill';
import { memoryFactStore } from '../../src/worlds/maths/fact-store';
import { memoryKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { installDialog } from '../support/dialog';

const kept = (): MathsKept => ({ placement: null, tries: {}, tables: [4] });

const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(element));
};

const answer = async (label: string, digits: string): Promise<void> => {
  await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
  const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
  for (const digit of digits) fireEvent.click(within(pad).getByText(digit, { selector: 'button' }));
  await click(within(pad).getByText('Check', { selector: 'button' }));
};

let said: Earning[];
const earn = async (earning: Earning): Promise<void> => void said.push(earning);
const settle = (): Promise<void> => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 20))));

let restoreDialog: () => void;
beforeEach(() => {
  cleanup();
  said = [];
  restoreDialog = installDialog();
});
afterEach(() => restoreDialog());

describe('Drill says what happened', () => {
  it('a right first answer that is new is a right, its fact is written, and a second right the same day is not one', async () => {
    const facts = memoryFactStore();
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()), facts, earn }));
    await answer('4 × 3', '12');
    await settle();
    expect(said).toEqual([{ kind: 'right', subject: 'maths' }]);
    expect((await facts.load()).facts['3x4']?.last).toEqual([true]);
    // 3 × 4 is the same fact as 4 × 3: asked again in a fresh run the same day it is not due
    cleanup();
    said = [];
    render(createElement(TableDrill, { table: 3, keep: memoryKeep({ ...kept(), tables: [3] }), facts, earn }));
    await answer('3 × 4', '12');
    await settle();
    expect(said).toEqual([]);
  });

  it('a wrong answer is written as a miss and earns nothing', async () => {
    const facts = memoryFactStore();
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()), facts, earn }));
    await answer('4 × 3', '13');
    await settle();
    expect(said).toEqual([]);
    expect((await facts.load()).facts['3x4']?.last).toEqual([false]);
  });

  it('without facts it earns no answer, and a round that ends is one sitting of what he answered', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()), earn }));
    for (let a = 0; a <= 12; a += 1) await answer(`4 × ${a}`, String(a * 4 + (a < 3 ? 1 : 0)));
    await settle();
    expect(said.filter((e) => e.kind === 'right')).toEqual([]);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ kind: 'sitting', subject: 'maths', answered: 13, right: 10 });
  }, 40000);

  it('a round of missed rows writes a fact for a miss only and earns no right', async () => {
    const facts = memoryFactStore();
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()), facts, earn, only: ['4 × 2', '4 × 3'] }));
    await answer('4 × 2', '8');
    await answer('4 × 3', '13');
    await settle();
    expect(said.filter((e) => e.kind === 'right')).toEqual([]);
    const written = (await facts.load()).facts;
    expect(written['2x4']).toBeUndefined();
    expect(written['3x4']?.last).toEqual([false]);
  });
});

describe('Fill says what happened', () => {
  it('earns no answer, and a round ended with Show me is one sitting, none of it right', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), earn }));
    await click(screen.getByRole('button', { name: /Show me/ }));
    await settle();
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ kind: 'sitting', subject: 'maths', answered: 13, right: 0 });
  });
});
