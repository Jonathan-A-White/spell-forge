// tests/unit/learn-do-card.test.tsx: the Do card as a piece (mw-r3lxnc9.10; docs/make-it-stick.md, "The screens", 3 and 4, and decision 10): a pad of ten digits on which he taps the answer and the
// phone checks, "Show me" when he has no idea, and the mend, where the fact is in sight and he taps it in. The speech is voice-kit's honest fake; what is passed to `speak` is recorded on the way.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { stop } from 'voice-kit/speech';
import { installSpeech, type SpeechFake } from 'voice-kit/testing/speech';
import { sayWord } from '../../src/audio/speech';
import { DURATION } from '../../src/look/motion';
import { TIMES, type MathsFamily } from '../../src/learn/maths';
import { LearnDoCard } from '../../src/worlds/maths/learn-do-card';
import { askLine, mendFact, mendSaid, yesLine } from '../../src/worlds/maths/learn-do-words.ts';

/** The made-up family of learn-cards.test.tsx: table t, row r is written (t + r) − t = r. No picture. */
const TAKE: MathsFamily = {
  ...TIMES,
  id: 'take',
  sign: '−',
  code: 'm',
  tables: [0, 1, 2, 3],
  rows: [0, 1, 2],
  order: [1, 2, 3],
  commutes: false,
  fact: (table, row) => ({ left: table + row, right: table, answer: row }),
  hint: () => 'Count back.',
  bites: [[0, 2]],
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

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

let speech: SpeechFake;
let said: string[];
let onDone: ReturnType<typeof vi.fn<(right: boolean) => void>>;
const speak = (line: string): Promise<void> => {
  said.push(line);
  return sayWord(line, 'en');
};

const move = async (ms: number): Promise<void> => void (await act(() => vi.advanceTimersByTimeAsync(ms)));
/** Long enough for any line of the card to be said to its end. */
const lineOver = (): Promise<void> => move(5000);
const heard = (): string => speech.spoken().join(' ');

const tap = async (...names: string[]): Promise<void> => {
  for (const name of names) await act(async () => void fireEvent.click(screen.getByRole('button', { name })));
};
const box = (): HTMLElement => screen.getByLabelText('Your answer');
const pad = (): HTMLElement => screen.getByRole('group', { name: 'Number pad' });
const padNames = (): string[] => within(pad()).getAllByRole('button').map((b) => b.textContent ?? '');

/** The page's text and every attribute in it, with the ten digit tiles taken out. */
const allButTheTiles = (): string => {
  const page = document.body.cloneNode(true) as HTMLElement;
  for (const button of page.querySelectorAll('button')) if (DIGITS.includes(button.textContent ?? '')) button.remove();
  const attributes = [...page.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => `${a.name}=${a.value}`));
  return [page.textContent, ...attributes].join(' ');
};

/** Each line drawn that is neither a button nor what he has tapped in the box, as the phone would say it. */
const linesDrawn = (): string[] => {
  const page = document.body.cloneNode(true) as HTMLElement;
  for (const el of page.querySelectorAll('button, output')) el.remove();
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const lines: string[] = [];
  while (walker.nextNode()) lines.push((walker.currentNode.textContent ?? '').trim());
  return lines.filter((line) => line !== '').map((line) => line.replace('×', 'times').replace('−', 'take away').replace(' = ?', '?').replace(' = ', ' is '));
};
const expectEveryLineSaid = (): void => {
  const lines = linesDrawn();
  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines) expect(said.join(' ')).toContain(line);
};

/** No word that blames him, no cross, no shake, no microphone. */
const expectNoBlame = (): void => {
  const everything = [document.body.textContent, document.body.innerHTML].join(' ');
  expect(everything).not.toMatch(/\b(wrong|no|oops|missed)\b/i);
  expect(everything).not.toMatch(/[✕✖✗✘❌]/);
  expect(everything).not.toMatch(/shake|danger|-red-|error/);
  expect(document.querySelector('[data-icon="mic"]')).toBeNull();
  expect(screen.queryByRole('button', { name: /mic|hold|talk|say your/i })).toBeNull();
};

const draw = (mode: 'ask' | 'mend', props: Partial<Parameters<typeof LearnDoCard>[0]> = {}) =>
  render(<LearnDoCard family={TIMES} table={3} row={4} mode={mode} known={false} speak={speak} onDone={onDone} {...props} />);

beforeEach(async () => {
  cleanup();
  vi.useFakeTimers();
  speech = installSpeech(window);
  await vi.advanceTimersByTimeAsync(60); // the phone lists its voices
  said = [];
  onDone = vi.fn<(right: boolean) => void>();
});
afterEach(() => {
  cleanup();
  act(() => stop());
  speech.uninstall();
  vi.useRealTimers();
});

