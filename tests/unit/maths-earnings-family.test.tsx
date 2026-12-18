// mw-9m54psq.47: Drill, Fill and Time me pay another family's practice as they pay the times tables': a made-up family (adding) is given an `earn`, and its fact's earning is
// worded with its sign, kept once under the family's own id, and its sitting is paid once and shown on the line at the round's end.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import type { Earned, Earning } from '../../src/rewards';
import { DURATION } from '../../src/look/motion';
import { TIMES, type MathsFamily } from '../../src/learn/maths';
import { TableDrill } from '../../src/worlds/maths/times-table-drill';
import { TableFill } from '../../src/worlds/maths/times-table-fill';
import { TableTimed } from '../../src/worlds/maths/times-table-timed';
import { memoryFactStore } from '../../src/worlds/maths/fact-store';
import { memoryKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { installDialog } from '../support/dialog';

/** A made-up family: adding, its facts '4p3', its own sign and words. Nothing of it is times'. */
const PLUS: MathsFamily = {
  ...TIMES,
  id: 'plus',
  sign: '+',
  code: 'p',
  fact: (table, row) => ({ left: table, right: row, answer: table + row }),
  words: { name: 'Adding', table: (table) => `Adding ${table}`, short: (table) => `+${table}`, said: (table, row) => `${table} plus ${row} is ${table + row}` },
  // a family's rule is its node's: this made-up one borrows the times tables' node, and the view is nothing the screens read
  nodeId: TIMES.nodeId,
  view: 'plus-tables',
};

const NOTHING: Earned = { units: 0, coins: 0, streakDay: false };
const reward = { themeId: 'monster-lab', unitsEarned: 0, milestoneReached: null, totalProgress: 0, creatureCompleted: false };
/** An `earn` as the shell's: it answers an Earned, and a sitting is worth 5 energy. */
const makeEarn = () =>
  vi.fn(async (earning: Earning): Promise<Earned> => (earning.kind === 'sitting' ? { ...NOTHING, units: 5, reward } : NOTHING));

const kept = (): MathsKept => ({ placement: null, tries: {}, tables: [4], tableTries: { '4': [true, true, true, true, true] } });
const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(element));
};
const sittings = (earn: ReturnType<typeof makeEarn>) => earn.mock.calls.filter(([earning]) => earning.kind === 'sitting');

describe('another family is paid by Drill, Fill and Time me (mw-9m54psq.47)', () => {
  let restoreDialog: () => void;
  beforeEach(() => {
    cleanup();
    restoreDialog = installDialog();
  });
  afterEach(() => {
    restoreDialog();
    vi.useRealTimers();
    cleanup();
  });

  it("Drill: a right first answer is a right, and the round's one sitting is paid and shown", async () => {
    const earn = makeEarn();
    const facts = memoryFactStore();
    render(createElement(TableDrill, { family: PLUS, table: 4, keep: memoryKeep(kept()), facts, earn, only: ['4 + 2', '4 + 3'] }));
    for (const [label, digits] of [['4 + 2', '6'], ['4 + 3', '8']] as const) {
      await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
      const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
      for (const digit of digits) fireEvent.click(within(pad).getByText(digit, { selector: 'button' }));
      await click(within(pad).getByText('Check', { selector: 'button' }));
    }
    expect(await screen.findByText('You fed your monster 5 energy.')).toBeInTheDocument();
    expect(sittings(earn)).toHaveLength(1);
    // a round of missed rows writes a miss only, under the family's own code
    expect((await facts.load()).facts['3p4']?.last).toEqual([false]);
  });

  it('Drill: a right answer in a full round is a right of the family', async () => {
    const earn = makeEarn();
    render(createElement(TableDrill, { family: PLUS, table: 4, keep: memoryKeep(kept()), facts: memoryFactStore(), earn }));
    await click(within(screen.getByTestId('row-4 + 3')).getByRole('button'));
    const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
    fireEvent.click(within(pad).getByText('7', { selector: 'button' }));
    await click(within(pad).getByText('Check', { selector: 'button' }));
    await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 20))));
    expect(earn).toHaveBeenCalledWith({ kind: 'right', subject: 'maths' });
  });

  it("Fill: a round ended with Show me is one sitting, paid once and shown", async () => {
    const earn = makeEarn();
    render(createElement(TableFill, { family: PLUS, table: 4, keep: memoryKeep(kept()), earn }));
    await click(screen.getByRole('button', { name: /Show me/ }));
    expect(await screen.findByText('You fed your monster 5 energy.')).toBeInTheDocument();
    expect(sittings(earn)).toHaveLength(1);
    expect(sittings(earn)[0][0]).toMatchObject({ kind: 'sitting', subject: 'maths', answered: 13 });
  });

  it("Time me: a round's thirteen answers are paid, and its one sitting is shown", async () => {
    let now = 1000;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const settle = async (ms = 0): Promise<void> => {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      });
    };
    const earn = makeEarn();
    render(createElement(TableTimed, { family: PLUS, table: 4, keep: memoryKeep(kept()), facts: memoryFactStore(), clock: () => now, seed: 7, earn }));
    await settle();
    await click(screen.getByRole('button', { name: 'Go' }));
    await settle();
    for (let i = 0; i < 13; i += 1) {
      const text = screen.getByText(/^\d+ \+ \d+ = \?$/).textContent as string;
      const [a = 0, b = 0] = text.replace(' = ?', '').split(' + ').map(Number);
      now += 1000;
      const form = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
      for (const digit of String(a + b)) fireEvent.click(within(form).getByText(digit, { selector: 'button' }));
      await click(within(form).getByText('Check', { selector: 'button' }));
      now += 700;
      await settle(DURATION.quick + 50);
    }
    await settle(DURATION.quick + 50);
    expect(sittings(earn)).toHaveLength(1);
    expect(earn.mock.calls.filter(([earning]) => earning.kind === 'right').length).toBeGreaterThan(0);
    expect(screen.getByText('You fed your monster 5 energy.')).toBeInTheDocument();
  });
});
