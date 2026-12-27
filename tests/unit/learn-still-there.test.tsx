// tests/unit/learn-still-there.test.tsx: the next day Learn asks first, cold (mw-r3lxnc9.17; docs/make-it-stick.md, screens 5 and 6, decision 5). The facts that were in for today at an earlier
// sitting are asked before anything of them is shown, after one fact he knows well and with a known fact between each; one still there lights its row and earns a coin once, one that slipped
// is mended and taught again. What Drill, Math or Time me saw since settles a check, so that he is not asked twice.
import 'fake-indexeddb/auto';
import { nextReview } from 'learn-kit/graph';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { db } from '../../src/data/db';
import { coinTransactionRepo } from '../../src/data/repositories/coin-transaction-repo';
import { factLevel } from '../../src/learn/maths';
import type { Meeting, Meets } from '../../src/learn/table-family';
import { earn as payReward } from '../../src/rewards/earn';
import type { Earning } from '../../src/rewards';
import { memoryFactStore, type FactsKept, type FactStore } from '../../src/worlds/maths/fact-store';
import { memoryKeep, type MathsKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { memoryMeetStore, type MeetStore } from '../../src/worlds/maths/meet-store';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { clearPlace } from '../../src/worlds/maths/times-tables-place';

const HOUR = 3_600_000;
/** 07:00 on the morning after. */
const MORNING = Date.UTC(2026, 11, 24, 7);
/** 19:00 the evening before. */
const YESTERDAY = MORNING - 12 * HOUR;
const INTRO = "Yesterday's facts. Are they still there?";
const SLIPPED = 'It slipped. Here it is.';
const PROFILE = 'kestrel-child';

const YES = [true, true, true, true, true];
/** ×3 open with ×1 and ×2 solid; the facts taught before are nearly. */
const keptWith = (rows: Record<string, 'nearly' | 'known'> = { '4': 'nearly', '6': 'nearly' }): MathsKept => ({
  placement: null,
  tries: {},
  tables: [1, 2, 3],
  tableTries: { '1': YES, '2': YES },
  tablePath: { '3': { rows } },
});
/** Sure known facts, at know it, answered long ago. */
const KNOWN = ['2x8', '1x9', '2x9'];
const knownRecords = (keys: readonly string[] = KNOWN): FactsKept['facts'] =>
  Object.fromEntries(keys.map((fact, i) => [fact, { last: [true], review: nextReview(undefined, true, MORNING - 30 * 24 * HOUR + i) }]));

const meeting = (over: Partial<Meeting> = {}): Meeting => ({ at: YESTERDAY, way: 'coins', asks: 3, misses: 0, in: true, ...over });
const meetsOf = (all: Record<string, Partial<Meeting>>): Meets => ({
  atOnce: 2,
  sittings: [YESTERDAY],
  facts: Object.fromEntries(Object.entries(all).map(([fact, over]) => [fact, { meetings: [meeting(over)], before: 0 }])),
});

let said: string[];
let paid: Earning[];
let keep: MathsKeep;
let facts: FactStore;
let meets: MeetStore;
const speak = async (line: string): Promise<void> => void said.push(line);

const stored = async (fact: string): Promise<readonly Meeting[]> => (await meets.load()).facts[fact]!.meetings;
const rows = async (): Promise<Record<string, string>> => (await keep.load()).tablePath?.['3']?.rows ?? {};
const times = (line: string): number => said.filter((one) => one === line).length;

const tap = async (name: string): Promise<void> => {
  await act(async () => void fireEvent.click(screen.getByRole('button', { name })));
};
/** Learn on ×3, from the list. */
const openLearn = async (): Promise<void> => {
  await screen.findByRole('button', { name: 'Learn the ×3 table' });
  await tap('Learn the ×3 table');
};
const show = async (earn: (earning: Earning) => Promise<unknown> = async (earning) => void paid.push(earning)): Promise<void> => {
  render(<TimesTables keep={keep} facts={facts} meets={meets} speak={speak} earn={earn} />);
  await openLearn();
};
/** What is kept before Learn is opened. */
const before = (taught: Meets, records: FactsKept['facts'] = knownRecords(), kept: MathsKept = keptWith()): void => {
  keep = memoryKeep(kept);
  facts = memoryFactStore({ facts: records, times: {} });
  meets = memoryMeetStore(taught);
};
const TWO = (): Meets => meetsOf({ '3x4': {}, '3x6': {} });

const onThePad = (): boolean => screen.queryByTestId('do-card') !== null;
const isMend = (): boolean => screen.queryByText('Tap it in.') !== null;
const factOn = (): string => {
  const flip = screen.queryByTestId('learn-fact');
  const text = flip ? flip.textContent : within(screen.getByTestId('do-card')).getByText(/ = /).textContent;
  return (text ?? '').replace(/ = .*$/, '');
};
const answerTo = (fact: string): string => String(fact.split(' × ').map(Number).reduce((a, b) => a * b, 1));
const typeIn = async (digits: string): Promise<void> => {
  for (const name of digits) await act(async () => void fireEvent.click(within(screen.getByRole('group', { name: 'Number pad' })).getByRole('button', { name })));
};
/** A right answer on the pad, seen on the card: the card is held so that a tap on it moves on at once. */
const answerRight = async (): Promise<HTMLElement> => {
  const drawn = screen.getByTestId('do-card');
  await typeIn(answerTo(factOn()));
  await tap('Check');
  return drawn;
};
const moveOn = async (drawn: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(drawn));
};
const rightOnThePad = async (): Promise<void> => moveOn(await answerRight());
const isOver = (): boolean => screen.queryByTestId('learn-over') !== null;
/** Gets whatever card is on the screen right. */
const getIt = async (): Promise<void> => {
  if (isMend()) return typeIn(answerTo(factOn()));
  if (onThePad()) return rightOnThePad();
  if (screen.queryByRole('button', { name: 'My turn' })) await tap('My turn');
  if (screen.queryByRole('button', { name: 'Flip' })) await tap('Flip');
  await tap('I got it');
};

