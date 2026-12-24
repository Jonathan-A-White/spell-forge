// tests/unit/fact-square.test.tsx: the square of his facts (docs/times-tables-path.md, Part 2, How it feeds the progress picture; mw-g2cslw4.74): 13 by 13 cells with two headings, both halves
// drawn, the four levels of a fact told by sign and shape, no product, the words under it, the facts to look at as buttons, and one image with one label in words.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { ALL_FACTS, factLevel, type FactKnown, type FactRecords } from '../../src/learn/maths';
import { memoryFactStore, noteAnswers } from '../../src/worlds/maths/fact-store';
import { FactSquare, MAX_LOOK_AT } from '../../src/worlds/maths/fact-square';
import { squareLabel, squareWords } from '../../src/worlds/maths/fact-square-words';

afterEach(cleanup);

const T0 = Date.UTC(2026, 11, 4, 9, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const review = { step: 1, due: T0 + DAY, lastWhen: T0, lapses: 0, rights: 0 };
const know: FactKnown = { last: [true], review };
const fast: FactKnown = { last: [true, true], review, ms: [1000, 1000], fast: true };
const miss: FactKnown = { last: [false], review };

const draw = (facts: FactRecords = {}, props: Partial<React.ComponentProps<typeof FactSquare>> = {}) => render(<FactSquare facts={facts} {...props} />);
const cells = (view: { container: HTMLElement }) => [...view.container.querySelectorAll<HTMLElement>('[data-cell]')];
const cellOf = (view: { container: HTMLElement }, row: number, col: number) => view.container.querySelector<HTMLElement>(`[data-cell][data-row="${row}"][data-col="${col}"]`) as HTMLElement;

describe('the square', () => {
  it('draws 169 cells, 13 rows by 13 columns, under two headings of 0 to 12', () => {
    const view = draw();
    expect(cells(view)).toHaveLength(169);
    expect(view.container.querySelectorAll('[data-heading="column"]')).toHaveLength(13);
    expect(view.container.querySelectorAll('[data-heading="row"]')).toHaveLength(13);
    expect([...view.container.querySelectorAll('[data-heading="column"]')].map((h) => h.textContent)).toEqual(Array.from({ length: 13 }, (_, n) => String(n)));
    expect([...view.container.querySelectorAll('[data-heading="row"]')].map((h) => h.textContent)).toEqual(Array.from({ length: 13 }, (_, n) => String(n)));
  });

  it('draws both halves: 4 × 7 and 7 × 4 are one fact with one state, and one answer changes both', async () => {
    const store = memoryFactStore();
    const first = draw();
    expect(cellOf(first, 4, 7).dataset.state).toBe('new');
    expect(cellOf(first, 7, 4).dataset.state).toBe('new');
    cleanup();
    await noteAnswers(store, [{ fact: '4x7', right: false, how: 'recalled' }], T0);
    const missed = draw((await store.load()).facts);
    expect(cellOf(missed, 4, 7).dataset.state).toBe('look-again');
    expect(cellOf(missed, 7, 4).dataset.state).toBe('look-again');
    expect(cellOf(missed, 4, 7).dataset.fact).toBe('4x7');
    expect(cellOf(missed, 7, 4).dataset.fact).toBe('4x7');
    // no other cell moved
    expect(cells(missed).filter((cell) => cell.dataset.state !== 'new')).toHaveLength(2);
    cleanup();
    await noteAnswers(store, [{ fact: '4x7', right: true, how: 'recalled' }], T0 + 1);
    const known = draw((await store.load()).facts);
    expect(cellOf(known, 4, 7).dataset.state).toBe('know-it');
    expect(cellOf(known, 7, 4).dataset.state).toBe('know-it');
  });

  it('gives each cell the level factLevel reads, and the diagonal is drawn once for its one fact', () => {
    const facts = { '0x0': know, '3x3': fast, '12x12': miss };
    const view = draw(facts);
    for (const key of ALL_FACTS) {
      const [a, b] = key.split('x').map(Number);
      expect(cellOf(view, a, b).dataset.state, key).toBe(factLevel(facts[key as keyof typeof facts]));
      expect(cellOf(view, b, a).dataset.state, key).toBe(factLevel(facts[key as keyof typeof facts]));
    }
  });

  it('tells the four states by four different signs or shapes, not by colour alone', () => {
    const view = draw({ '1x1': miss, '2x2': know, '3x3': fast });
    const states = ['new', 'look-again', 'know-it', 'fast'] as const;
    const at = { new: cellOf(view, 4, 4), 'look-again': cellOf(view, 1, 1), 'know-it': cellOf(view, 2, 2), fast: cellOf(view, 3, 3) };
    expect(states.map((state) => at[state].dataset.state)).toEqual([...states]);
    const signs = states.map((state) => at[state].dataset.sign);
    expect(new Set(signs).size).toBe(4);
    expect(signs).toEqual(['empty', 'cross', 'full', 'bolt']);
    // the cross and the bolt are drawn as text, so no state is told by its colour alone
    expect(at['look-again'].textContent).toBe('✕');
    expect(at.fast.textContent).toBe('↯');
    expect(at.new.textContent).toBe('');
    expect(at['know-it'].textContent).toBe('');
  });

  it('holds no product in any cell', () => {
    const all: Record<string, FactKnown> = {};
    for (const key of ALL_FACTS) all[key] = fast;
    const view = draw(all, { openTables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
    for (const cell of cells(view)) {
      const [a, b] = (cell.dataset.fact as string).split('x').map(Number);
      expect(cell.textContent).not.toContain(String(a * b));
      expect(cell.getAttribute('aria-label')).toBeNull();
    }
    // the only digits in the picture are its two headings
    const digits = [...view.container.querySelectorAll('[data-cell]')].map((cell) => cell.textContent).join('');
    expect(digits).toMatch(/^[↯]*$/);
  });
});

describe('the words under the square', () => {
  it('counts facts, not cells: know it and fast are known, and fast are fast', () => {
    const facts: Record<string, FactKnown> = { '2x3': know, '4x7': fast, '12x12': fast, '5x6': miss };
    draw(facts);
    expect(screen.getByTestId('square-words')).toHaveTextContent('You know 3 of the 91. 2 are fast.');
  });

  it('says 0 for an empty store, and leaves the fast count out when none is fast', () => {
    draw();
    expect(screen.getByTestId('square-words')).toHaveTextContent('You know 0 of the 91.');
    expect(screen.getByTestId('square-words').textContent).not.toMatch(/fast/);
  });

  it('says one fact is fast in the singular', () => {
    expect(squareWords({ new: 89, 'look-again': 0, 'know-it': 1, fast: 1 })).toBe('You know 2 of the 91. 1 is fast.');
  });
});

describe('the one image', () => {
  it('is one image with one label that says the same in words, and the cells are hidden from a screen reader', () => {
    const facts: Record<string, FactKnown> = { '2x3': know, '4x7': fast, '5x6': miss, '6x6': miss };
    const view = draw(facts);
    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('aria-label', squareLabel({ new: 87, 'look-again': 2, 'know-it': 1, fast: 1 }));
    expect(image.getAttribute('aria-label')).toContain('You know 2 of the 91. 1 is fast.');
    expect(image.getAttribute('aria-label')).toContain('2 to look at again');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(view.container.querySelectorAll('[data-cell][aria-hidden="true"]')).toHaveLength(169);
    expect(within(image).queryAllByRole('button')).toHaveLength(0);
  });

  it('the label of an empty store says 0 known', () => {
    draw();
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('You know 0 of the 91.');
  });
});

describe('the facts to look at', () => {
  const missed: Record<string, FactKnown> = { '7x8': miss, '6x9': miss, '2x3': know };

  it('lists a fact at look again as a button that opens its table in Drill with the row ringed', () => {
    const onLook = vi.fn();
    draw(missed, { openTables: [6, 7, 8, 9], onLook });
    const group = screen.getByRole('group', { name: 'Look again' });
    const buttons = within(group).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['6 × 9', '7 × 8']);
    // the table is the larger factor when it is open, and the row is the other factor in it
    fireEvent.click(within(group).getByRole('button', { name: /6 × 9/ }));
    expect(onLook).toHaveBeenLastCalledWith({ table: 9, ring: '9 × 6' });
    fireEvent.click(within(group).getByRole('button', { name: /7 × 8/ }));
    expect(onLook).toHaveBeenLastCalledWith({ table: 8, ring: '8 × 7' });
  });

  it('takes the smaller factor\'s table when only that one is open', () => {
    const onLook = vi.fn();
    draw(missed, { openTables: [7], onLook });
    const buttons = within(screen.getByRole('group', { name: 'Look again' })).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['7 × 8']);
    fireEvent.click(buttons[0]);
    expect(onLook).toHaveBeenCalledWith({ table: 7, ring: '7 × 8' });
  });

  it('does not list a fact when neither of its tables is open, and lists none when nothing is to look at', () => {
    draw(missed, { openTables: [2, 3], onLook: vi.fn() });
    expect(screen.queryByRole('group', { name: 'Look again' })).toBeNull();
  });

  it('is not listed when no way to open a table is given', () => {
    draw(missed, { openTables: [6, 7, 8, 9] });
    expect(screen.queryByRole('group', { name: 'Look again' })).toBeNull();
  });

  it('lists six at most', () => {
    const many: Record<string, FactKnown> = {};
    for (const key of ALL_FACTS.slice(20, 40)) many[key] = miss;
    draw(many, { openTables: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], onLook: vi.fn() });
    expect(MAX_LOOK_AT).toBe(6);
    expect(within(screen.getByRole('group', { name: 'Look again' })).getAllByRole('button')).toHaveLength(6);
  });

  it('never lists a fact that is only new, known or fast', () => {
    draw({ '2x3': know, '4x7': fast }, { openTables: [2, 3, 4, 7], onLook: vi.fn() });
    expect(screen.queryByRole('group', { name: 'Look again' })).toBeNull();
  });
});

