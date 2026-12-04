// tests/unit/table-strip.test.tsx: the strip of a times table (docs/times-tables-path.md, "The progress picture", mw-g2cslw4.46): 13 cells in the four groups of BITES, each
// a row's mark told by shape and sign as well as colour, the line under the pieces he holds, the end marks that are the steps to solid, and one label in words.
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { BITES, rightsToSolid, type Piece, type RowMark } from '../../src/learn/maths';
import { StripKey, TableStrip } from '../../src/worlds/maths/table-strip';
import { stripReading, timesTablesRule } from '../../src/worlds/maths/times-tables-list';
import type { SolidRule } from '../../src/learn/maths';

beforeEach(cleanup);

interface Drawn {
  table?: number;
  marks?: Record<string, RowMark>;
  held?: readonly Piece[];
  tries?: readonly boolean[];
  rule?: SolidRule;
}

function draw({ table = 4, marks = {}, held = [], tries = [], rule = { right: 4, of: 5 } }: Drawn = {}) {
  const view = render(
    createElement(TableStrip, {
      table,
      path: { rows: marks, held: [...held] },
      tries,
      rule,
    }),
  );
  const strip = view.container.querySelector('[data-testid="table-strip"]') as HTMLElement;
  const cells = [...strip.querySelectorAll<HTMLElement>('[data-row]')];
  return { strip, cells, view };
}

const rowOf = (cell: HTMLElement) => Number(cell.dataset.row);

describe('the cells: 13 rows in four groups that follow BITES', () => {
  it('draws one cell for each of the 13 rows, in order', () => {
    const { cells } = draw();
    expect(cells.map(rowOf)).toEqual(Array.from({ length: 13 }, (_, i) => i));
  });

  it('puts them in four groups, each one a bite', () => {
    const { strip } = draw();
    const groups = [...strip.querySelectorAll<HTMLElement>('[data-group]')];
    expect(groups).toHaveLength(BITES.length);
    groups.forEach((group, i) => {
      const rows = [...group.querySelectorAll<HTMLElement>('[data-row]')].map(rowOf);
      const [from, to] = BITES[i];
      expect(rows).toEqual(Array.from({ length: to - from + 1 }, (_, k) => from + k));
    });
  });

  it('follows a different set of bites by the one constant, not a number of its own', () => {
    expect(BITES.map((b) => b[1] - b[0] + 1)).toEqual([4, 3, 4, 2]);
    const { strip } = draw();
    const sizes = [...strip.querySelectorAll('[data-group]')].map((g) => g.querySelectorAll('[data-row]').length);
    expect(sizes).toEqual([4, 3, 4, 2]);
  });
});

describe('the four marks: no two differ by colour alone', () => {
  const marks: Record<string, RowMark> = {
    '0': 'known',
    '1': 'nearly',
    '2': 'missed',
  };

  it('gives one known, one nearly, one missed and ten new rows four different states', () => {
    const { cells } = draw({ marks });
    const states = cells.map((c) => c.dataset.state);
    expect(states.slice(0, 3)).toEqual(['known', 'nearly', 'missed']);
    expect(states.slice(3)).toEqual(Array(10).fill('new'));
    expect(new Set(states).size).toBe(4);
  });

  it('gives each state its own sign or shape: a tick, a half fill, a cross and an empty cell', () => {
    const { cells } = draw({ marks });
    const shapes = cells.map((c) => c.dataset.shape);
    expect(shapes.slice(0, 3)).toEqual(['tick', 'half', 'cross']);
    expect(shapes[3]).toBe('empty');
    expect(new Set(shapes).size).toBe(4);
  });

  it('draws the tick and the cross with the marks of Fill and Drill, from their one file', () => {
    const { cells } = draw({ marks });
    expect(cells[0].querySelector('[data-mark-icon="right"]')).not.toBeNull();
    expect(cells[2].querySelector('[data-mark-icon="wrong"]')).not.toBeNull();
    expect(cells[1].querySelector('[data-mark-icon]')).toBeNull();
    expect(cells[3].querySelector('[data-mark-icon]')).toBeNull();
  });

  it('shows no sign a screen reader reads on its own: the strip is one image', () => {
    const { cells } = draw({ marks });
    for (const cell of cells) expect(cell.querySelector('[role="img"]')).toBeNull();
  });
});

