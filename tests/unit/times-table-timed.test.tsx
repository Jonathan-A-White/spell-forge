// tests/unit/times-table-timed.test.tsx: Time me, the screen (mw-g2cslw4.72). The clock is turned by hand (the screen's `clock` prop) and the tick's short wait is Date-free fake
// setTimeout, so nothing here waits on a real clock and none of it is a timing test. A hidden page is `document.hidden` stubbed and a `visibilitychange` sent.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { DURATION } from '../../src/look/motion';
import { PATH_RULES, TIMED_RULES, factLevel, isStruggling } from '../../src/learn/maths';
import { TableTimed } from '../../src/worlds/maths/times-table-timed';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { holdPlace } from '../../src/worlds/maths/times-tables-place';
import { memoryFactStore, type FactStore, type FactsKept } from '../../src/worlds/maths/fact-store';
import { memoryKeep, type MathsKeep, type MathsKept } from '../../src/worlds/maths/maths-store';

const TABLE = 4;
const PROBLEM = /^\d+ × \d+ = \?$/;

let now = 0;
const clock = (): number => now;

const kept = (extra: Partial<MathsKept> = {}): MathsKept => ({ placement: null, tries: {}, tables: [TABLE], tableTries: { [String(TABLE)]: [true, true, true, true, true] }, ...extra });

/** Lets what the screen wrote settle: the stores are promises, and the tick's wait is a fake timer. */
const settle = async (ms = 0): Promise<void> => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(element));
};

/** The question on the screen: its text, the fact it asks (the other number) and its product. */
const question = (): { text: string; other: number; product: number } => {
  const text = screen.getByText(PROBLEM).textContent as string;
  const [a = 0, b = 0] = text.replace(' = ?', '').split(' × ').map(Number);
  return { text, other: a === TABLE ? b : a, product: a * b };
};

const pad = (): HTMLElement => screen.getByTestId('answer-zone').closest('form') as HTMLElement;

/** Gives an answer on the tiles and taps Check, `after` ms of the clock after the question. */
const give = async (digits: string, after: number): Promise<void> => {
  now += after;
  const form = pad();
  for (const digit of digits) fireEvent.click(within(form).getByText(digit, { selector: 'button' }));
  await click(within(form).getByText('Check', { selector: 'button' }));
};

/** The right answer, or a wrong one, `after` ms after the question was drawn. */
const answerRight = (after: number) => give(String(question().product), after);
const answerWrong = (after: number) => give(String(question().product + 1), after);

/** After a right answer the tick shows for a moment and the next question comes by itself; the clock runs on meanwhile (the tick is in no time). */
const throughTick = async (): Promise<void> => {
  now += 700;
  await settle(DURATION.quick + 50);
};

const nextTapped = async (): Promise<void> => {
  await click(screen.getByRole('button', { name: 'Next' }));
};

interface Setup {
  keep: MathsKeep;
  facts: FactStore;
}

const setup = (initial: Partial<MathsKept> = {}, facts?: FactsKept): Setup => ({ keep: memoryKeep(kept(initial)), facts: memoryFactStore(facts) });

const draw = async ({ keep, facts }: Setup, extra: Record<string, unknown> = {}): Promise<void> => {
  render(createElement(TableTimed, { table: TABLE, keep, facts, clock, seed: 7, ...extra }));
  await settle();
};

const go = async (): Promise<void> => {
  await click(screen.getByRole('button', { name: 'Go' }));
  await settle();
};

/** A whole round: `rights` tells each question, in order, how long a right answer takes, or null for a wrong one (read for a long time, as a nudge may be). */
const round = async (times: readonly (number | null)[]): Promise<void> => {
  for (const [i, took] of times.entries()) {
    if (took === null) {
      await answerWrong(3000);
      expect(screen.getByRole('status')).toHaveTextContent('Not yet.');
      now += 10000; // reading the nudge costs nothing
      await nextTapped();
    } else {
      await answerRight(took);
      if (i < times.length - 1) await throughTick();
    }
    await settle();
  }
  await settle(DURATION.quick + 50);
};

const hide = (hidden: boolean): void => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
};