describe('the cells that changed', () => {
  it('carry the mark of having changed, both halves of each, and no other cell does', () => {
    const view = draw({ '4x7': miss, '2x3': know }, { changed: ['4x7'] });
    const marked = cells(view).filter((cell) => cell.dataset.changed === 'true');
    expect(marked.map((cell) => `${cell.dataset.row},${cell.dataset.col}`).sort()).toEqual(['4,7', '7,4']);
  });

  it('arrive one after the other under the named durations, and with no delay under reduced motion', () => {
    const view = draw({ '1x2': know, '3x4': know, '5x6': miss }, { changed: ['1x2', '3x4', '5x6'] });
    const delays = cells(view)
      .filter((cell) => cell.dataset.changed === 'true')
      .map((cell) => cell.style.animationDelay);
    expect(delays.length).toBeGreaterThan(0);
    expect(new Set(delays).size).toBeGreaterThan(1);
    cleanup();
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)', addEventListener: () => undefined, removeEventListener: () => undefined }));
    try {
      const calm = draw({ '1x2': know, '3x4': know }, { changed: ['1x2', '3x4'] });
      const marked = cells(calm).filter((cell) => cell.dataset.changed === 'true');
      expect(marked.length).toBe(4);
      for (const cell of marked) expect(cell.style.animationDelay).toBe('');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("are marked but do not move when only the app's own switch asks for less motion (mw-r3lxnc9.5)", () => {
    document.documentElement.style.setProperty('--sf-reduced-motion', 'reduce');
    try {
      const view = draw({ '1x2': know, '3x4': know }, { changed: ['1x2', '3x4'] });
      const marked = cells(view).filter((cell) => cell.dataset.changed === 'true');
      expect(marked.length).toBe(4);
      for (const cell of marked) {
        expect(cell.style.animationDelay).toBe('');
        expect(cell.className).not.toMatch(/animate-/);
      }
    } finally {
      document.documentElement.style.removeProperty('--sf-reduced-motion');
    }
  });
});
