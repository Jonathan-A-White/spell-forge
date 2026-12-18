// mw-9m54psq.23: the one line at the end of a sitting that says what it earned (docs/kestrel-home.md, 'Where he sees it'): its words (earned-words.ts), the line
// itself (EarnedLine, a role="status"), and Math's ends of a sitting that show it with the sum of what that sitting's earnings paid: a set's end card, an aimed
// round's end, a Drill round's end and a Time me round's end. Math is given an `earn` that answers as the shell's does (an Earned), and never a coin of its own.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import type { Earned, Earning } from '../../src/rewards';
import { DURATION } from '../../src/look/motion';
import { EarnedLine } from '../../src/features/rewards/EarnedLine';
import { earnedLine, unitNameOf } from '../../src/features/rewards/earned-words';
import { MathsWorld } from '../../src/worlds/maths/MathsWorld';
import { TableDrill } from '../../src/worlds/maths/times-table-drill';
import { TableTimed } from '../../src/worlds/maths/times-table-timed';
import type { MathsFlow, MathsQuestion } from '../../src/worlds/maths/maths-flow';
import { memoryFactStore } from '../../src/worlds/maths/fact-store';
import { memoryKeep, type MathsKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { MORE_LABEL } from '../../src/worlds/maths/set-words';
import { installDialog } from '../support/dialog';

const NOTHING: Earned = { units: 0, coins: 0, streakDay: false };
const earned = (part: Partial<Earned>): Earned => ({ ...NOTHING, ...part });
const reward = (themeId = 'monster-lab') => ({ themeId, unitsEarned: 0, milestoneReached: null, totalProgress: 0, creatureCompleted: false });

describe('the words of the line', () => {
  it('says units only, coins only, both, and a day counted, in his tone', () => {
    expect(earnedLine(earned({ units: 12 }), 'energy')).toBe('You fed your monster 12 energy.');
    expect(earnedLine(earned({ coins: 1 }), 'energy')).toBe('You earned 1 coin!');
    expect(earnedLine(earned({ coins: 3 }), 'energy')).toBe('You earned 3 coins!');
    expect(earnedLine(earned({ units: 12, coins: 1 }), 'energy')).toBe('You fed your monster 12 energy. 1 coin!');
    expect(earnedLine(earned({ units: 12, coins: 2 }), 'energy')).toBe('You fed your monster 12 energy. 2 coins!');
    expect(earnedLine(earned({ units: 12, coins: 1, streakDay: true }), 'energy')).toBe('You fed your monster 12 energy. 1 coin! Today counts for your streak!');
    expect(earnedLine(earned({ streakDay: true }), 'energy')).toBe('Today counts for your streak!');
  });

  it('says nothing when nothing was earned', () => {
    expect(earnedLine(NOTHING, 'energy')).toBeNull();
    expect(earnedLine(earned({ units: -1, coins: -2 }), 'energy')).toBeNull();
  });

  it("names the unit from the theme: energy, scales or stars", () => {
    expect(unitNameOf('monster-lab')).toBe('energy');
    expect(unitNameOf('dragon-forge')).toBe('scales');
    expect(unitNameOf('star-trail')).toBe('stars');
    expect(earnedLine(earned({ units: 5 }), unitNameOf('dragon-forge'))).toBe('You fed your monster 5 scales.');
  });

  it('never has a percent sign or more than two numbers, whatever was earned', () => {
    for (const units of [0, 1, 5, 12, 120]) {
      for (const coins of [0, 1, 3]) {
        for (const streakDay of [false, true]) {
          const line = earnedLine(earned({ units, coins, streakDay }), 'stars');
          if (line === null) continue;
          expect(line).not.toContain('%');
          expect(line.match(/\d+/g)?.length ?? 0).toBeLessThanOrEqual(2);
        }
      }
    }
  });
});

describe('EarnedLine', () => {
  afterEach(() => cleanup());

  it('is a status line with the words', () => {
    render(<EarnedLine earned={earned({ units: 12, coins: 1 })} unitName="energy" />);
    const line = screen.getByRole('status');
    expect(line).toHaveTextContent('You fed your monster 12 energy. 1 coin!');
  });

  it('draws nothing when nothing was earned', () => {
    const { container } = render(<EarnedLine earned={NOTHING} unitName="energy" />);
    expect(container).toBeEmptyDOMElement();
  });
});

/** An `earn` that answers as the shell's does: one earning in, what it paid out. */
const earnPaying = (pay: (earning: Earning) => Partial<Earned>) => vi.fn(async (earning: Earning): Promise<Earned> => {
  const paid = pay(earning);
  return { ...NOTHING, ...paid, ...(paid.units ? { reward: reward() } : {}) };
});

const tap = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })));
const type = (value: string) => fireEvent.change(screen.getByLabelText('Your answer'), { target: { value } });
const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(element));
};