describe('the line under the pieces he holds', () => {
  const heldRows = (cells: HTMLElement[]) => cells.filter((c) => c.dataset.held === 'true').map(rowOf);

  it('holds no line when nothing is held', () => {
    const { cells, strip } = draw();
    expect(heldRows(cells)).toEqual([]);
    expect(strip.querySelectorAll('[data-join][data-held="true"]')).toHaveLength(0);
  });

  it('spans exactly the rows of one held piece, and the gap inside it', () => {
    const { cells, strip } = draw({ held: [[0, 6]] });
    expect(heldRows(cells)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    const joins = [...strip.querySelectorAll<HTMLElement>('[data-join]')];
    expect(joins.map((j) => j.dataset.held)).toEqual(['true', 'false', 'false']);
  });

  it('draws two pieces side by side as two lines, not joined', () => {
    const { cells, strip } = draw({
      held: [
        [0, 3],
        [11, 12],
      ],
    });
    expect(heldRows(cells)).toEqual([0, 1, 2, 3, 11, 12]);
    expect([...strip.querySelectorAll<HTMLElement>('[data-join]')].map((j) => j.dataset.held)).toEqual(['false', 'false', 'false']);
  });

  it('runs under the whole strip when the whole table is held', () => {
    const { cells, strip } = draw({ held: [[0, 12]] });
    expect(heldRows(cells)).toHaveLength(13);
    expect([...strip.querySelectorAll<HTMLElement>('[data-join]')].map((j) => j.dataset.held)).toEqual(['true', 'true', 'true']);
  });
});

describe('the end marks: the steps to solid, from the rule', () => {
  const marksOf = (strip: HTMLElement) => [...strip.querySelectorAll<HTMLElement>('[data-end-mark]')].map((m) => m.dataset.filled);

  it('has `right` marks, filled as `right` less the steps left', () => {
    const rule = { right: 4, of: 5 };
    const tries = [true, true, true];
    const { strip } = draw({ tries, rule });
    expect(rightsToSolid(tries, rule)).toBe(1);
    expect(marksOf(strip)).toEqual(['true', 'true', 'true', 'false']);
  });

  it('has none filled for a table never tried', () => {
    const { strip } = draw();
    expect(marksOf(strip)).toEqual(['false', 'false', 'false', 'false']);
  });

  it('changes with the rule: 3 of 4 gives three marks, not four', () => {
    const tries = [true, false, true];
    const four = draw({ tries, rule: { right: 4, of: 5 } });
    expect(rightsToSolid(tries, { right: 4, of: 5 })).toBe(2);
    expect(marksOf(four.strip)).toEqual(['true', 'true', 'false', 'false']);
    cleanup();
    const three = draw({ tries, rule: { right: 3, of: 4 } });
    expect(rightsToSolid(tries, { right: 3, of: 4 })).toBe(1);
    expect(marksOf(three.strip)).toEqual(['true', 'true', 'false']);
  });

  it('moves only with the tries: a wrong answer leaves the steps left where they were', () => {
    const rule = { right: 4, of: 5 };
    const before = draw({ tries: [true, true, true], rule });
    const filledBefore = marksOf(before.strip).filter((f) => f === 'true').length;
    cleanup();
    const after = draw({ tries: [true, true, true, false], rule });
    expect(marksOf(after.strip).filter((f) => f === 'true')).toHaveLength(filledBefore);
  });
});

describe('a solid table', () => {
  const solidTries = [true, true, true, true, true];

  it('draws its unmarked rows as known', () => {
    const { cells, strip } = draw({ tries: solidTries });
    expect(cells.map((c) => c.dataset.state)).toEqual(Array(13).fill('known'));
    expect(strip.dataset.solid).toBe('true');
  });

  it('still draws a row marked look again as missed, and keeps a nearly row as nearly', () => {
    const { cells } = draw({
      tries: solidTries,
      marks: { '7': 'missed', '2': 'nearly' },
    });
    expect(cells[7].dataset.state).toBe('missed');
    expect(cells[2].dataset.state).toBe('nearly');
    expect(cells[0].dataset.state).toBe('known');
  });

  it('puts the word Solid where the end marks were', () => {
    const { strip } = draw({ tries: solidTries });
    expect(strip.querySelectorAll('[data-end-mark]')).toHaveLength(0);
    expect(strip.querySelector('[data-testid="strip-solid"]')).toHaveTextContent('Solid');
  });

  it('is not solid on a keep with fewer rights, and a learning table shows the marks', () => {
    const { strip } = draw({ tries: [true, true, true, true, false, false] });
    expect(strip.dataset.solid).toBe('false');
    expect(strip.querySelectorAll('[data-end-mark]').length).toBeGreaterThan(0);
  });
});

describe('the strip is one image with one label in words', () => {
  it('is an image, named, and nothing inside it is a button', () => {
    const { strip } = draw();
    expect(strip.getAttribute('role')).toBe('img');
    expect(strip.getAttribute('aria-label')).toBeTruthy();
    expect(strip.querySelectorAll('button')).toHaveLength(0);
    expect(screen.getByRole('img', { name: /×4/ })).toBe(strip);
  });

  it('gives the counts, what is held and the steps left', () => {
    const marks: Record<string, RowMark> = {
      '0': 'known',
      '1': 'known',
      '2': 'known',
      '3': 'known',
      '4': 'known',
      '5': 'known',
      '6': 'known',
      '7': 'known',
      '8': 'nearly',
      '9': 'missed',
      '10': 'missed',
    };
    const { strip } = draw({
      table: 4,
      marks,
      held: [[0, 6]],
      tries: [true, true, true],
      rule: { right: 4, of: 5 },
    });
    expect(strip).toHaveAttribute(
      'aria-label',
      '×4: 8 rows known, 1 nearly, 2 to look at, 2 new. You hold rows 0 to 6. 1 more right in Math makes it solid.',
    );
  });

  it('says one row, nothing held and the steps left in the singular', () => {
    const { strip } = draw({
      table: 7,
      marks: { '5': 'known' },
      tries: [true, true, true],
      rule: { right: 4, of: 5 },
    });
    expect(strip.getAttribute('aria-label')).toBe(
      '×7: 1 row known, 0 nearly, 0 to look at, 12 new. You hold no rows yet. 1 more right in Math makes it solid.',
    );
  });

  it('names the whole table, and several pieces, in words', () => {
    expect(draw({ held: [[0, 12]] }).strip.getAttribute('aria-label')).toContain('You hold the whole table.');
    cleanup();
    expect(
      draw({
        held: [
          [0, 3],
          [11, 12],
        ],
      }).strip.getAttribute('aria-label'),
    ).toContain('You hold rows 0 to 3 and rows 11 to 12.');
  });

  it('says Solid, with no steps left, for a solid table', () => {
    const { strip } = draw({ tries: [true, true, true, true, true] });
    expect(strip.getAttribute('aria-label')).toBe('×4: 13 rows known, 0 nearly, 0 to look at, 0 new. You hold no rows yet. Solid.');
  });

  it('changes the steps left in words with the rule', () => {
    const tries = [true, false, true];
    expect(draw({ tries, rule: { right: 4, of: 5 } }).strip.getAttribute('aria-label')).toContain('2 more right in Math makes it solid.');
    cleanup();
    expect(draw({ tries, rule: { right: 3, of: 4 } }).strip.getAttribute('aria-label')).toContain('1 more right in Math makes it solid.');
  });
});

describe('the words under the strip', () => {
  it('say what he knows and how many more right in Math', () => {
    const reading = stripReading(4, { rows: { '0': 'known', '1': 'known' } }, [true, true, true], { right: 4, of: 5 });
    expect(reading.words).toBe('You know 2 of 13. 1 more right in Math.');
  });

  it('never hold a number of their own: they follow the rule of the node', () => {
    const rule = timesTablesRule();
    const reading = stripReading(4, {}, [], rule);
    expect(reading.words).toBe(`You know 0 of 13. ${rule.right} more right in Math.`);
  });
});

describe('a keep with no path', () => {
  it('shows 13 new cells and no error', () => {
    const view = render(
      createElement(TableStrip, {
        table: 5,
        path: {},
        tries: [],
        rule: { right: 4, of: 5 },
      }),
    );
    const cells = [...view.container.querySelectorAll<HTMLElement>('[data-row]')];
    expect(cells).toHaveLength(13);
    expect(cells.every((c) => c.dataset.state === 'new')).toBe(true);
  });
});

describe('the key under the chips', () => {
  it('shows the four cells with their words: Know it, Nearly, Look again, New', () => {
    const view = render(createElement(StripKey));
    const items = [...view.container.querySelectorAll<HTMLElement>('[data-key]')];
    expect(items.map((i) => i.dataset.key)).toEqual(['known', 'nearly', 'missed', 'new']);
    expect(items.map((i) => i.textContent?.replace(/[✓✗]/g, '').trim())).toEqual(['Know it', 'Nearly', 'Look again', 'New']);
    expect(new Set(items.map((i) => i.querySelector('[data-shape]')?.getAttribute('data-shape'))).size).toBe(4);
  });
});