beforeEach(() => {
  cleanup();
  now = 1000;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
  hide(false);
  Reflect.deleteProperty(document, 'hidden');
  cleanup();
});

const times = async (facts: FactStore) => (await facts.load()).times[String(TABLE)];

describe('Time me: the ready card', () => {
  it('times nothing before Go, and says what is coming', async () => {
    const spy = vi.fn(() => now);
    await draw(setup(), { clock: spy });
    expect(screen.getByText('13 questions. Right first, then fast.')).toBeInTheDocument();
    expect(screen.queryByText(PROBLEM)).toBeNull();
    expect(spy).not.toHaveBeenCalled();
    hide(true);
    hide(false);
    now += 60000;
    await settle(5000);
    expect(spy).not.toHaveBeenCalled();
  });

  it('shows his best when he has one', async () => {
    const best = { right: 13, of: 13, ms: 47000, at: 5 };
    await draw(setup({}, { facts: {}, times: { [String(TABLE)]: { best, runs: [best] } } }));
    expect(screen.getByText('Your best: 13 of 13 in 47 seconds.')).toBeInTheDocument();
  });

  it('shows the count as his best until a round has every answer right', async () => {
    const best = { right: 12, of: 13, ms: 30000, at: 5 };
    await draw(setup({}, { facts: {}, times: { [String(TABLE)]: { best, runs: [best] } } }));
    expect(screen.getByText('Your best: 12 of 13.')).toBeInTheDocument();
  });

  it('is spoken once, when the screen opens', async () => {
    const speak = vi.fn(async (text: string) => void text);
    await draw(setup(), { speak });
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak.mock.calls[0]?.[0]).toContain('13 questions. Right first, then fast.');
  });

  it('after Go asks a fact of the table, on the tiles, with no voice bar and no hint', async () => {
    await draw(setup());
    await go();
    const { text } = question();
    expect(text).toMatch(/4/);
    expect(screen.getByText('1 of 13')).toBeInTheDocument();
    expect(within(pad()).getByText('Check', { selector: 'button' })).toBeInTheDocument();
    expect(within(pad()).getByText('Not sure', { selector: 'button' })).toBeInTheDocument();
    expect(screen.queryByText('Hold to say it')).toBeNull();
    expect(screen.queryByRole('button', { name: /hint/i })).toBeNull();
  });
});

