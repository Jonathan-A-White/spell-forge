// mw-r3lxnc9.51: closing the app in the middle of a maths round loses that round's sitting. A phone that closes or kills the app unmounts nothing, and a sitting was said only at a
// round's end or on unmount. Each screen here is played over the phone's own stores, the page is hidden, and the app is opened anew over the same stores.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createElement } from 'react';
import type { Earning } from '../../src/rewards';
import { MathsWorld } from '../../src/worlds/maths/MathsWorld';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { clearPlace, holdPlace, type TimesTablesMode } from '../../src/worlds/maths/times-tables-place';
import { exportProfile } from '../../src/data/import-export';
import { db } from '../../src/data/db';
import { installDialog } from '../support/dialog';

const ID = 'p';
const TABLE = 4;

let restoreDialog: () => void;
beforeEach(async () => {
  cleanup();
  clearPlace();
  // a sitting of Learn the unmount left is written a moment later: let it land before the phone is wiped
  await new Promise((done) => setTimeout(done, 0));
  localStorage.clear();
  localStorage.setItem(`sf-maths-keep:${ID}`, JSON.stringify({ placement: null, tries: {}, tables: [TABLE], tableTries: { [TABLE]: Array(12).fill(true) } }));
  restoreDialog = installDialog();
});
afterEach(() => {
  delete (document as { visibilityState?: string }).visibilityState;
  delete (document as { hidden?: boolean }).hidden;
  restoreDialog();
});

const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(element));
};
const tap = (name: string | RegExp): Promise<void> => click(screen.getByRole('button', { name }));

const visibility = async (state: 'hidden' | 'visible'): Promise<void> => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  Object.defineProperty(document, 'hidden', { configurable: true, value: state === 'hidden' });
  await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
};
/** What a phone does when the app is put away or closed: the document goes hidden, then pagehide. */
const hide = async (): Promise<void> => {
  await visibility('hidden');
  await act(async () => void window.dispatchEvent(new Event('pagehide')));
};
const show = (): Promise<void> => visibility('visible');

/** What one opening of the app is told to pay, the sittings alone. */
function app(): { earn: (earning: Earning) => Promise<void>; sittings: () => Extract<Earning, { kind: 'sitting' }>[] } {
  const said: Earning[] = [];
  return {
    earn: async (earning) => void said.push(earning),
    sittings: () => said.filter((e): e is Extract<Earning, { kind: 'sitting' }> => e.kind === 'sitting'),
  };
}
const settle = (): Promise<void> => act(async () => void (await new Promise((done) => setTimeout(done, 20))));

interface Screen {
  name: string;
  open: (earn: (earning: Earning) => Promise<void>) => Promise<void>;
  /** The app opened anew on this screen, when that is not `open`. */
  reopen?: (earn: (earning: Earning) => Promise<void>) => Promise<void>;
  /** One first asking answered. */
  answer: (n: number) => Promise<void>;
  /** Ends the sitting as a child does, after `answered` answers. */
  finish: (answered: number) => Promise<void>;
  /** How many answers the finished sitting holds. */
  held: (answered: number) => number;
}

const openTable = async (mode: TimesTablesMode, earn: (earning: Earning) => Promise<void>): Promise<void> => {
  holdPlace({ mode, table: TABLE });
  render(createElement(TimesTables, { profileId: ID, earn, speak: async () => undefined }));
  await settle();
};

const drillRow = async (row: number, digits: string): Promise<void> => {
  await click(within(screen.getByTestId(`row-${TABLE} × ${row}`)).getByRole('button'));
  const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
  for (const digit of digits) fireEvent.click(within(pad).getByText(digit, { selector: 'button' }));
  await click(within(pad).getByText('Check', { selector: 'button' }));
};

const fillRow = async (row: number): Promise<void> => {
  await click(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: String(TABLE * row) })[0]!);
  await click(within(screen.getByTestId(`row-${TABLE} × ${row}`)).getByRole('button'));
};

const SCREENS: Screen[] = [
  {
    name: 'Math',
    open: async (earn) => {
      render(createElement(MathsWorld, { profileId: ID, earn, forms: ['type'], speak: async () => undefined }));
      await screen.findByRole('button', { name: 'Not sure' });
    },
    answer: async (n) => {
      if (n > 0) await tap('Next');
      await click(await screen.findByRole('button', { name: 'Not sure' }));
      await screen.findByRole('button', { name: 'Next' });
    },
    // Math's sitting with no round to end is said when Math is left
    finish: async () => cleanup(),
    held: (answered) => answered,
  },
  {
    name: 'Drill',
    open: (earn) => openTable('drill', earn),
    answer: (n) => drillRow(n, String(TABLE * n)),
    finish: async (answered) => {
      for (let row = answered; row <= 12; row += 1) await drillRow(row, String(TABLE * row));
    },
    held: () => 13,
  },
  {
    name: 'Fill',
    open: (earn) => openTable('fill', earn),
    answer: (n) => fillRow(n + 1),
    finish: () => tap(/Show me/),
    held: () => 13,
  },
  {
    name: 'Time me',
    open: async (earn) => {
      await openTable('time', earn);
      await tap('Go');
    },
    // a row he missed closes Time me on the table until it is mended, so the screen comes back on its list
    reopen: (earn) => openTable('time', earn),
    answer: async (n) => {
      if (n > 0) await tap('Next');
      await tap('Not sure');
    },
    // the third miss puts the clock away, which ends the round
    finish: async (answered) => {
      for (let n = answered; n < 3; n += 1) {
        await tap('Next');
        await tap('Not sure');
      }
      await tap('Next');
    },
    held: () => 3,
  },
];

