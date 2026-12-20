// The array board's keyboard route (mw-g2cslw4.113, from mw-g2cslw4.111): the svg takes focus and the arrow keys light and unlight rows (Up/Down) and pegs in a row (Left/Right).
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ArrayBoard } from '../../src/worlds/maths/playground/ArrayBoard';
import type { Fact } from '../../src/worlds/maths/playground/array-board';

afterEach(cleanup);

function setup(fact: Fact) {
  const onChange = vi.fn<(fact: Fact) => void>();
  const view = render(<ArrayBoard fact={fact} start={fact} onChange={onChange} pitch={24} />);
  return { board: view.container.querySelector('svg') as SVGSVGElement, onChange };
}

describe('the board by keyboard', () => {
  it('can take focus', () => {
    const { board } = setup({ rows: 2, cols: 4 });
    expect(board.getAttribute('tabindex')).toBe('0');
    board.focus();
    expect(document.activeElement).toBe(board);
  });

  it('lights a row with ArrowDown and unlights one with ArrowUp', () => {
    const { board, onChange } = setup({ rows: 2, cols: 4 });
    fireEvent.keyDown(board, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith({ rows: 3, cols: 4 });
    fireEvent.keyDown(board, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith({ rows: 1, cols: 4 });
  });

  it('adds and takes away a peg in each row with ArrowRight and ArrowLeft', () => {
    const { board, onChange } = setup({ rows: 2, cols: 4 });
    fireEvent.keyDown(board, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ rows: 2, cols: 5 });
    fireEvent.keyDown(board, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith({ rows: 2, cols: 3 });
  });

  it('stops at the edges: no row below 0 or above 12, and no call for a key that changes nothing', () => {
    const top = setup({ rows: 0, cols: 4 });
    fireEvent.keyDown(top.board, { key: 'ArrowUp' });
    expect(top.onChange).not.toHaveBeenCalled();
    cleanup();
    const bottom = setup({ rows: 12, cols: 12 });
    fireEvent.keyDown(bottom.board, { key: 'ArrowDown' });
    fireEvent.keyDown(bottom.board, { key: 'ArrowRight' });
    expect(bottom.onChange).not.toHaveBeenCalled();
  });

  it('names the lit rows in its label after a key, as the parent follows', () => {
    function Held() {
      const [fact, setFact] = useState<Fact>({ rows: 2, cols: 4 });
      return <ArrayBoard fact={fact} start={{ rows: 2, cols: 4 }} onChange={setFact} pitch={24} />;
    }
    const { container } = render(<Held />);
    const board = container.querySelector('svg') as SVGSVGElement;
    fireEvent.keyDown(board, { key: 'ArrowDown' });
    expect(board.getAttribute('aria-label')).toBe('3 rows of 4 dots, 12 in all');
    fireEvent.keyDown(board, { key: 'ArrowDown' });
    fireEvent.keyDown(board, { key: 'ArrowUp' });
    expect(board.getAttribute('aria-label')).toBe('3 rows of 4 dots, 12 in all');
  });

  it('leaves other keys alone (Tab must still leave the board)', () => {
    const { board, onChange } = setup({ rows: 2, cols: 4 });
    const notPrevented = fireEvent.keyDown(board, { key: 'Tab' });
    expect(notPrevented).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });
});