describe('a set of 10 ends with the line', () => {
  const SOLID = [true, true, true, true, true];
  const KEPT: MathsKept = { placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': SOLID, '2': SOLID }, focus: 'times-tables' };
  let keep: MathsKeep;
  let restoreDialog: () => void;
  beforeEach(() => {
    localStorage.clear();
    keep = memoryKeep(KEPT);
    restoreDialog = installDialog();
  });
  afterEach(() => {
    cleanup();
    restoreDialog();
  });

  const TIMES_FACT = /^\d+ × \d+ = \?$/;
  const productOf = (problem: string): number => {
    const [, a, b] = /^(\d+) × (\d+)/.exec(problem) as RegExpExecArray;
    return Number(a) * Number(b);
  };
  const playSet = async (begin = true): Promise<void> => {
    if (begin) await tap('Start');
    while (screen.queryByLabelText('Your answer') !== null) {
      type(String(productOf(screen.getByText(TIMES_FACT).textContent as string)));
      await tap('Check');
      await screen.findByRole('status');
      await tap('Next');
    }
  };
  const draw = async (earn: (earning: Earning) => Promise<Earned>) => {
    await act(async () => {
      render(<MathsWorld profileId="rowan" keep={keep} aim={{ set: 'solid+frontier' }} forms={['type']} speak={async () => undefined} earn={earn} />);
    });
  };

  it('shows exactly what the sitting paid on the end card: 12 units and 1 coin', async () => {
    const earn = earnPaying((earning) => (earning.kind === 'sitting' ? { units: 12, coins: 1 } : {}));
    await draw(earn);
    await playSet();
    const card = (await screen.findByTestId('set-end')).closest('div') as HTMLElement;
    expect(await within(card).findByText('You fed your monster 12 energy. 1 coin!')).toBeInTheDocument();
    expect(screen.getAllByRole('status').filter((line) => line.textContent?.startsWith('You fed your monster'))).toHaveLength(1);
  });

  it('is the sum of what each answer and the sitting paid, and does not carry into the next set', async () => {
    const earn = earnPaying((earning) => (earning.kind === 'sitting' ? { units: 5 } : earning.kind === 'right' ? { units: 2 } : {}));
    await draw(earn);
    await playSet();
    const rights = earn.mock.calls.filter(([earning]) => earning.kind === 'right').length;
    expect(rights).toBeGreaterThan(0);
    const total = rights * 2 + 5;
    expect(await screen.findByText(`You fed your monster ${total} energy.`)).toBeInTheDocument();
    // the next set starts from nothing: its line is its own
    await tap(MORE_LABEL);
    await playSet(false);
    const again = earn.mock.calls.filter(([earning]) => earning.kind === 'right').length - rights;
    expect(await screen.findByText(`You fed your monster ${again * 2 + 5} energy.`)).toBeInTheDocument();
  });

  it('draws no line when the sitting paid nothing', async () => {
    await draw(earnPaying(() => ({})));
    await playSet();
    await screen.findByTestId('set-end');
    expect(screen.queryByText(/You fed your monster|You earned/)).toBeNull();
  });
});

describe('an aimed round ends with the line', () => {
  afterEach(() => cleanup());

  /** A round of one question at ×4: a right answer solves it. */
  const oneQuestion = (): MathsFlow => {
    let asked = 0;
    const question: MathsQuestion = {
      key: 'fake:0',
      stage: 'frontier',
      nodeId: 'times-tables',
      nodeName: 'Times tables',
      form: 'type',
      item: { problem: '4 × 2 = ?', answer: '8', hint: 'Skip count by 4.', table: 4 },
    };
    return {
      question: async () => (asked >= 1 ? null : question),
      answer: async (given) => {
        const ok = given.trim() === '8';
        asked += 1;
        return {
          right: ok,
          counted: ok,
          nodeId: 'times-tables',
          stage: 'frontier',
          solid: false,
          placementOver: false,
          table: 4,
          tableSolid: ok,
          toGo: ok ? 0 : 1,
          earnings: ok ? [{ kind: 'right', subject: 'maths' }] : [],
        };
      },
      round: async () => ({ table: 4, right: 1, of: 1, toGo: asked >= 1 ? 0 : 1, asked }),
    };
  };

  it("shows the sum of the answer and the sitting on the round's end", async () => {
    const earn = earnPaying((earning) => (earning.kind === 'sitting' ? { units: 5, coins: 1 } : earning.kind === 'right' ? { units: 2 } : {}));
    await act(async () => void render(<MathsWorld flow={oneQuestion()} aim={{ table: 4 }} forms={['type']} speak={async () => undefined} earn={earn} />));
    await screen.findByLabelText('Your answer');
    type('8');
    await tap('Check');
    await screen.findByRole('status');
    await tap('Next');
    const end = await screen.findByTestId('solid-end');
    expect(end).toBeInTheDocument();
    expect(await screen.findByText('You fed your monster 7 energy. 1 coin!')).toBeInTheDocument();
  });
});

describe('a Drill round ends with the line', () => {
  let restoreDialog: () => void;
  beforeEach(() => {
    cleanup();
    restoreDialog = installDialog();
  });
  afterEach(() => restoreDialog());

  it("shows what the round's sitting paid", async () => {
    const earn = earnPaying((earning) => (earning.kind === 'sitting' ? { units: 5 } : {}));
    const keep = memoryKeep({ placement: null, tries: {}, tables: [4] });
    render(createElement(TableDrill, { table: 4, keep, facts: memoryFactStore(), earn, only: ['4 × 2', '4 × 3'] }));
    for (const [label, digits] of [['4 × 2', '8'], ['4 × 3', '12']] as const) {
      await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
      const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
      for (const digit of digits) fireEvent.click(within(pad).getByText(digit, { selector: 'button' }));
      await click(within(pad).getByText('Check', { selector: 'button' }));
    }
    expect(await screen.findByText('You fed your monster 5 energy.')).toBeInTheDocument();
  });
});

describe('a Time me round ends with the line', () => {
  const TABLE = 4;
  const PROBLEM = /^\d+ × \d+ = \?$/;
  let now = 0;
  const clock = (): number => now;
  const settle = async (ms = 0): Promise<void> => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  beforeEach(() => {
    cleanup();
    now = 1000;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it("shows what the round's answers and its sitting paid", async () => {
    const earn = earnPaying((earning) => (earning.kind === 'sitting' ? { units: 5, coins: 1 } : earning.kind === 'right' ? { units: 1 } : {}));
    const keep = memoryKeep({ placement: null, tries: {}, tables: [TABLE], tableTries: { [String(TABLE)]: [true, true, true, true, true] } });
    render(createElement(TableTimed, { table: TABLE, keep, facts: memoryFactStore(), clock, seed: 7, earn }));
    await settle();
    await click(screen.getByRole('button', { name: 'Go' }));
    await settle();
    for (let i = 0; i < 13; i += 1) {
      const text = screen.getByText(PROBLEM).textContent as string;
      const [a = 0, b = 0] = text.replace(' = ?', '').split(' × ').map(Number);
      now += 1000;
      const form = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
      for (const digit of String(a * b)) fireEvent.click(within(form).getByText(digit, { selector: 'button' }));
      await click(within(form).getByText('Check', { selector: 'button' }));
      now += 700;
      await settle(DURATION.quick + 50);
    }
    await settle(DURATION.quick + 50);
    const rights = earn.mock.calls.filter(([earning]) => earning.kind === 'right').length;
    expect(screen.getByTestId('timed-headline')).toBeInTheDocument();
    expect(screen.getByText(`You fed your monster ${rights + 5} energy. 1 coin!`)).toBeInTheDocument();
  });
});