describe('the words', () => {
  it('asks the fact as it is said, without its answer', () => {
    expect(askLine(TIMES, 3, 4)).toEqual({ shown: '3 × 4 = ?', said: '3 times 4?' });
    expect(askLine(TAKE, 2, 1)).toEqual({ shown: '3 − 2 = ?', said: '3 take away 2?' });
  });

  it('says yes with the whole fact, or only yes for one he knows', () => {
    expect(yesLine(TIMES, 3, 4, false)).toBe('Yes. 3 times 4 is 12.');
    expect(yesLine(TIMES, 3, 4, true)).toBe('Yes.');
  });

  it('mends with the fact and "Tap it in."', () => {
    expect(mendFact(TIMES, 3, 4)).toBe('3 × 4 = 12');
    expect(mendSaid(TIMES, 3, 4)).toBe('3 times 4 is 12. Tap it in.');
  });

  it('never gives the answer in the asking, whatever a family’s words are', () => {
    const odd: MathsFamily = { ...TIMES, words: { ...TIMES.words, said: (table, row) => `${table * row} is ${table} times ${row}` } };
    expect(askLine(odd, 3, 4).said).not.toMatch(/12/);
  });
});

describe('AC1: mode ask', () => {
  it('asks 3 × 4 with an empty box, and only the digit tiles show or name 12', async () => {
    draw('ask');
    await lineOver();
    expect(screen.getByText('3 × 4 = ?')).toBeInTheDocument();
    expect(box()).toBeEmptyDOMElement();
    expect(allButTheTiles()).not.toMatch(/12/);
    expect(said).toEqual(['3 times 4?']);
    expect(heard()).toBe('3 times 4?');
  });

  it('1, 2 and Check: a tick, "Yes. 3 times 4 is 12.", and onDone(true) when the line is over, with no Next', async () => {
    draw('ask');
    await lineOver();
    await tap('1', '2');
    expect(box()).toHaveTextContent(/^12$/);
    await tap('Check');
    expect(screen.getByTestId('do-tick')).toBeInTheDocument();
    expect(said.at(-1)).toBe('Yes. 3 times 4 is 12.');
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /next/i })).toBeNull();
    await lineOver();
    expect(heard()).toContain('3 times 4 is 12.');
    expect(onDone.mock.calls).toEqual([[true]]);
  });

  it('a tap moves on at once, and the line’s end does not move on twice', async () => {
    draw('ask');
    await tap('1', '2', 'Check');
    await tap('7');
    expect(onDone.mock.calls).toEqual([[true]]);
    expect(box()).toHaveTextContent(/^12$/);
    await tap('Say it again');
    await lineOver();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('a tap on the card itself moves on too', async () => {
    draw('ask');
    await tap('1', '2', 'Check');
    await act(async () => void fireEvent.click(screen.getByTestId('do-card')));
    expect(onDone.mock.calls).toEqual([[true]]);
  });

  it('1, 3 and Check: onDone(false), and nothing else is drawn or said', async () => {
    draw('ask');
    await lineOver();
    await tap('1', '3', 'Check');
    await lineOver();
    expect(onDone.mock.calls).toEqual([[false]]);
    expect(screen.queryByTestId('do-tick')).toBeNull();
    expect(said).toEqual(['3 times 4?']);
    expect(allButTheTiles()).not.toMatch(/12/);
    await tap('Check');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('for a fact he knows only "Yes." is said', async () => {
    draw('ask', { known: true });
    await tap('1', '2', 'Check');
    expect(said.at(-1)).toBe('Yes.');
    expect(said.join(' ')).not.toContain('is 12');
    await lineOver();
    expect(onDone.mock.calls).toEqual([[true]]);
  });

  it('with a speak that never resolves a tap still moves on', async () => {
    draw('ask', { speak: () => new Promise<void>(() => undefined) });
    await tap('1', '2', 'Check');
    await lineOver();
    expect(onDone).not.toHaveBeenCalled();
    await tap('1');
    expect(onDone.mock.calls).toEqual([[true]]);
  });

  it('mw-r3lxnc9.11: with a speak that resolves at once, the tick and "Yes." stay up for a second before it moves on by itself', async () => {
    draw('ask', { speak: async () => undefined });
    await tap('1', '2', 'Check');
    await move(DURATION.second - 1);
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByTestId('do-tick')).toBeInTheDocument();
    expect(screen.getByText('Yes. 3 times 4 is 12.')).toBeInTheDocument();
    await move(1);
    expect(onDone.mock.calls).toEqual([[true]]);
  });

  it('mw-r3lxnc9.11: within that second a tap moves on sooner, and the second’s end does not move on twice', async () => {
    draw('ask', { speak: async () => undefined });
    await tap('1', '2', 'Check');
    await tap('1');
    expect(onDone.mock.calls).toEqual([[true]]);
    await lineOver();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('a card taken away before its line is over does not move on', async () => {
    const { unmount } = draw('ask');
    await tap('1', '2', 'Check');
    unmount();
    await lineOver();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('a new fact in the same place starts a new card', async () => {
    const card = (row: number) => <LearnDoCard family={TIMES} table={3} row={row} mode="ask" known={false} speak={speak} onDone={onDone} />;
    const { rerender } = render(card(4));
    await tap('1', '2', 'Check');
    rerender(card(5));
    expect(screen.getByText('3 × 5 = ?')).toBeInTheDocument();
    expect(box()).toBeEmptyDOMElement();
    expect(screen.queryByTestId('do-tick')).toBeNull();
    expect(said.at(-1)).toBe('3 times 5?');
    await lineOver();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('is not said again when the parent draws it again with a new speak', async () => {
    const card = () => <LearnDoCard family={TIMES} table={3} row={4} mode="ask" known={false} speak={(line) => speak(line)} onDone={onDone} />;
    const { rerender } = render(card());
    rerender(card());
    expect(said).toEqual(['3 times 4?']);
  });
});

describe('AC2: mode mend', () => {
  it('shows 3 × 4 = 12 and "Tap it in.", and says both', async () => {
    draw('mend');
    await lineOver();
    expect(screen.getByText('3 × 4 = 12')).toBeInTheDocument();
    expect(screen.getByText('Tap it in.')).toBeInTheDocument();
    expect(said).toEqual(['3 times 4 is 12. Tap it in.']);
    expect(heard()).toBe('3 times 4 is 12. Tap it in.');
  });

  it('calls onDone(true) only when 12 is tapped in', async () => {
    draw('mend');
    await tap('1');
    expect(box()).toHaveTextContent(/^1$/);
    expect(onDone).not.toHaveBeenCalled();
    await tap('2');
    expect(box()).toHaveTextContent(/^12$/);
    expect(onDone.mock.calls).toEqual([[true]]);
    await tap('2');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('a wrong tap only clears the box', async () => {
    draw('mend');
    await tap('2');
    expect(box()).toBeEmptyDOMElement();
    await tap('1', '3');
    expect(box()).toBeEmptyDOMElement();
    await tap('1', 'Undo');
    expect(box()).toBeEmptyDOMElement();
    await tap('1', 'Check');
    expect(box()).toBeEmptyDOMElement();
    await tap('Check');
    expect(onDone).not.toHaveBeenCalled();
    expect(said).toEqual(['3 times 4 is 12. Tap it in.']);
    await tap('1', '2');
    expect(onDone.mock.calls).toEqual([[true]]);
  });
});

describe('AC3: the pad and what is never drawn', () => {
  it('with an empty box the button is "Show me" and calls onDone(false); with a digit it is "Check"', async () => {
    draw('ask');
    expect(padNames()).toEqual([...DIGITS, 'Undo', 'Show me']);
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
    await tap('5');
    expect(padNames()).toEqual([...DIGITS, 'Undo', 'Check']);
    await tap('Undo');
    expect(padNames()).toEqual([...DIGITS, 'Undo', 'Show me']);
    await tap('Show me');
    expect(onDone.mock.calls).toEqual([[false]]);
    await tap('Show me');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('every tile and button is at least the tap target', () => {
    draw('ask');
    for (const button of screen.getAllByRole('button')) expect(button.style.minHeight).toContain('var(--sf-tap-target-size)');
    for (const name of DIGITS) expect(screen.getByRole('button', { name }).style.minWidth).toContain('var(--sf-tap-target-size)');
  });

  it('mode ask: no blame, no cross, no shake, no microphone, and every line drawn was said', async () => {
    draw('ask');
    expectNoBlame();
    expectEveryLineSaid();
    await tap('1', '2', 'Check');
    expectNoBlame();
    expectEveryLineSaid();
    cleanup();
    said = [];
    draw('ask', { known: true });
    await tap('1', '2', 'Check');
    expectEveryLineSaid();
  });

  it('mode mend: the same', async () => {
    draw('mend');
    expect(padNames()).toEqual([...DIGITS, 'Undo', 'Check']);
    expectNoBlame();
    expectEveryLineSaid();
    await tap('3');
    expectNoBlame();
    expectEveryLineSaid();
  });

  it('the speaker says the card again', async () => {
    draw('ask');
    await lineOver();
    await tap('Say it again');
    expect(said).toEqual(['3 times 4?', '3 times 4?']);
    cleanup();
    said = [];
    draw('mend');
    await tap('Say it again');
    expect(said).toEqual(['3 times 4 is 12. Tap it in.', '3 times 4 is 12. Tap it in.']);
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe('AC4: a family that is not times', () => {
  it('asks, checks and mends in its own words with no error', async () => {
    const errors = vi.spyOn(console, 'error');
    draw('ask', { family: TAKE, table: 3, row: 2 });
    expect(screen.getByText('5 − 3 = ?')).toBeInTheDocument();
    expectEveryLineSaid();
    await tap('2', 'Check');
    await lineOver();
    expect(said).toEqual(['5 take away 3?', 'Yes. 5 take away 3 is 2.']);
    expect(onDone.mock.calls).toEqual([[true]]);
    cleanup();
    draw('mend', { family: TAKE, table: 3, row: 0 });
    expect(screen.getByText('3 − 3 = 0')).toBeInTheDocument();
    await tap('0');
    expect(onDone.mock.calls).toEqual([[true], [true]]);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
