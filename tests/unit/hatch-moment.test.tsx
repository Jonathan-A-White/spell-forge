// mw-9m54psq.23: a creature that is done shows its pack opening wherever he is (docs/kestrel-home.md, 'Where he sees it' and 'Found on the way'). HatchMoment, drawn by the
// Shell, listens for `reward:earned` with a pack and shows PackOpening in a top-layer dialog, but never while a round is running: it waits until the screen says a sitting has
// ended (a set's end card), or he is on a screen that asks nothing (Home). Closing it leaves him where he was. Under reduced motion the pack has no animation.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createEventBus } from '../../src/contracts/events';
import type { CompletedCreature, EventBus, RewardEvent } from '../../src/contracts/types';
import type { Earned, Earning } from '../../src/rewards';
import { HatchMoment } from '../../src/shell/HatchMoment';
import { MathsWorld } from '../../src/worlds/maths/MathsWorld';
import { memoryKeep, type MathsKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { installDialog } from '../support/dialog';

const creature = (n: number): CompletedCreature => ({
  id: `c${n}`,
  profileId: 'rowan',
  themeId: 'monster-lab',
  name: `Blorp ${n}`,
  completedAt: new Date(0),
  totalBlocksUsed: 50,
  level: 2,
  rarity: 'rare',
  appearance: { bodyShape: 0, primaryColor: 0, accentColor: 1, eyes: 0, mouth: 0, extra: 0 },
  packId: 'pack-1',
});

const done = (): RewardEvent => ({
  themeId: 'monster-lab',
  unitsEarned: 2,
  milestoneReached: null,
  totalProgress: 0,
  creatureCompleted: true,
  packEarned: [creature(1), creature(2), creature(3)],
});

let bus: EventBus;
let restoreDialog: () => void;

beforeEach(() => {
  localStorage.clear();
  bus = createEventBus();
  restoreDialog = installDialog();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  restoreDialog();
});

const say = (reward: RewardEvent): void => act(() => bus.emit({ type: 'reward:earned', payload: reward }));
const pack = (): HTMLElement | null => document.querySelector('dialog[data-hatch]');

describe('HatchMoment on a screen that asks nothing', () => {
  it('draws the pack at once, with its three creatures to reveal, in a dialog', () => {
    render(<HatchMoment view="home" bus={bus} />);
    expect(pack()).toBeNull();
    say(done());
    const dialog = pack() as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog).toHaveAttribute('open');
    expect(within(dialog).getAllByRole('button', { name: /^Reveal card \d$/ })).toHaveLength(3);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reveal All' }));
    for (const n of [1, 2, 3]) expect(within(dialog).getByRole('button', { name: `Blorp ${n}, rare` })).toBeInTheDocument();
  });

  it('draws nothing for an earning with no pack, and a pack once', () => {
    render(<HatchMoment view="home" bus={bus} />);
    say({ ...done(), creatureCompleted: false, packEarned: undefined });
    expect(pack()).toBeNull();
    say(done());
    expect(document.querySelectorAll('dialog[data-hatch]')).toHaveLength(1);
  });

  it('closing it takes it away, and it leaves him on the same screen', () => {
    render(
      <>
        <p>Where he was</p>
        <HatchMoment view="home" bus={bus} />
      </>,
    );
    say(done());
    fireEvent.click(screen.getByRole('button', { name: 'Reveal All' }));
    fireEvent.click(screen.getByRole('button', { name: 'Collect!' }));
    expect(pack()).toBeNull();
    expect(screen.getByText('Where he was')).toBeInTheDocument();
  });

  it('shows a second pack after the first is collected', () => {
    render(<HatchMoment view="home" bus={bus} />);
    say(done());
    say({ ...done(), packEarned: [creature(4), creature(5), creature(6)] });
    fireEvent.click(screen.getByRole('button', { name: 'Reveal All' }));
    expect(screen.getByRole('button', { name: 'Blorp 1, rare' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Collect!' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reveal All' }));
    expect(screen.getByRole('button', { name: 'Blorp 4, rare' })).toBeInTheDocument();
  });

  it('is closed by the phone\'s Back or Escape (cancel) as a Collect', () => {
    render(<HatchMoment view="home" bus={bus} />);
    say(done());
    act(() => void (pack() as HTMLDialogElement).dispatchEvent(new Event('cancel', { cancelable: true })));
    expect(pack()).toBeNull();
  });
});

