// tests/unit/fact-sheet.test.tsx: the sheet a tap on the square opens (mw-g2cslw4.107): the cell under the tap picks one fact, the sheet names it with its level, a Look again or New
// fact offers Drill with the row ringed, closing it lets another be picked, and the square stays one image with no button in it.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { FactKnown } from '../../src/learn/maths';
import { FactSquare } from '../../src/worlds/maths/fact-square';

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
