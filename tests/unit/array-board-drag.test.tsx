// The array board's picture and its drag (docs/times-tables-playground.md, Story 1): 144 pegs drawn once and lit by an attribute, the
// outline of where he started, and the pointer handling under "Moving it". jsdom has no layout, so the board's place is a stubbed rect.
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ArrayBoard } from '../../src/worlds/maths/playground/ArrayBoard';
import { VIEW_HEIGHT, VIEW_WIDTH, pegCenter, type Fact } from '../../src/worlds/maths/playground/array-board';

const PITCH = 24;

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, top: 0, right: VIEW_WIDTH * PITCH, bottom: VIEW_HEIGHT * PITCH, width: VIEW_WIDTH * PITCH, height: VIEW_HEIGHT * PITCH, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect,
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const two4: Fact = { rows: 2, cols: 4 };

function setup(fact: Fact = two4, start: Fact = fact) {
  const onChange = vi.fn<(fact: Fact) => void>();
  const view = render(<ArrayBoard fact={fact} start={start} onChange={onChange} pitch={PITCH} />);
  const board = view.container.querySelector('svg') as SVGSVGElement;
  return { ...view, board, onChange };
}

/** The board with its fact held by a parent, as the playground holds it. */
function Held({ start, onChange }: { start: Fact; onChange: (fact: Fact) => void }) {
  const [fact, setFact] = useState(start);
  return (
    <ArrayBoard
      fact={fact}
      start={start}
      pitch={PITCH}
      onChange={(next) => {
        setFact(next);
        onChange(next);
      }}
    />
  );
}

const centerOf = (fact: Fact) => pegCenter(fact, PITCH);
const down = (el: Element, fact: Fact, pointerId = 1) => fireEvent.pointerDown(el, { pointerId, clientX: centerOf(fact).x, clientY: centerOf(fact).y, isPrimary: true });
const move = (el: Element, fact: Fact, pointerId = 1) => fireEvent.pointerMove(el, { pointerId, clientX: centerOf(fact).x, clientY: centerOf(fact).y });
const lit = (root: ParentNode) => root.querySelectorAll('[data-peg][data-lit="true"]').length;
const nodes = (root: ParentNode) => root.querySelectorAll('*').length;

describe('the picture', () => {
  it('draws 144 pegs', () => {
    const { container } = setup();
    expect(container.querySelectorAll('[data-peg]')).toHaveLength(144);
  });

  it.each([
    [{ rows: 2, cols: 4 }, 8],
    [{ rows: 0, cols: 5 }, 0],
    [{ rows: 12, cols: 12 }, 144],
  ])('lights exactly rows × cols of them for %j', (fact, count) => {
    const { container } = setup(fact);
    expect(lit(container)).toBe(count);
  });

  it('lights the pegs of the rows and the columns, not just any of them', () => {
    const { container } = setup({ rows: 2, cols: 3 });
    const litAt = [...container.querySelectorAll('[data-peg][data-lit="true"]')].map((peg) => `${peg.getAttribute('data-row')},${peg.getAttribute('data-col')}`);
    expect(litAt.sort()).toEqual(['1,1', '1,2', '1,3', '2,1', '2,2', '2,3']);
  });

  it('is an image whose label says the picture', () => {
    const { board } = setup();
    expect(board.getAttribute('role')).toBe('img');
    expect(board.getAttribute('aria-label')).toBe('2 rows of 4 dots, 8 in all');
  });

  it('has the rulers, the gutter with the counts so far and the lines after 5 and 10', () => {
    const { container } = setup();
    expect(container.querySelectorAll('[data-ruler="top"]')).toHaveLength(13);
    expect(container.querySelectorAll('[data-ruler="left"]')).toHaveLength(13);
    expect(container.querySelector('[data-ruler="top"][data-on="true"]')?.textContent).toBe('4');
    expect(container.querySelector('[data-ruler="left"][data-on="true"]')?.textContent).toBe('2');
    const gutter = [...container.querySelectorAll('[data-gutter][data-on="true"]')].map((g) => g.textContent);
    expect(gutter).toEqual(['4', '8']);
    expect(container.querySelectorAll('[data-five-line]')).toHaveLength(4);
  });

  it('keeps the touch for itself: touch-action none on the board', () => {
    const { board } = setup();
    expect(board.getAttribute('style')).toContain('touch-action: none');
  });

  it('shows the outline of where he started only when the fact is not the one it was given', () => {
    const same = setup(two4, two4);
    expect(same.container.querySelector('[data-outline]')?.getAttribute('data-on')).toBe('false');
    cleanup();
    const other = setup({ rows: 3, cols: 4 }, two4);
    const outline = other.container.querySelector('[data-outline]');
    expect(outline?.getAttribute('data-on')).toBe('true');
    expect(other.container.querySelector('[data-outline-name]')?.textContent).toBe('2 × 4');
  });
});

