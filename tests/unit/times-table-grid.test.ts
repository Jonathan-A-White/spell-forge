// mw-g2cslw4.3, AC1 to AC4: a times table as a learn-kit Table (src/learn/maths/times-table-grid.ts): one row per fact, the grown-up's ticks as the
// levels of its needs, and factOf for the homework hook.
import { describe, expect, it } from 'vitest';
import { cellsOf, cellName, standingOf } from 'learn-kit/table';
import { ALL_TABLES, timesFact, mathsGraph, type MathsNode } from '../../src/learn/maths';
import { factOf, tableLevels, tableNeed, timesTable } from '../../src/learn/maths/times-table-grid';

const node = mathsGraph.byId.get('times-tables') as MathsNode;

describe('timesTable (AC1)', () => {
  it('has 13 rows for ×4, each one of timesFact(4, n) for n 0 to 12, labelled and answered', () => {
    const table = timesTable(4);
    expect(table.rows).toHaveLength(13);
    // the 13 facts of ×4 come in a shuffled order; the table lists them by the other factor, 4 × 0 to 4 × 12
    const facts = Array.from({ length: 13 }, (_, n) => timesFact(4, n));
    table.rows.forEach((row, a) => {
      const fact = facts.find((f) => f.problem === `${a} × 4 = ?`);
      expect(fact, row.label).toBeDefined();
      expect(row.label).toBe(`4 × ${a}`);
      expect(row.cells).toHaveLength(1);
      expect(row.cells[0]!.form).toBe(fact!.answer);
      expect(row.cells[0]!.needs).toEqual(['x4']);
    });
    const seven = table.rows[7]!;
    expect(seven.label).toBe('4 × 7');
    expect(seven.cells[0]!.form).toBe('28');
    expect(cellName(table, seven, 0)).toBe('4 × 7');
  });

  it('is one table for each of ×0 to ×12, with the right answer in every cell', () => {
    for (const n of ALL_TABLES) {
      const table = timesTable(n);
      expect(cellsOf(table)).toHaveLength(13);
      table.rows.forEach((row, a) => expect(row.cells[0]!.form).toBe(String(a * n)));
      expect(table.rows.every((r) => r.cells[0]!.needs[0] === tableNeed(n))).toBe(true);
    }
  });
});

describe('tableLevels (AC2, AC3)', () => {
  const right = Array.from({ length: node.solid.of }, () => true);
  const wrong = Array.from({ length: node.solid.of }, () => false);
  const kept = { tables: [1, 2, 3], tableTries: { '1': right, '2': wrong } };
  const levels = tableLevels(kept);

  it('is solid for a table with solid tries, frontier for one ticked open, not yet for the rest', () => {
    expect(levels.get('x1')).toBe('solid');
    expect(levels.get('x2')).toBe('frontier');
    expect(levels.get('x3')).toBe('frontier');
    for (const n of [0, 4, 5, 6, 7, 8, 9, 10, 11, 12]) expect(levels.get(`x${n}`), `x${n}`).toBe('notYet');
    expect(levels.size).toBe(13);
  });

  it('reads nothing kept as every table not yet', () => {
    for (const level of tableLevels({}).values()) expect(level).toBe('notYet');
  });

  it('reads a table the grown-up has closed as locked, an open one as open', () => {
    const cell = (n: number) => timesTable(n).rows[3]!.cells[0]!;
    expect(standingOf(cell(5), levels, 'solid+frontier')).toBe('locked');
    expect(standingOf(cell(3), levels, 'solid+frontier')).toBe('open');
    expect(standingOf(cell(1), levels, 'solid+frontier')).toBe('open');
  });

  it('gives every row of a table the one standing, tries being kept per table', () => {
    const stands = new Set(timesTable(2).rows.map((r) => standingOf(r.cells[0]!, levels, 'solid')));
    expect(stands.size).toBe(1);
  });
});

describe('factOf (AC4)', () => {
  it('gives the two factors of a fact as written', () => {
    expect(factOf('2 × 4 = ?')).toEqual([2, 4]);
    expect(factOf('12 × 0 = ?')).toEqual([12, 0]);
  });

  it('reads every problem timesFact makes', () => {
    for (const n of ALL_TABLES) {
      for (let k = 0; k < 26; k += 1) {
        const item = timesFact(n, k);
        const [a, b] = factOf(item.problem)!;
        expect(String(a * b)).toBe(item.answer);
        expect([a, b]).toContain(n);
      }
    }
  });

  it('gives null for anything that is not a times fact', () => {
    for (const text of ['', '2 + 4 = ?', '2 × 4', '13 × 4 = ?', 'What is 2 × 4?', '2 × 4 = 8']) expect(factOf(text), text).toBeNull();
  });
});
