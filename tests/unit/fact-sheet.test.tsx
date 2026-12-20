// tests/unit/fact-sheet.test.tsx: the sheet a tap on the square opens (mw-g2cslw4.107): the cell under the tap picks one fact, the sheet names it with its level, a Look again or New
// fact offers Drill with the row ringed, closing it lets another be picked, and the square stays one image with no button in it.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { FactKnown } from '../../src/learn/maths';
import { FactSquare } from '../../src/worlds/maths/fact-square';
import { FAST_RULES, type TableFamily } from '../../src/learn/table-family';

afterEach(cleanup);

const review = { step: 1, due: 0, lastWhen: 0, lapses: 0, rights: 0 };
const miss: FactKnown = { last: [true, false], review };
const fast: FactKnown = { last: [true, true], review, ms: [2400, 2600], fast: true };
const cell = (row: number, col: number) => document.querySelector(`[data-cell][data-row="${row}"][data-col="${col}"]`) as HTMLElement;

describe('the sheet of a tapped fact', () => {
  it('opens for the cell tapped, names the fact and its level, and closes to let another be picked', () => {
    render(<FactSquare facts={{ '7x8': fast }} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(cell(8, 7));
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByTestId('fact-sheet-title').textContent).toBe('7 × 8 = 56');
    expect(within(sheet).getByTestId('fact-sheet-level').textContent).toBe('Fast');
    expect(within(sheet).getByTestId('fact-sheet-marks').getAttribute('aria-label')).toMatch(/right, right/);
    expect(within(sheet).getByText('Your best: 2.5 seconds.')).toBeTruthy();
    expect(within(sheet).queryByTestId('fact-sheet-next')).toBeNull();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(cell(3, 4));
    expect(within(screen.getByRole('dialog')).getByTestId('fact-sheet-title').textContent).toBe('3 × 4 = 12');
    expect(within(screen.getByRole('dialog')).getByTestId('fact-sheet-level').textContent).toBe('New');
  });

  it('closes on Escape and on a tap of the veil', () => {
    render(<FactSquare facts={{}} />);
    fireEvent.click(cell(2, 2));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(cell(2, 2));
    fireEvent.click(screen.getByTestId('fact-sheet-veil'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps Tab inside the sheet: from the last button to the first, and Shift+Tab the other way', () => {
    render(<FactSquare facts={{ '7x8': miss }} openTables={[7, 8]} onLook={() => {}} />);
    fireEvent.click(cell(7, 8));
    const sheet = screen.getByRole('dialog');
    const [first, last] = [within(sheet).getByRole('button', { name: 'Look at it in Drill' }), within(sheet).getByRole('button', { name: 'Close' })];
    last.focus();
    expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(false);
    expect(document.activeElement).toBe(first);
    expect(fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(last);
    // Shift+Tab from the sheet itself (where the focus lands on open) goes to the last button
    (sheet as HTMLElement).focus();
    expect(fireEvent.keyDown(sheet, { key: 'Tab', shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(last);
    // a Tab from the first button (not the last) is left to the browser
    first.focus();
    expect(fireEvent.keyDown(first, { key: 'Tab' })).toBe(true);
  });

  it('keeps Tab on the one button when the sheet has only Close', () => {
    render(<FactSquare facts={{ '7x8': fast }} />);
    fireEvent.click(cell(8, 7));
    const close = within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' });
    close.focus();
    fireEvent.keyDown(close, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(close);
  });

  it('offers Drill with the row ringed for a Look again fact, and closes the sheet as it goes', () => {
    const onLook = vi.fn();
    render(<FactSquare facts={{ '7x8': miss }} openTables={[7, 8]} onLook={onLook} />);
    fireEvent.click(cell(7, 8));
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByTestId('fact-sheet-level').textContent).toBe('Look again');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Look at it in Drill' }));
    expect(onLook).toHaveBeenCalledWith({ table: 8, ring: '8 × 7' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers no Drill when no way in is given or no table of the fact is open', () => {
    render(<FactSquare facts={{ '7x8': miss }} />);
    fireEvent.click(cell(7, 8));
    expect(within(screen.getByRole('dialog')).queryByTestId('fact-sheet-drill')).toBeNull();
    cleanup();
    render(<FactSquare facts={{ '7x8': miss }} openTables={[2]} onLook={() => {}} />);
    fireEvent.click(cell(7, 8));
    expect(within(screen.getByRole('dialog')).queryByTestId('fact-sheet-drill')).toBeNull();
  });

  it('picks nothing for a tap on a heading, and the square stays one image without a button in it', () => {
    render(<FactSquare facts={{}} />);
    fireEvent.click(document.querySelector('[data-heading="row"]') as HTMLElement);
    expect(screen.queryByRole('dialog')).toBeNull();
    const image = screen.getByTestId('fact-square-grid');
    expect(image.getAttribute('role')).toBe('img');
    expect(within(image).queryAllByRole('button')).toHaveLength(0);
  });
});

// mw-g2cslw4.110: the square by keyboard. One Tab stop, the arrow keys move a cursor over the cells, Enter or Space opens the sheet of the cell in focus, closing it puts focus back.
const TABBABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
const stops = () => Array.from(screen.getByTestId('fact-square').querySelectorAll<HTMLElement>(TABBABLE));
const key = (el: Element, k: string) => fireEvent.keyDown(el, { key: k });

describe('the square by keyboard', () => {
  it('is one Tab stop, named for the fact and its level and never its answer, and the arrows move it', () => {
    render(<FactSquare facts={{ '7x8': fast, '2x3': miss }} />);
    expect(stops()).toHaveLength(1);
    const stop = stops()[0];
    act(() => stop.focus());
    expect(document.activeElement).toBe(stop);
    expect(stop.getAttribute('aria-label')).toBe('0 × 0, New');
    key(stop, 'ArrowRight');
    key(stop, 'ArrowRight');
    key(stop, 'ArrowRight');
    expect(stop.getAttribute('aria-label')).toBe('0 × 3, New');
    key(stop, 'ArrowDown');
    key(stop, 'ArrowDown');
    expect(stop.getAttribute('aria-label')).toBe('2 × 3, Look again');
    expect(cell(2, 3).getAttribute('data-cursor')).toBe('true');
    expect(document.querySelectorAll('[data-cursor]')).toHaveLength(1);
    key(stop, 'ArrowLeft');
    key(stop, 'ArrowUp');
    expect(stop.getAttribute('aria-label')).toBe('1 × 2, New');
    for (let i = 0; i < 20; i++) key(stop, 'ArrowRight');
    for (let i = 0; i < 20; i++) key(stop, 'ArrowDown');
    expect(stop.getAttribute('aria-label')).toBe('12 × 12, New');
    for (let i = 0; i < 20; i++) key(stop, 'ArrowLeft');
    for (let i = 0; i < 8; i++) key(stop, 'ArrowUp');
    expect(stop.getAttribute('aria-label')).toBe('4 × 0, New');
    expect(stop.getAttribute('aria-label')).not.toMatch(/=/);
  });

  it('opens the sheet of the cell in focus with Enter or Space, and gives the focus back on closing', () => {
    render(<FactSquare facts={{ '7x8': fast }} />);
    const stop = stops()[0];
    act(() => stop.focus());
    for (let i = 0; i < 7; i++) key(stop, 'ArrowDown');
    for (let i = 0; i < 8; i++) key(stop, 'ArrowRight');
    expect(stop.getAttribute('aria-label')).toBe('7 × 8, Fast');
    key(stop, 'Enter');
    let sheet = screen.getByRole('dialog');
    expect(within(sheet).getByTestId('fact-sheet-title').textContent).toBe('7 × 8 = 56');
    expect(sheet.contains(document.activeElement)).toBe(true);
    key(sheet, 'Escape');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(stop);
    expect(stop.getAttribute('aria-label')).toBe('7 × 8, Fast');
    key(stop, ' ');
    sheet = screen.getByRole('dialog');
    expect(within(sheet).getByTestId('fact-sheet-title').textContent).toBe('7 × 8 = 56');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(stop);
  });

  it('works for a family that is not times: its own tables and rows, each cell its own fact', () => {
    const divide: TableFamily = {
      id: 'divide', sign: '÷', code: 'd', tables: [1, 2, 3], rows: [0, 1, 2], order: [1, 2, 3], commutes: false,
      fact: (table, row) => ({ left: table * row, right: table, answer: row }),
      hint: () => 'Think of the times table.',
      rules: { fast: FAST_RULES },
      words: { name: 'Division tables', table: (t) => `The ${t} division table`, short: (t) => `÷${t}`, said: (t, r) => `${t * r} divided by ${t} is ${r}` },
    };
    render(<FactSquare family={divide} facts={{}} />);
    const stop = stops()[0];
    act(() => stop.focus());
    expect(stop.getAttribute('aria-label')).toBe('0 ÷ 1, New');
    key(stop, 'ArrowDown');
    key(stop, 'ArrowRight');
    key(stop, 'ArrowRight');
    key(stop, 'ArrowRight');
    expect(stop.getAttribute('aria-label')).toBe('4 ÷ 2, New');
    key(stop, 'Enter');
    expect(within(screen.getByRole('dialog')).getByTestId('fact-sheet-title').textContent).toBe('4 ÷ 2 = 2');
  });

  it('draws the cursor only while the square has the keyboard focus, and a tap leaves it unfocused', () => {
    render(<FactSquare facts={{}} />);
    expect(document.querySelectorAll('[data-cursor]')).toHaveLength(0);
    const stop = stops()[0];
    act(() => stop.focus());
    expect(document.querySelectorAll('[data-cursor]')).toHaveLength(1);
    act(() => stop.blur());
    expect(document.querySelectorAll('[data-cursor]')).toHaveLength(0);
    fireEvent.click(cell(5, 5));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    expect(document.activeElement).not.toBe(stop);
  });
});
