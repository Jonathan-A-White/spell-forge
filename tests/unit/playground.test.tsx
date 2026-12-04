// The playground screen (docs/times-tables-playground.md, Story 2): a modal dialog holding the fact, the words, the array board, the steppers,
// Turn it, Hear it and Done. It writes nothing and reports no screen. jsdom has no showModal and no layout: tests/support/dialog.ts stands in for
// the first, a stubbed getBoundingClientRect gives the board its place.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DURATION } from '../../src/look/motion';
import { Playground, type PlaygroundProps } from '../../src/worlds/maths/playground';
import { VIEW_HEIGHT, VIEW_WIDTH, boardPitch, pegCenter, type Fact } from '../../src/worlds/maths/playground/array-board';
import { cancel, installDialog } from '../support/dialog';

const reportScreen = vi.hoisted(() => vi.fn());
vi.mock('../../src/shell/report-screen', async (original) => ({ ...(await original<typeof import('../../src/shell/report-screen')>()), reportScreen }));

const PITCH = boardPitch(window.innerWidth, window.innerHeight);
let restoreDialog: () => void;

beforeEach(() => {
  restoreDialog = installDialog();
  reportScreen.mockClear();
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, top: 0, right: VIEW_WIDTH * PITCH, bottom: VIEW_HEIGHT * PITCH, width: VIEW_WIDTH * PITCH, height: VIEW_HEIGHT * PITCH, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect,
  );
});
afterEach(() => {
  cleanup();
  restoreDialog();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function open(fact: Fact = { rows: 2, cols: 4 }, extra: Partial<PlaygroundProps> = {}) {
  const onClose = vi.fn();
  const speak = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  const view = render(<Playground fact={fact} onClose={onClose} speak={speak} {...extra} />);
  const dialog = view.container.querySelector('dialog') as HTMLDialogElement;
  return { ...view, dialog, onClose, speak };
}

const factText = () => screen.getByTestId('playground-fact').textContent;
const wordsText = () => screen.getByTestId('playground-words').textContent;
const board = (root: ParentNode) => root.querySelector('svg') as SVGSVGElement;
const click = (name: string, times = 1) => {
  for (let i = 0; i < times; i += 1) fireEvent.click(screen.getByRole('button', { name }));
};
const touch = (el: Element, fact: Fact, type: 'pointerDown' | 'pointerMove' | 'pointerUp') =>
  fireEvent[type](el, { pointerId: 1, clientX: pegCenter(fact, PITCH).x, clientY: pegCenter(fact, PITCH).y, isPrimary: true });
const lessMotion = () => vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)', addEventListener: () => {}, removeEventListener: () => {} }));

describe('opened on 2 × 4', () => {
  it('is a dialog with the attribute role="dialog", named for the fact', () => {
    const { dialog } = open();
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(screen.getByRole('dialog', { name: /2 × 4/ })).toBe(dialog);
  });

  it('shows the fact with its product and the words that say the picture', () => {
    open();
    expect(factText()).toBe('2 × 4 = 8');
    expect(wordsText()).toBe('2 rows of 4');
    expect(screen.getByRole('img', { name: '2 rows of 4 dots, 8 in all' })).toBeTruthy();
  });

  it('has a header with Go back, the name and Hear it, and the steppers, Turn it and Done', () => {
    open();
    expect(screen.getByRole('heading', { name: 'Playground' })).toBeTruthy();
    for (const name of ['Go back', 'Hear it', 'Turn it', 'Done']) expect(screen.getByRole('button', { name })).toBeTruthy();
  });

  it('takes the words of its primary button from the host', () => {
    open({ rows: 2, cols: 4 }, { doneLabel: 'Back to Math' });
    expect(screen.getByRole('button', { name: 'Back to Math' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
  });

  it('closes the modal when it goes away', () => {
    const { dialog, unmount } = open();
    unmount();
    expect(dialog.hasAttribute('open')).toBe(false);
  });
});

describe('his own example, by drags on the board', () => {
  it('opened on 1 × 5: down a row reads 2 × 5 = 10, then left a dot reads 2 × 4 = 8', () => {
    const { container } = open({ rows: 1, cols: 5 });
    expect(factText()).toBe('1 × 5 = 5');
    expect(wordsText()).toBe('1 row of 5');
    const svg = board(container);
    touch(svg, { rows: 1, cols: 5 }, 'pointerDown');
    touch(svg, { rows: 2, cols: 5 }, 'pointerMove');
    expect(factText()).toBe('2 × 5 = 10');
    expect(wordsText()).toBe('2 rows of 5');
    touch(svg, { rows: 2, cols: 4 }, 'pointerMove');
    touch(svg, { rows: 2, cols: 4 }, 'pointerUp');
    expect(factText()).toBe('2 × 4 = 8');
    expect(wordsText()).toBe('2 rows of 4');
    expect(container.querySelectorAll('[data-peg][data-lit="true"]').length).toBe(8);
  });

  it('keeps the fact he came with as an outline once the picture is another', () => {
    const { container } = open({ rows: 1, cols: 5 });
    expect(container.querySelector('[data-outline]')?.getAttribute('data-on')).toBe('false');
    touch(board(container), { rows: 2, cols: 5 }, 'pointerDown');
    expect(container.querySelector('[data-outline]')?.getAttribute('data-on')).toBe('true');
  });

  it('says the fact in a polite line when the picture comes to rest, not on each snap', () => {
    const { container } = open({ rows: 1, cols: 5 });
    const live = screen.getByRole('status');
    expect(live.textContent).toContain('1 × 5 = 5');
    const svg = board(container);
    touch(svg, { rows: 1, cols: 5 }, 'pointerDown');
    touch(svg, { rows: 3, cols: 5 }, 'pointerMove');
    expect(live.textContent).toContain('1 × 5 = 5');
    touch(svg, { rows: 3, cols: 5 }, 'pointerUp');
    expect(live.textContent).toContain('3 × 5 = 15');
  });
});

describe('the steppers', () => {
  const STEPS = [
    { group: 'Rows', more: 'One more row', fewer: 'One row fewer', value: (f: Fact) => f.rows },
    { group: 'In a row', more: 'One more in each row', fewer: 'One fewer in each row', value: (f: Fact) => f.cols },
  ] as const;

  for (const step of STEPS) {
    it(`${step.group}: each button changes its number and the product, and has its label`, () => {
      open();
      const group = screen.getByRole('group', { name: step.group });
      const number = () => Number(within(group).getByTestId('stepper-value').textContent);
      const start = step.value({ rows: 2, cols: 4 });
      expect(number()).toBe(start);
      click(step.more);
      expect(number()).toBe(start + 1);
      expect(factText()).toBe(step.group === 'Rows' ? '3 × 4 = 12' : '2 × 5 = 10');
      click(step.fewer, 2);
      expect(number()).toBe(start - 1);
      expect(factText()).toBe(step.group === 'Rows' ? '1 × 4 = 4' : '2 × 3 = 6');
    });

    it(`${step.group}: is disabled at 0 and at 12`, () => {
      open();
      const fewer = screen.getByRole('button', { name: step.fewer }) as HTMLButtonElement;
      const more = screen.getByRole('button', { name: step.more }) as HTMLButtonElement;
      click(step.fewer, 12);
      expect(fewer.disabled).toBe(true);
      expect(more.disabled).toBe(false);
      expect(factText()).toBe(step.group === 'Rows' ? '0 × 4 = 0' : '2 × 0 = 0');
      click(step.more, 12);
      expect(more.disabled).toBe(true);
      expect(fewer.disabled).toBe(false);
      expect(factText()).toBe(step.group === 'Rows' ? '12 × 4 = 48' : '2 × 12 = 24');
    });
  }
});

describe('Turn it', () => {
  it('makes 4 × 2 = 8 and the words say it is still 8, until he moves the picture', () => {
    const { container } = open();
    click('Turn it');
    expect(factText()).toBe('4 × 2 = 8');
    expect(wordsText()).toBe('Turned. Still 8.');
    expect(container.querySelectorAll('[data-peg][data-lit="true"]').length).toBe(8);
    click('One more row');
    expect(wordsText()).toBe('5 rows of 2');
  });

  it('turned twice is the fact he began with', () => {
    open();
    click('Turn it', 2);
    expect(factText()).toBe('2 × 4 = 8');
  });
});

describe('Hear it', () => {
  it('Hear it and a tap on the fact each call speak with "2 times 4 is 8"', () => {
    const { speak } = open();
    click('Hear it');
    expect(speak).toHaveBeenLastCalledWith('2 times 4 is 8');
    fireEvent.click(screen.getByTestId('playground-fact'));
    expect(speak).toHaveBeenCalledTimes(2);
    expect(speak).toHaveBeenLastCalledWith('2 times 4 is 8');
  });

  it('says the fact the picture shows now, and only on his tap', () => {
    const { speak } = open();
    click('One more row');
    expect(speak).not.toHaveBeenCalled();
    click('Hear it');
    expect(speak).toHaveBeenCalledWith('3 times 4 is 12');
  });
});

describe('the words for each kind of picture', () => {
  it('no rows', () => {
    open();
    click('One row fewer', 2);
    expect(wordsText()).toBe('No rows. Nothing to count.');
  });
  it('empty rows', () => {
    open();
    click('One fewer in each row', 4);
    expect(wordsText()).toBe('2 empty rows. Nothing to count.');
  });
  it('1 row', () => {
    open();
    click('One row fewer');
    expect(wordsText()).toBe('1 row of 4');
  });
  it('a square', () => {
    open();
    click('One more row', 2);
    expect(wordsText()).toBe('4 rows of 4. A square.');
  });
});

describe('closing', () => {
  it('Done calls the close once', () => {
    const { onClose } = open();
    click('Done');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it('Go back calls the close once', () => {
    const { onClose } = open();
    click('Go back');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it("the dialog's cancel (Escape, the phone's Back) calls the close once and leaves the closing to the host", () => {
    const { dialog, onClose } = open();
    expect(cancel(dialog)).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog.hasAttribute('open')).toBe(true);
  });
  it('a close the browser makes by itself is asked of the host once, even after a cancel', () => {
    const { dialog, onClose } = open();
    cancel(dialog);
    dialog.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('the arrival on opening', () => {
  const styleText = (root: ParentNode) => [...root.querySelectorAll('style')].map((s) => s.textContent).join('');

  it('is CSS alone: delays by row, ended after a second at most', () => {
    vi.useFakeTimers();
    const { dialog } = open({ rows: 12, cols: 12 });
    expect(dialog.getAttribute('data-arrival')).toBe('before');
    act(() => void vi.advanceTimersByTime(0));
    expect(dialog.getAttribute('data-arrival')).toBe('arriving');
    const css = styleText(dialog);
    expect(css).toContain('transition-delay');
    expect(css).toMatch(/data-row="12"/);
    act(() => void vi.advanceTimersByTime(DURATION.second));
    expect(dialog.getAttribute('data-arrival')).toBe('done');
    expect(styleText(dialog)).not.toContain('transition-delay');
  });

  it('ends at once at any touch', () => {
    vi.useFakeTimers();
    const { dialog, container } = open();
    fireEvent.pointerDown(board(container), { pointerId: 1, clientX: 5, clientY: 5 });
    expect(dialog.getAttribute('data-arrival')).toBe('done');
  });
});

describe('less motion', () => {
  const delays = (dialog: HTMLElement) =>
    [dialog, ...dialog.querySelectorAll<HTMLElement>('*')].filter((el) => {
      const inline = el.style?.transitionDelay ?? '';
      const computed = getComputedStyle(el).transitionDelay ?? '';
      return [inline, computed].some((value) => value !== '' && !/^(0s|0ms)(, ?(0s|0ms))*$/.test(value));
    });

  it('with the phone asking for less motion, no element of the dialog carries a transition delay', () => {
    lessMotion();
    const { dialog, container } = open({ rows: 12, cols: 12 });
    expect(dialog.getAttribute('data-arrival')).toBe('done');
    expect(dialog.querySelector('style')).toBeNull();
    expect(delays(dialog)).toEqual([]);
    touch(board(container), { rows: 3, cols: 3 }, 'pointerDown');
    click('Turn it');
    expect(delays(dialog)).toEqual([]);
  });

  it("with the app's own switch on, none either", () => {
    document.documentElement.style.setProperty('--sf-reduced-motion', 'reduce');
    try {
      const { dialog } = open({ rows: 12, cols: 12 });
      expect(dialog.getAttribute('data-arrival')).toBe('done');
      expect(delays(dialog)).toEqual([]);
    } finally {
      document.documentElement.style.removeProperty('--sf-reduced-motion');
    }
  });
});

describe('it writes nothing and reports no screen', () => {
  it('after drags, steppers and turns localStorage is as it was, fetch was not called and reportScreen was not', () => {
    localStorage.setItem('sf-kept', 'as it was');
    const before = JSON.stringify({ ...localStorage });
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { container } = open({ rows: 1, cols: 5 });
    const svg = board(container);
    touch(svg, { rows: 1, cols: 5 }, 'pointerDown');
    touch(svg, { rows: 6, cols: 9 }, 'pointerMove');
    touch(svg, { rows: 6, cols: 9 }, 'pointerUp');
    click('One more row');
    click('One fewer in each row', 3);
    click('Turn it');
    click('Hear it');
    click('Done');
    expect(JSON.stringify({ ...localStorage })).toBe(before);
    expect(fetch).not.toHaveBeenCalled();
    expect(reportScreen).not.toHaveBeenCalled();
    localStorage.clear();
  });
});

// "Find it in the x4 table" (mw-g2cslw4.57): offered when the host gives a way to look a fact up, on the table of the picture as it is now, and only an open one.
describe('Find it in the x4 table', () => {
  const FIND = /^Find it in the x\d+ table$/;
  const find = () => screen.queryByRole('button', { name: FIND });
  const withLookup = (openTables: number[], asked?: number) => {
    const onLookUp = vi.fn();
    return { onLookUp, ...open({ rows: 2, cols: 4 }, { onLookUp, openTables, asked }) };
  };

  it('for 2 × 4 asked of ×4 with ×4 open reads "Find it in the x4 table"', () => {
    withLookup([4], 4);
    expect(find()).toHaveTextContent('Find it in the x4 table');
  });

  it('with ×4 locked and ×2 open reads x2', () => {
    withLookup([2], 4);
    expect(find()).toHaveTextContent('Find it in the x2 table');
  });

  it('with neither open there is no button', () => {
    withLookup([3, 5], 4);
    expect(find()).toBeNull();
  });

  it('after a drag to 3 × 6 it names a table of the new fact, and goes when none of them is open', () => {
    const { container } = withLookup([3, 4], 4);
    expect(find()).toHaveTextContent('x4');
    const svg = board(container);
    touch(svg, { rows: 2, cols: 4 }, 'pointerDown');
    touch(svg, { rows: 3, cols: 6 }, 'pointerMove');
    touch(svg, { rows: 3, cols: 6 }, 'pointerUp');
    expect(factText()).toBe('3 × 6 = 18');
    expect(find()).toHaveTextContent('Find it in the x3 table');
  });

  it('after a drag to a fact of no open table there is no button', () => {
    const { container } = withLookup([4], 4);
    const svg = board(container);
    touch(svg, { rows: 2, cols: 4 }, 'pointerDown');
    touch(svg, { rows: 3, cols: 6 }, 'pointerMove');
    touch(svg, { rows: 3, cols: 6 }, 'pointerUp');
    expect(find()).toBeNull();
  });

  it('with no way to look up given (Drill, Fill) there is no button, whatever is open', () => {
    open({ rows: 2, cols: 4 }, { openTables: [2, 4], asked: 4 });
    expect(find()).toBeNull();
  });

  it('a tap hands the host the table and the row of the fact, and does not close the playground itself', () => {
    const { onLookUp, onClose } = withLookup([4], 4);
    fireEvent.click(screen.getByRole('button', { name: 'Find it in the x4 table' }));
    expect(onLookUp).toHaveBeenCalledExactlyOnceWith({ table: 4, row: 2 });
    expect(onClose).not.toHaveBeenCalled();
  });
});