describe('the drag', () => {
  it('a pointer down on a peg calls onChange once with that fact', () => {
    const { board, onChange } = setup();
    down(board, { rows: 5, cols: 7 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ rows: 5, cols: 7 });
  });

  it('a pointer down on the peg it already is calls nothing', () => {
    const { board, onChange } = setup();
    down(board, two4);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a move inside the same peg calls nothing', () => {
    const { board, onChange } = setup();
    down(board, { rows: 5, cols: 7 });
    onChange.mockClear();
    const { x, y } = centerOf({ rows: 5, cols: 7 });
    fireEvent.pointerMove(board, { pointerId: 1, clientX: x + 3, clientY: y - 3 });
    fireEvent.pointerMove(board, { pointerId: 1, clientX: x - 3, clientY: y + 2 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a move across a line calls it once with the new fact', () => {
    const { board, onChange } = setup();
    down(board, { rows: 5, cols: 7 });
    onChange.mockClear();
    move(board, { rows: 5, cols: 8 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ rows: 5, cols: 8 });
    // the same place again calls nothing more, even if the parent has not caught up
    move(board, { rows: 5, cols: 8 });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('a move with no finger down does nothing', () => {
    const { board, onChange } = setup();
    move(board, { rows: 9, cols: 9 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a second pointer is ignored while the first is down', () => {
    const { board, onChange } = setup();
    down(board, { rows: 5, cols: 7 }, 1);
    onChange.mockClear();
    down(board, { rows: 9, cols: 9 }, 2);
    move(board, { rows: 10, cols: 10 }, 2);
    fireEvent.pointerUp(board, { pointerId: 2 });
    expect(onChange).not.toHaveBeenCalled();
    // the first still holds the corner
    move(board, { rows: 6, cols: 7 }, 1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ rows: 6, cols: 7 });
  });

  it('a pointer cancel leaves the last fact and ends the drag', () => {
    const { container } = render(<Held start={two4} onChange={vi.fn()} />);
    const board = container.querySelector('svg') as SVGSVGElement;
    down(board, { rows: 5, cols: 7 });
    expect(board.getAttribute('aria-label')).toBe('5 rows of 7 dots, 35 in all');
    fireEvent.pointerCancel(board, { pointerId: 1 });
    expect(board.getAttribute('aria-label')).toBe('5 rows of 7 dots, 35 in all');
    // the next move is no drag, and a new finger can take hold
    move(board, { rows: 9, cols: 9 });
    expect(board.getAttribute('aria-label')).toBe('5 rows of 7 dots, 35 in all');
    down(board, { rows: 3, cols: 3 }, 4);
    expect(board.getAttribute('aria-label')).toBe('3 rows of 3 dots, 9 in all');
  });

  it('a finger lifted ends the drag as well', () => {
    const { board, onChange } = setup();
    down(board, { rows: 5, cols: 7 });
    fireEvent.pointerUp(board, { pointerId: 1 });
    onChange.mockClear();
    move(board, { rows: 9, cols: 9 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('follows the finger onto the rulers and past the far edge', () => {
    const { board, onChange } = setup();
    down(board, { rows: 0, cols: 4 });
    expect(onChange).toHaveBeenLastCalledWith({ rows: 0, cols: 4 });
    fireEvent.pointerMove(board, { pointerId: 1, clientX: 100_000, clientY: 100_000 });
    expect(onChange).toHaveBeenLastCalledWith({ rows: 12, cols: 12 });
  });

  it('makes or removes no node while he drags across the whole board', () => {
    const { container } = render(<Held start={two4} onChange={vi.fn()} />);
    const board = container.querySelector('svg') as SVGSVGElement;
    const before = nodes(container);
    const litBefore = lit(container);
    down(board, { rows: 1, cols: 1 });
    for (let step = 1; step <= 12; step += 1) move(board, { rows: step, cols: step });
    for (let step = 12; step >= 0; step -= 1) move(board, { rows: step, cols: 12 - step });
    expect(nodes(container)).toBe(before);
    expect(lit(container)).not.toBe(litBefore);
    fireEvent.pointerUp(board, { pointerId: 1 });
    expect(nodes(container)).toBe(before);
  });
});