describe.each(SCREENS)('$name', ({ open, reopen = open, answer, finish, held }) => {
  it('AC1: answered, hidden with nothing unmounted, and opened anew: the sitting is paid exactly once', async () => {
    const first = app();
    await open(first.earn);
    await answer(0);
    await answer(1);
    await hide();
    expect(first.sittings()).toEqual([]);

    const second = app();
    await reopen(second.earn);
    await waitFor(() => expect(second.sittings()).toHaveLength(1));
    expect(second.sittings()[0]).toMatchObject({ subject: 'maths', answered: 2 });

    // neither the old screen coming back, nor its going, nor a third opening pays it again
    await show();
    cleanup();
    clearPlace();
    const third = app();
    render(createElement(TimesTables, { profileId: ID, earn: third.earn }));
    await settle();
    expect([...first.sittings(), ...third.sittings()]).toEqual([]);
    expect(second.sittings()).toHaveLength(1);
  }, 40000);

  it('AC2: hidden and shown three times, then finished: one sitting with all the answers, and hiding pays nothing', async () => {
    const first = app();
    await open(first.earn);
    let answered = 0;
    for (let turn = 0; turn < 3; turn += 1) {
      // Time me's third miss ends its round, so it answers twice over the three turns
      if (answered < 2) {
        await answer(answered);
        answered += 1;
      }
      await hide();
      await settle();
      expect(first.sittings()).toEqual([]);
      await show();
    }
    await finish(answered);
    await settle();
    expect(first.sittings()).toHaveLength(1);
    expect(first.sittings()[0]).toMatchObject({ subject: 'maths', answered: held(answered) });

    cleanup();
    clearPlace();
    const second = app();
    await reopen(second.earn);
    await settle();
    expect(second.sittings()).toEqual([]);
    expect(first.sittings()).toHaveLength(1);
  }, 60000);

  it('AC3: with no answer nothing is kept and nothing is paid', async () => {
    const first = app();
    await open(first.earn);
    await hide();
    const second = app();
    await open(second.earn);
    await settle();
    expect(Object.keys(localStorage).filter((key) => key.startsWith('sf-maths-sittings'))).toEqual([]);
    cleanup();
    expect([...first.sittings(), ...second.sittings()]).toEqual([]);
  });
});

// The sweep: Learn is the fifth caller of endSitting, and its hidden page kept the meetings alone.
describe('Learn', () => {
  /** Walks the cards until `asks` of them have been met with "Show me". */
  const askTwo = async (): Promise<void> => {
    let asked = 0;
    for (let cards = 0; asked < 2; cards += 1) {
      if (cards > 30) throw new Error('no asking');
      if (screen.queryByTestId('do-card') === null) {
        await tap('My turn');
        await tap('Flip');
        await tap('I got it');
      } else if (screen.queryByText('Tap it in.')) {
        const fact = within(screen.getByTestId('do-card')).getByText(/ = /).textContent!.replace(/ = .*$/, '');
        const product = String(fact.split(' × ').map(Number).reduce((a, b) => a * b, 1));
        for (const digit of product) await click(within(screen.getByRole('group', { name: 'Number pad' })).getByRole('button', { name: digit }));
      } else {
        await tap('Show me');
        asked += 1;
      }
    }
  };

  it('answered, hidden with nothing unmounted, and opened anew: the sitting is paid exactly once', async () => {
    const first = app();
    await openTable('learn', first.earn);
    await askTwo();
    await hide();
    expect(first.sittings()).toEqual([]);

    const second = app();
    await openTable('learn', second.earn);
    await waitFor(() => expect(second.sittings()).toHaveLength(1));
    expect(second.sittings()[0]).toMatchObject({ subject: 'maths', answered: 2 });

    await show();
    cleanup();
    await settle();
    expect(first.sittings()).toEqual([]);
    expect(second.sittings()).toHaveLength(1);
  });
});

describe('the kept copy', () => {
  it('is left out of the child backup: restored, it would be paid twice', async () => {
    await db.delete();
    await db.open();
    await db.profiles.add({ id: ID, name: 'Sam', avatar: '', gradeLevel: 3, themeId: 'dragon-forge', settings: {}, createdAt: new Date(), lastActiveAt: new Date() } as never);
    await openTable('drill', app().earn);
    await drillRow(1, '4');
    await hide();
    const values = (await exportProfile(ID)).localValues ?? {};
    expect(Object.keys(values)).toContain(`sf-maths-keep:${ID}`);
    expect(Object.keys(values).filter((key) => key.startsWith('sf-maths-sittings'))).toEqual([]);
  });
});
