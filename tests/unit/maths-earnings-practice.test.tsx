// mw-9m54psq.6: what Drill and Fill say to `earn` (docs/kestrel-home.md, 'What Math earns, beside Spelling'): a first answer from memory in a full Drill round that was due
// is a right and writes its fact; a round of missed rows, or one in which he has looked at the playground, writes a fact only for a miss and earns no right; Fill earns no answer; a round that ends is one sitting.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import type { Earning } from '../../src/rewards';
import { TableDrill } from '../../src/worlds/maths/times-table-drill';
import { TableFill } from '../../src/worlds/maths/times-table-fill';
import { memoryFactStore, noteAnswers } from '../../src/worlds/maths/fact-store';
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

// A look is help (docs/times-tables-path.md, Story 24, and the table under What is kept for each): mw-9m54psq.41
describe('Drill after a look at the playground', () => {
  const look = async (): Promise<void> => {
    await click(screen.getByRole('button', { name: 'Visualize it' }));
    await click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  };

  it('a right answer leaves its fact equal and earns nothing, and a miss is still written', async () => {
    const facts = memoryFactStore();
    // 3 × 4 was answered long ago, so it is due: a right from memory would move it on and pay
    await noteAnswers(facts, [{ fact: '3x4', right: true, how: 'recalled' }], 0);
    const before = (await facts.load()).facts['3x4'];
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()), facts, earn }));
    await answer('4 × 2', '9');
    await look();
    await answer('4 × 3', '12');
    await answer('4 × 5', '21');
    await settle();
    expect(said).toEqual([]);
    const written = (await facts.load()).facts;
    expect(written['3x4']).toEqual(before);
    expect(written['2x4']?.last).toEqual([false]);
    expect(written['4x5']?.last).toEqual([false]);
  });

  it('a full round with no look still writes a right as recalled, after a miss too', async () => {
    const facts = memoryFactStore();
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()), facts, earn }));
    await answer('4 × 2', '9');
    await answer('4 × 3', '12');
    await settle();
    expect((await facts.load()).facts['3x4']?.last).toEqual([true]);
    expect(said).toEqual([{ kind: 'right', subject: 'maths' }]);
  });

  it('a new full round started after a look writes a right as recalled again', async () => {
    const facts = memoryFactStore();
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()), facts, earn }));
    await answer('4 × 0', '1');
    await look();
    for (let a = 1; a <= 12; a += 1) await answer(`4 × ${a}`, String(a * 4));
    await settle();
    expect(said.filter((e) => e.kind === 'right')).toEqual([]);
    await click(screen.getByRole('button', { name: 'Start again' }));
    await answer('4 × 3', '12');
    await settle();
    expect((await facts.load()).facts['3x4']?.last).toEqual([true]);
    expect(said.filter((e) => e.kind === 'right')).toHaveLength(1);
  }, 40000);
});

describe('Fill says what happened', () => {
  it('writes no fact for a right placement after a look at the playground, and earns no right', async () => {
    const facts = memoryFactStore();
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: () => 0.999, facts, earn }));
    const place = async (form: string, label: string): Promise<void> => {
      await click(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: form })[0]);
      await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
    };
    await place('8', '4 × 7');
    await click(screen.getByRole('button', { name: 'Visualize it' }));
    await click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Done' }));
    await place('8', '4 × 2');
    await settle();
    expect(screen.getByTestId('row-4 × 2')).toHaveAttribute('data-mark', 'right');
    expect((await facts.load()).facts).toEqual({});
    expect(said.filter((e) => e.kind === 'right')).toEqual([]);
  });

  it('earns no answer, and a round ended with Show me is one sitting, none of it right', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), earn }));
    await click(screen.getByRole('button', { name: /Show me/ }));
    await settle();
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ kind: 'sitting', subject: 'maths', answered: 13, right: 0 });
  });
});