describe('HatchMoment on a screen that asks', () => {
  it('waits on the learning screen and draws when he is on a screen that asks nothing', () => {
    const view = render(<HatchMoment view="learning" bus={bus} />);
    say(done());
    expect(pack()).toBeNull();
    view.rerender(<HatchMoment view="home" bus={bus} />);
    expect(pack()).not.toBeNull();
  });
});

describe('HatchMoment in the middle of a set', () => {
  const SOLID = [true, true, true, true, true];
  const KEPT: MathsKept = { placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': SOLID, '2': SOLID }, focus: 'times-tables' };
  let keep: MathsKeep;
  beforeEach(() => {
    keep = memoryKeep(KEPT);
  });

  const TIMES_FACT = /^\d+ × \d+ = \?$/;
  const productOf = (problem: string): number => {
    const [, a, b] = /^(\d+) × (\d+)/.exec(problem) as RegExpExecArray;
    return Number(a) * Number(b);
  };
  const tap = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })));
  const answerOne = async (): Promise<void> => {
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: String(productOf(screen.getByText(TIMES_FACT).textContent as string)) } });
    await tap('Check');
    await screen.findByRole('status');
    await tap('Next');
  };

  /** An `earn` whose first right answer finishes a creature: it says so on the bus, as `earn` does. */
  const earn = (): ((earning: Earning) => Promise<Earned>) => {
    let said = false;
    return async (earning) => {
      if (earning.kind === 'right' && !said) {
        said = true;
        bus.emit({ type: 'reward:earned', payload: done() });
      }
      return { units: 0, coins: 0, streakDay: false };
    };
  };

  const drawSet = async (): Promise<void> => {
    await act(async () => {
      render(
        <>
          <MathsWorld profileId="rowan" keep={keep} aim={{ set: 'solid+frontier' }} forms={['type']} speak={async () => undefined} earn={earn()} />
          <HatchMoment view="maths-home" bus={bus} />
        </>,
      );
    });
  };

  it('draws no pack until the end card is showing, then draws it with the three creatures; closing it leaves the end card', async () => {
    await drawSet();
    await tap('Start');
    await answerOne();
    expect(pack()).toBeNull();
    for (let i = 0; i < 4; i += 1) await answerOne();
    expect(pack()).toBeNull();
    while (screen.queryByLabelText('Your answer') !== null) await answerOne();
    expect(await screen.findByTestId('set-end')).toBeInTheDocument();
    const dialog = (await screen.findByRole('button', { name: 'Reveal All' })).closest('dialog') as HTMLElement;
    expect(within(dialog).getAllByRole('button', { name: /^Reveal card \d$/ })).toHaveLength(3);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reveal All' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Collect!' }));
    expect(pack()).toBeNull();
    expect(screen.getByTestId('set-end')).toBeInTheDocument();
  });
});

describe('HatchMoment and motion', () => {
  const lessMotion = (reduce: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query === '(prefers-reduced-motion: reduce)', addEventListener: () => {}, removeEventListener: () => {} }));

  it('arrives with the app\'s arrival animation when motion is allowed', () => {
    lessMotion(false);
    render(<HatchMoment view="home" bus={bus} />);
    say(done());
    const dialog = pack() as HTMLElement;
    expect(dialog).toHaveAttribute('data-motion', 'full');
    expect(dialog.className).toContain('animate-sf-arrive');
  });

  it('draws the pack with no animation under reduced motion', () => {
    lessMotion(true);
    render(<HatchMoment view="home" bus={bus} />);
    say(done());
    const dialog = pack() as HTMLElement;
    expect(dialog).toHaveAttribute('data-motion', 'none');
    expect(dialog.className).not.toMatch(/animate-/);
    expect(within(dialog).getAllByRole('button', { name: /^Reveal card \d$/ })).toHaveLength(3);
  });

  it("draws the pack with no animation when only the app's own switch asks for less motion (mw-r3lxnc9.5)", () => {
    lessMotion(false);
    document.documentElement.style.setProperty('--sf-reduced-motion', 'reduce');
    try {
      render(<HatchMoment view="home" bus={bus} />);
      say(done());
      const dialog = pack() as HTMLElement;
      expect(dialog).toHaveAttribute('data-motion', 'none');
      expect(dialog.className).not.toMatch(/animate-/);
    } finally {
      document.documentElement.style.removeProperty('--sf-reduced-motion');
    }
  });
});