describe('Time me: a round', () => {
  it('of 13 right answers 3 seconds each ends on its time, and the tick and a nudge are in no time', async () => {
    const s = setup();
    await draw(s);
    await go();
    for (let i = 0; i < 13; i += 1) {
      await answerRight(3000);
      expect(screen.getByRole('status')).toHaveTextContent(/Right/);
      if (i < 12) await throughTick();
    }
    await settle(DURATION.quick + 50);
    expect(screen.getByText('All 13 right in 39 seconds.')).toBeInTheDocument();
    expect(screen.getByText('That is your time to beat.')).toBeInTheDocument();
    expect(screen.getByTestId('timed-result')).toHaveTextContent('13 of 13 · 39 seconds');
    const t = await times(s.facts);
    expect(t?.best).toMatchObject({ right: 13, of: 13, ms: 39000 });
  });

  it('asks each fact of the table once, and not the table in its order', async () => {
    await draw(setup());
    await go();
    const others: number[] = [];
    for (let i = 0; i < 13; i += 1) {
      others.push(question().other);
      await answerRight(1000);
      if (i < 12) await throughTick();
    }
    expect([...others].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(others).not.toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('a second, faster round says how many seconds faster, and its time is the new best', async () => {
    const s = setup();
    await draw(s);
    await go();
    await round(Array.from({ length: 13 }, () => 3000));
    expect(screen.getByText('All 13 right in 39 seconds.')).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Go again' }));
    await settle();
    await round(Array.from({ length: 13 }, () => 2000));
    expect(screen.getByTestId('timed-headline')).toHaveTextContent('26 seconds.');
    expect(screen.getByText('13 faster than your best.')).toBeInTheDocument();
    const t = await times(s.facts);
    expect(t?.best.ms).toBe(26000);
    expect(t?.runs.map((run) => run.ms)).toEqual([39000, 26000]);
    expect(screen.getByTestId('timed-last-five')).toHaveTextContent('39 · 26');
  });

  it('a slower all-right round says what the best is', async () => {
    const best = { right: 13, of: 13, ms: 30000, at: 5 };
    await draw(setup({}, { facts: {}, times: { [String(TABLE)]: { best, runs: [best] } } }));
    await go();
    await round(Array.from({ length: 13 }, () => 3000));
    expect(screen.getByText('All 13 right in 39 seconds.')).toBeInTheDocument();
    expect(screen.getByText('Your best is 30.')).toBeInTheDocument();
  });

  it('with a miss has the count as its headline and says to get all 13 first', async () => {
    const s = setup();
    await draw(s, { onDrillMissed: vi.fn() });
    await go();
    await round([3000, null, ...Array.from({ length: 11 }, () => 3000)]);
    expect(screen.getByTestId('timed-headline')).toHaveTextContent('12 of 13.');
    expect(screen.getByText('Get all 13 first. Then go for time.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Drill the ones I missed (1)' })).toBeInTheDocument();
    // the nudge's reading time is not in it: 13 answers of 3 seconds
    const t = await times(s.facts);
    expect(t?.runs[0]).toMatchObject({ right: 12, of: 13, ms: 39000 });
  });

  it('a miss shows Not yet, the nudge without the product, and waits for Next', async () => {
    await draw(setup());
    await go();
    const { product } = question();
    await answerWrong(3000);
    const note = screen.getByRole('status');
    expect(note).toHaveTextContent('Not yet.');
    expect(note.textContent).not.toContain(String(product));
    await settle(5000);
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Not yet.');
  });

  it('Not sure is a miss', async () => {
    await draw(setup());
    await go();
    now += 2000;
    await click(within(pad()).getByText('Not sure', { selector: 'button' }));
    expect(screen.getByRole('status')).toHaveTextContent('Not yet.');
  });

  it('the third miss ends the round with the clock put away, and writes no run', async () => {
    const s = setup();
    await draw(s, { onDrillMissed: vi.fn() });
    await go();
    await round([null, 3000, null, 3000, null]);
    expect(screen.getByText("Let's put the clock away for now. 3 to look at.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Drill the ones I missed (3)' })).toBeInTheDocument();
    expect(screen.queryByTestId('timed-result')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Go again' })).toBeNull();
    expect((await s.facts.load()).times).toEqual({});
  });

  it('hands the missed rows to Drill by their labels', async () => {
    const onDrillMissed = vi.fn();
    await draw(setup(), { onDrillMissed });
    await go();
    const missed: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const { text } = question();
      missed.push(text.replace(' = ?', ''));
      await answerWrong(1000);
      await nextTapped();
    }
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (3)' }));
    expect(onDrillMissed).toHaveBeenCalledTimes(1);
    const rows = onDrillMissed.mock.calls[0]?.[0] as string[];
    expect(rows).toHaveLength(3);
    // a row of Drill is the table first ('4 × 7'), whichever way round it was asked
    for (const row of rows) expect(row).toMatch(/^4 × \d+$/);
  });

  it('a hidden page while a question is up draws it again, and that wait is in no time', async () => {
    const s = setup();
    await draw(s);
    await go();
    const first = question();
    now += 9000;
    hide(true);
    now += 50000;
    hide(false);
    await settle();
    expect(question().text).toBe(first.text);
    expect(screen.getByText('1 of 13')).toBeInTheDocument();
    await answerRight(2000);
    await throughTick();
    await round(Array.from({ length: 12 }, () => 3000));
    expect((await times(s.facts))?.runs[0]?.ms).toBe(2000 + 12 * 3000);
  });

  it('an answer slower than the cap counts as the cap', async () => {
    const s = setup();
    await draw(s);
    await go();
    await answerRight(TIMED_RULES.cap + 5000);
    await throughTick();
    await round(Array.from({ length: 11 }, () => 1000));
    await answerRight(1000);
    await settle(DURATION.quick + 50);
    expect((await times(s.facts))?.runs[0]?.ms).toBe(TIMED_RULES.cap + 12 * 1000);
  });

  it('draws no running number while he thinks, and holds no timer', async () => {
    await draw(setup());
    await go();
    const before = document.body.textContent;
    now += 30000;
    await settle(30000);
    expect(document.body.textContent).toBe(before);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Time me: what it writes', () => {
  it('leaves the keep’s tableTries as they were after every kind of round', async () => {
    const tries = [true, false, true, true, false];
    for (const answers of [Array.from({ length: 13 }, () => 1000), [1000, null, ...Array.from({ length: 11 }, () => 1000)], [null, null, null]]) {
      cleanup();
      const s = setup({ tableTries: { [String(TABLE)]: tries } });
      await draw(s);
      await go();
      await round(answers);
      expect((await s.keep.load()).tableTries).toEqual({ [String(TABLE)]: tries });
    }
  });

  it('writes each answer’s row mark and fact', async () => {
    const s = setup();
    await draw(s);
    await go();
    const first = question();
    await answerRight(1500);
    await settle(DURATION.quick + 50);
    const second = question();
    await answerWrong(2500);
    await settle();
    const path = (await s.keep.load()).tablePath?.[String(TABLE)];
    expect(path?.rows?.[String(first.other)]).toBe('known');
    expect(path?.rows?.[String(second.other)]).toBe('missed');
    const records = (await s.facts.load()).facts;
    const key = (other: number): string => `${Math.min(TABLE, other)}x${Math.max(TABLE, other)}`;
    expect(records[key(first.other)]?.last).toEqual([true]);
    expect(records[key(first.other)]?.ms).toEqual([1500]);
    expect(records[key(second.other)]?.last).toEqual([false]);
  });

  it('a fact answered inside its fast time in two rounds running is fast', async () => {
    const s = setup();
    await draw(s);
    await go();
    await round(Array.from({ length: 13 }, () => 1000));
    for (let other = 0; other <= 12; other += 1) {
      const key = `${Math.min(TABLE, other)}x${Math.max(TABLE, other)}`;
      expect(factLevel((await s.facts.load()).facts[key])).toBe('know-it');
    }
    await click(screen.getByRole('button', { name: 'Go again' }));
    await settle();
    await round(Array.from({ length: 13 }, () => 1000));
    for (let other = 0; other <= 12; other += 1) {
      const key = `${Math.min(TABLE, other)}x${Math.max(TABLE, other)}`;
      expect(factLevel((await s.facts.load()).facts[key])).toBe('fast');
    }
  });
});

describe('Time me: the rules', () => {
  it('puts the clock away at the path’s struggling mark for a whole table', () => {
    expect(isStruggling(TIMED_RULES.awayAt, 13)).toBe(true);
    expect(isStruggling(TIMED_RULES.awayAt - 1, 13)).toBe(false);
    expect(TIMED_RULES.awayAt).toBe(PATH_RULES.struggling.piece);
  });
});

// mw-r3lxnc9.8: the clock put away leaves facts he was never asked, so the Drill of the missed rows holds no other row (none is shown right that he did not answer)
describe('Time me: the missed rows’ Drill, from the screen', () => {
  const drillRows = (): HTMLElement[] => within(screen.getByRole('list', { name: 'Drill the 4 times table' })).getAllByRole('listitem');
  const timeMe = async (): Promise<void> => {
    holdPlace({ mode: 'time', table: TABLE });
    const { keep, facts } = setup();
    render(createElement(TimesTables, { keep, facts, clock, speak: async () => undefined }));
    await settle();
    await go();
  };

  it('after the clock is put away it holds the missed rows alone', async () => {
    await timeMe();
    const missed: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      missed.push(`row-${TABLE} × ${question().other}`);
      await answerWrong(1000);
      await nextTapped();
      await settle();
    }
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (3)' }));
    expect(drillRows().map((row) => row.dataset.testid).sort()).toEqual(missed.sort());
    expect(drillRows().map((row) => row.dataset.state)).toEqual(['blank', 'blank', 'blank']);
  });

  it('after a whole round it shows the others right: he answered each in that round', async () => {
    await timeMe();
    await round([null, ...Array.from({ length: 12 }, () => 3000)]);
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (1)' }));
    expect(drillRows()).toHaveLength(13);
    expect(drillRows().filter((row) => row.dataset.state === 'right')).toHaveLength(12);
  });
});