interface Seen {
  kind: 'ask' | 'mend' | 'look';
  fact: string;
  /** Under the heading of the check. */
  check: boolean;
}
const seen = (): Seen => ({
  kind: onThePad() ? (isMend() ? 'mend' : 'ask') : 'look',
  fact: factOn(),
  check: screen.queryByTestId('check-line') !== null,
});
/** Plays to the end of the sitting; `misses` says which askings are met with "Show me". */
const play = async (misses: (card: Seen) => boolean = () => false): Promise<Seen[]> => {
  const shown: Seen[] = [];
  while (!isOver()) {
    if (shown.length > 60) throw new Error('no end');
    const card = seen();
    shown.push(card);
    if (card.kind === 'ask' && misses(card)) await tap('Show me');
    else await getIt();
  }
  return shown;
};
const checksOf = (shown: Seen[]): string[] => shown.filter((card) => card.check && card.kind === 'ask').map((card) => card.fact);
const looksOf = (shown: Seen[]): string[] => shown.filter((card) => card.kind === 'look').map((card) => card.fact);

beforeEach(async () => {
  cleanup();
  clearPlace();
  await new Promise((done) => setTimeout(done, 0));
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(MORNING);
  said = [];
  paid = [];
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('AC1: the next day Learn asks first', () => {
  it('opens on a fact he knows, then asks yesterday’s facts, said once, with a known fact between', async () => {
    before(TWO());
    await show();

    expect(seen()).toMatchObject({ kind: 'ask', check: false });
    expect(KNOWN.map((key) => key.replace('x', ' × '))).toContain(factOn());
    expect(screen.queryByText("Yesterday's facts")).toBeNull();
    expect(times(INTRO)).toBe(0);
    await rightOnThePad();

    expect(screen.getByRole('heading', { name: "Yesterday's facts" })).toBeInTheDocument();
    expect(factOn()).toBe('3 × 4');
    expect(times(INTRO)).toBe(1);
    await rightOnThePad();

    expect(seen()).toMatchObject({ kind: 'ask', check: false });
    expect(['3 × 4', '3 × 6']).not.toContain(factOn());
    await rightOnThePad();

    expect(seen()).toMatchObject({ kind: 'ask', check: true, fact: '3 × 6' });
    await rightOnThePad();
    await play();
    expect(times(INTRO)).toBe(1);
  });

  it('says "Last time’s facts" when the sitting was more than a day ago', async () => {
    before(meetsOf({ '3x4': { at: YESTERDAY - 2 * 24 * HOUR } }));
    await show();
    await rightOnThePad();
    expect(screen.getByRole('heading', { name: "Last time's facts" })).toBeInTheDocument();
    expect(times("Last time's facts. Are they still there?")).toBe(1);
  });

  it('asks this table’s facts before another’s', async () => {
    before(meetsOf({ '4x7': { at: YESTERDAY - HOUR }, '3x4': {} }));
    await show();
    expect(checksOf(await play())).toEqual(['3 × 4', '4 × 7']);
  });

  it('asks the check when there is nothing left to teach, and ends on what was still there', async () => {
    const all = Object.fromEntries(Array.from({ length: 13 }, (_, row) => [String(row), 'known' as const]));
    before(TWO(), knownRecords(), keptWith(all));
    await show();
    const shown = await play();
    expect(checksOf(shown)).toEqual(['3 × 4', '3 × 6']);
    expect(looksOf(shown)).toEqual([]);
    const over = screen.getByTestId('learn-over');
    expect(over).toHaveTextContent('2 are still there.');
    expect(over).not.toHaveTextContent('You worked on');
  });

  it('shows no way to the whole table and no dots while it checks', async () => {
    before(TWO());
    await show();
    expect(screen.queryByRole('button', { name: 'See the whole table' })).toBeNull();
    expect(screen.queryAllByTestId('learn-dot')).toHaveLength(0);
  });
});

describe('AC2: one still there', () => {
  it('says "Still there!", is at know it, its row known, its meeting held, and pays one coin once', async () => {
    await db.delete();
    await db.open();
    const real = (earning: Earning) => payReward({ bus: { emit: () => undefined, on: () => () => undefined } as never, themeOf: async () => 'dragon-forge' }, PROFILE, earning, Date.now());
    const heldRows = async () => (await coinTransactionRepo.getByProfileId(PROFILE)).filter((row) => row.source === 'maths:times:3x4:held');

    before(TWO());
    await show(real);
    await rightOnThePad();
    const drawn = await answerRight();
    expect(within(drawn).getByText('Still there!')).toBeInTheDocument();
    await waitFor(() => expect(said).toContain('Still there!'));
    await moveOn(drawn);

    await waitFor(async () => expect(await heldRows()).toHaveLength(1));
    expect((await heldRows())[0].amount).toBe(1);
    const record = (await facts.load()).facts['3x4'];
    expect(factLevel(record)).toBe('know-it');
    expect((await rows())['4']).toBe('known');
    expect((await stored('3x4'))[0].next).toBe('held');

    // taught again (say) and asked again a later day: still there, and no second coin
    cleanup();
    vi.setSystemTime(MORNING + 48 * HOUR);
    meets = memoryMeetStore(meetsOf({ '3x4': { at: MORNING + 24 * HOUR } }));
    const sent: Earning[] = [];
    await show(async (earning) => {
      sent.push(earning);
      await real(earning);
    });
    await rightOnThePad();
    await rightOnThePad();
    await waitFor(() => expect(sent.some((earning) => earning.kind === 'step')).toBe(true));
    await waitFor(async () => expect((await stored('3x4'))[0].next).toBe('held'));
    await new Promise((done) => setTimeout(done, 20));
    expect(await heldRows()).toHaveLength(1);
  });

  it('pays beside what a right answer pays, and the end counts what is still there', async () => {
    before(TWO());
    await show();
    await play();
    await waitFor(() => expect(paid.some((earning) => earning.kind === 'sitting')).toBe(true));
    expect(paid.filter((earning) => earning.kind === 'step').map((earning) => (earning as { once: string }).once)).toEqual(['maths:times:3x4:held', 'maths:times:3x6:held']);
    // the two checks are each a right of their own, as any cold answer is
    expect(paid.filter((earning) => earning.kind === 'right').length).toBeGreaterThanOrEqual(4);
    const over = screen.getByTestId('learn-over');
    expect(over.textContent).toMatch(/^2 are still there\./);
    expect(over).not.toHaveTextContent('came back');
    expect(said).toContain('2 are still there.');
  });
});

describe('AC3: one that slipped', () => {
  const missThe34 = (card: Seen): boolean => card.check && card.fact === '3 × 4';

  it('says so, draws the mend, leaves the meeting lost and no record, and is taught in this sitting', async () => {
    before(TWO());
    await show();
    await rightOnThePad();
    const words = (): void => expect(document.body.textContent).not.toMatch(/not yet|\btest/i);
    words();
    await tap('Show me');
    expect(screen.getByText(SLIPPED)).toBeInTheDocument();
    expect(screen.getByText('Tap it in.')).toBeInTheDocument();
    await waitFor(() => expect(said).toContain(SLIPPED));
    words();
    await waitFor(async () => expect((await stored('3x4'))[0].next).toBe('lost'));

    await typeIn('12');
    const shown = await play();
    expect(looksOf(shown)).toHaveLength(2);
    expect(looksOf(shown)).toContain('3 × 4');
    expect((await stored('3x4'))[0].next).toBe('lost');
    expect((await facts.load()).facts).not.toHaveProperty('3x4');
    expect((await rows())['4']).toBe('nearly');
    expect(paid.filter((earning) => earning.kind === 'step').map((earning) => (earning as { once: string }).once)).toEqual(['maths:times:3x6:held']);
    expect(screen.getByTestId('learn-over').textContent).toMatch(/^1 is still there\. 1 came back today\./);
  });

  it('is written as a recalled miss when his record holds a right for it', async () => {
    before(TWO(), { ...knownRecords(), '3x4': { last: [true], review: nextReview(undefined, true, YESTERDAY - 40 * 24 * HOUR) } });
    await show();
    await play(missThe34);
    await waitFor(async () => expect((await facts.load()).facts['3x4']!.last).toEqual([true, false]));
  });

  it('writes nothing of it to his record when he was worn out', async () => {
    // every fact he is asked as a known one is one his record holds, ×0's to ×2's of the table too
    const records = { ...knownRecords(), ...knownRecords(['0x3', '1x3', '2x3', '3x4']) };
    before(TWO(), records);
    await show();
    // every asking missed: the fact he knows first, then the check, then the next fact he knows: two sure ones running end it
    const shown = await play(() => true);
    expect(shown.map((card) => card.kind)).toEqual(['ask', 'mend', 'ask', 'mend', 'ask', 'mend']);
    expect(screen.getByTestId('learn-over')).toHaveTextContent('Good work. That is enough for now.');
    expect(screen.getByTestId('learn-over').textContent).not.toMatch(/still there|came back/);
    await waitFor(() => expect(paid.some((earning) => earning.kind === 'sitting')).toBe(true));
    expect((await facts.load()).facts).toEqual(records);
  });
});

describe('AC4: who is asked', () => {
  const noCheck = (): void => {
    expect(screen.queryByTestId('check-line')).toBeNull();
    expect(times(INTRO)).toBe(0);
  };

  it('asks no check when Learn is opened again the same evening', async () => {
    vi.setSystemTime(YESTERDAY + HOUR);
    before(TWO());
    await show();
    noCheck();
    const shown = await play();
    expect(shown.filter((card) => card.check)).toEqual([]);
  });

  it('asks no check for a fact answered right in a full Drill round that morning, and holds its meeting', async () => {
    before(meetsOf({ '3x4': {} }));
    render(<TimesTables keep={keep} facts={facts} meets={meets} speak={speak} />);
    await screen.findByRole('button', { name: 'Drill the ×3 table' });
    await tap('Drill the ×3 table');
    for (let row = 0; row <= 12; row += 1) {
      await act(async () => void fireEvent.click(within(screen.getByTestId(`row-3 × ${row}`)).getByRole('button')));
      const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
      for (const digit of String(3 * row)) fireEvent.click(within(pad).getByText(digit, { selector: 'button' }));
      await act(async () => void fireEvent.click(within(pad).getByRole('button', { name: 'Check' })));
    }
    await waitFor(async () => expect((await facts.load()).facts['3x4']?.last).toEqual([true]));
    await tap('Go back');
    await openLearn();
    noCheck();
    await waitFor(async () => expect((await stored('3x4'))[0].next).toBe('held'));
  });

  it('asks three of five owed', async () => {
    before(meetsOf({ '3x4': {}, '3x6': {}, '3x7': {}, '3x8': {}, '3x9': {} }), knownRecords(), keptWith({ '4': 'nearly', '6': 'nearly', '7': 'nearly', '8': 'nearly', '9': 'nearly' }));
    await show();
    expect(checksOf(await play())).toEqual(['3 × 4', '3 × 6', '3 × 7']);
    const kept = await meets.load();
    expect(kept.facts['3x8']!.meetings[0].next).toBeUndefined();
    expect(kept.facts['3x9']!.meetings[0].next).toBeUndefined();
  });

  it('does not ask a fact put down yesterday, and teaches it', async () => {
    before(meetsOf({ '3x4': { in: false, down: true, misses: 3 } }));
    await show();
    noCheck();
    const shown = await play();
    expect(shown.filter((card) => card.check)).toEqual([]);
    expect(looksOf(shown)).toContain('3 × 4');
  });

  it('keeps a right check when he leaves in the middle of them', async () => {
    before(TWO());
    await show();
    await rightOnThePad();
    await rightOnThePad();
    await tap('Go back');
    await waitFor(async () => expect((await stored('3x4'))[0].next).toBe('held'));
    expect((await stored('3x6'))[0].next).toBeUndefined();
    await waitFor(() => expect(paid.some((earning) => earning.kind === 'sitting')).toBe(true));
  });
});

describe('the owed check is found at the top of the list (mw-r3lxnc9.49)', () => {
  const line = (): HTMLElement | null => screen.queryByRole('button', { name: /^Still there\?/ });
  const list = async (): Promise<void> => {
    render(<TimesTables keep={keep} facts={facts} meets={meets} speak={speak} />);
    await screen.findByRole('button', { name: 'Learn the ×7 table' });
  };
  const seven = (): MathsKept => ({
    placement: null,
    tries: {},
    tables: [1, 2, 3, 4, 5, 6, 7],
    tableTries: { '1': YES, '2': YES, '3': YES, '4': YES, '5': YES, '6': YES },
    tablePath: { '7': { rows: { '8': 'nearly' } } },
  });

  it('draws a later table’s check once, before the first table’s row, and a tap opens that table’s Learn', async () => {
    before(meetsOf({ '7x8': {} }), knownRecords(), seven());
    await list();

    const button = await screen.findByRole('button', { name: 'Still there? on the ×7 table' });
    expect(button).toHaveTextContent('Still there?');
    expect(screen.getAllByRole('button', { name: /^Still there\?/ })).toHaveLength(1);
    const [first] = screen.getAllByTestId(/^table-\d+$/);
    expect(button.compareDocumentPosition(first!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId('still-there-line')).toHaveTextContent('×7');

    await tap('Still there? on the ×7 table');
    expect(screen.getByRole('heading', { name: 'The 7 times table' })).toBeInTheDocument();
  });

  it('draws no such line when no check is owed', async () => {
    before(meetsOf({}), knownRecords(), seven());
    await list();
    await act(async () => void (await new Promise((done) => setTimeout(done, 0))));
    expect(line()).toBeNull();
    expect(screen.queryByTestId('still-there-line')).toBeNull();
  });
});
