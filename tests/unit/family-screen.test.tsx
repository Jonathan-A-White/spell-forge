// tests/unit/family-screen.test.tsx: one screen for any family (docs/kestrel-home.md, One screen for any family; mw-9m54psq.25, AC3 and AC5). TableFamilyScreen given a made-up
// family that does not commute draws its list of tables, Learn's rows as the family writes them, and the square of its tables by its rows with each cell its own fact and the
// words under it counting its own facts; a held place names its family. And no word of the times family is written in the screens: '×', 'times' and '91' come from its data.
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { TIMES, type FactKnown, type MathsFamily } from '../../src/learn/maths';
import { TableFamilyScreen, TimesTables } from '../../src/worlds/maths/TimesTables';
import { memoryKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { memoryFactStore } from '../../src/worlds/maths/fact-store';
import { FactSquare } from '../../src/worlds/maths/fact-square';
import { clearPlace, holdPlace, peekPlace, tidyPlace, LIST_PLACE } from '../../src/worlds/maths/times-tables-place';
import { stripReading, timesTablesRule } from '../../src/worlds/maths/times-tables-list';

/** A made-up family that does not commute: table t, row r is written (t + r) − t = r and kept as '<t+r>m<t>'. Four tables of three rows: 12 facts, each in one table. */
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

const T0 = Date.UTC(2026, 11, 18, 9, 0, 0);
const review = { step: 1, due: T0 + 86_400_000, lastWhen: T0, lapses: 0, rights: 0 };
const know: FactKnown = { last: [true], review };

/** His keep: two times tables open at the top, and ×1 and ×2 of the made-up family under families.take. */
const kept = (): MathsKept => ({
  placement: null,
  tries: {},
  tables: [1, 2, 3, 4, 5, 6],
  families: { take: { tables: [1, 2], tableTries: { '1': [true] }, tablePath: { '2': { rows: { '1': 'known' } } } } },
});

beforeEach(() => {
  cleanup();
  clearPlace();
});

const drawTake = (speak = vi.fn(async () => undefined)) =>
  render(<TableFamilyScreen family={TAKE} keep={memoryKeep(kept())} facts={memoryFactStore({ facts: { '4m2': know }, times: {} })} speak={speak} />);

describe('TableFamilyScreen with a family that does not commute', () => {
  it('draws its list of tables: its name, each table as the family writes it short, and its own words', async () => {
    drawTake();
    expect(await screen.findByRole('heading', { name: 'Take-away tables' })).toBeInTheDocument();
    // the heading is drawn while the levels load ("One moment..."): wait for the list itself
    const list = within(await screen.findByRole('list', { name: 'Take-away tables' }));
    const items = list.getAllByRole('listitem');
    expect(items.map((li) => li.getAttribute('data-testid'))).toEqual(['table-0', 'table-1', 'table-2', 'table-3']);
    expect(within(screen.getByTestId('table-2')).getByText('−2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Learn the −2 table' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Drill the −1 table' })).toBeInTheDocument();
    // ×3 of this family is not open: it waits for the table before it in the family's order
    expect(screen.getByTestId('table-3')).toHaveTextContent('Opens when m2 is solid');
    // the strip and its words count the family's own rows: 3, with row 1 of −2 known
    expect(within(screen.getByTestId('table-2')).getByTestId('table-words')).toHaveTextContent(/^You know 1 of 3\./);
    expect(within(screen.getByTestId('table-2')).getAllByRole('img')[0].getAttribute('aria-label')).toMatch(/^−2: 1 row known/);
    expect(within(screen.getByTestId('table-2')).getByTestId('table-strip').querySelectorAll('[data-row]')).toHaveLength(3);
    // no picture, no Playground
    expect(screen.queryByRole('button', { name: 'Playground' })).toBeNull();
  });

  it('Learn’s whole table draws the rows as the family writes them, and a tap says the row in its words', async () => {
    const speak = vi.fn(async () => undefined);
    drawTake(speak);
    fireEvent.click(await screen.findByRole('button', { name: 'Learn the −2 table' }));
    expect(screen.getByRole('heading', { name: 'The take 2 table' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See the whole table' }));
    const rows = within(screen.getByRole('list', { name: 'The take 2 table' })).getAllByRole('button');
    expect(rows.map((b) => b.textContent)).toEqual(['2 − 2= 0', '3 − 2= 1', '4 − 2= 2']);
    fireEvent.click(rows[1]);
    expect(speak).toHaveBeenCalledWith('3 take away 2 is 1');
  });

  it('the square is its tables by its rows, each cell its own fact, and the words count its own facts', async () => {
    drawTake();
    fireEvent.click(await screen.findByRole('button', { name: 'All my facts' }));
    const grid = screen.getByTestId('fact-square-grid');
    const cells = [...grid.querySelectorAll<HTMLElement>('[data-cell]')];
    expect(cells).toHaveLength(12);
    expect(new Set(cells.map((c) => c.dataset.fact)).size).toBe(12);
    expect(grid.querySelectorAll('[data-heading="row"]')).toHaveLength(4);
    expect(grid.querySelectorAll('[data-heading="column"]')).toHaveLength(3);
    const at = (table: number, row: number) => cells.find((c) => c.dataset.row === String(table) && c.dataset.col === String(row));
    expect(at(2, 2)?.dataset.fact).toBe('4m2');
    expect(at(2, 2)?.dataset.state).toBe('know-it');
    // 4 − 3 = 1 is another fact, though its numbers are those of 4 − 2 = 2 turned about: it is new
    expect(at(3, 1)?.dataset.fact).toBe('4m3');
    expect(at(3, 1)?.dataset.state).toBe('new');
    expect(cells.filter((c) => c.dataset.state === 'know-it')).toHaveLength(1);
    expect(screen.getByTestId('square-words')).toHaveTextContent('You know 1 of the 12.');
    expect(grid.getAttribute('aria-label')).toBe('Your take-away facts, 0 to 3 by 0 to 2. You know 1 of the 12. 0 to look at again.');
  });

  it('a tap on a cell opens the sheet of that fact as the family writes it', () => {
    render(<FactSquare family={TAKE} facts={{ '4m2': know }} />);
    fireEvent.click(screen.getByTestId('fact-square-grid').querySelector('[data-fact="4m2"]') as HTMLElement);
    expect(screen.getByTestId('fact-sheet-title')).toHaveTextContent('4 − 2 = 2');
  });

  it('a fact to look at opens its own table with its row ringed as the family writes it', () => {
    const onLook = vi.fn();
    const miss: FactKnown = { last: [false], review };
    render(<FactSquare family={TAKE} facts={{ '4m3': miss }} openTables={[3]} onLook={onLook} />);
    fireEvent.click(screen.getByRole('button', { name: '4 − 3, in Drill' }));
    expect(onLook).toHaveBeenCalledWith({ table: 3, ring: '4 − 3' });
  });

  it('reads its progress through the lens, and not the times tables’ fields', async () => {
    // the same keep drawn as the times tables: ×1 to ×6 are open there, and the family's −1 and −2 mean nothing to it
    render(<TimesTables keep={memoryKeep(kept())} facts={memoryFactStore()} />);
    expect(await screen.findByRole('heading', { name: 'Times tables' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Learn the ×6 table' })).toBeInTheDocument();
    cleanup();
    drawTake();
    await screen.findByRole('heading', { name: 'Take-away tables' });
    expect(screen.queryByRole('button', { name: 'Learn the −3 table' })).toBeNull();
  });
});

describe('a held place names its family; absent is times', () => {
  it('a place of the made-up family opens its Learn, with its rows lit, on its own screen', async () => {
    holdPlace({ mode: 'learn', table: 2, lit: [1], family: 'take' });
    drawTake();
    const list = within(await screen.findByRole('list', { name: 'The take 2 table' }));
    const lit = list.getAllByRole('listitem').filter((li) => li.getAttribute('data-lit') === 'true');
    expect(lit).toHaveLength(1);
    expect(lit[0]).toHaveTextContent('3 − 2');
  });

  it('the times screen does not take a place of another family, and the family’s screen does not take a times place', async () => {
    holdPlace({ mode: 'learn', table: 2, family: 'take' });
    expect(peekPlace()).toBe(LIST_PLACE);
    expect(peekPlace(TAKE)).toEqual({ mode: 'learn', table: 2, family: 'take' });
    render(<TimesTables keep={memoryKeep(kept())} facts={memoryFactStore()} />);
    expect(await screen.findByRole('heading', { name: 'Times tables' })).toBeInTheDocument();
    cleanup();
    holdPlace({ mode: 'learn', table: 2 });
    drawTake();
    expect(await screen.findByRole('heading', { name: 'Take-away tables' })).toBeInTheDocument();
  });

  it('tidies a place against its family: a table or a ring that is not the family’s opens its list', () => {
    expect(tidyPlace({ mode: 'learn', table: 7, family: 'take' }, TAKE)).toBe(LIST_PLACE);
    expect(tidyPlace({ mode: 'drill', table: 2, ring: '4 − 2', family: 'take' }, TAKE)).toEqual({ mode: 'drill', table: 2, ring: '4 − 2', family: 'take' });
    expect(tidyPlace({ mode: 'drill', table: 2, ring: '2 × 4', family: 'take' }, TAKE)).toEqual({ mode: 'drill', table: 2, family: 'take' });
    expect(tidyPlace({ mode: 'learn', table: 4 })).toEqual({ mode: 'learn', table: 4 });
  });
});

describe('the strip reads its family', () => {
  it('the times strip reads as before, and another family’s names its table as the family writes it', () => {
    const rule = timesTablesRule();
    expect(stripReading(4, {}, [], rule).label.startsWith('×4: ')).toBe(true);
    expect(stripReading(2, {}, [], rule, TAKE).label.startsWith('−2: 0 rows known')).toBe(true);
    expect(stripReading(2, {}, [], rule, TAKE).counts.rows).toBe(3);
  });
});

// AC5: '×', 'times' and '91' are the times family's (its data and its words), never written in the screens.
describe('no word of the times family is written in the screens', () => {
  const FILES = ['src/worlds/maths/TimesTables.tsx', 'src/worlds/maths/fact-square.tsx', 'src/worlds/maths/fact-square-words.ts', 'src/worlds/maths/times-tables-list.ts', 'src/worlds/maths/learn-cards.tsx', 'src/worlds/maths/learn-cards.ts'];
  const WORDS: readonly [string, RegExp][] = [
    ['×', /×/],
    ['times', /times/i],
    ['91', /91/],
  ];

  /** Every piece of text written in a file's code: its string literals, its templates' text and its JSX text. Comments are not code, and an import's path names a file, not a word. */
  function writtenText(file: string): string[] {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const found: string[] = [];
    const visit = (node: ts.Node): void => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) found.push(node.text);
      if (ts.isJsxText(node)) found.push(node.text);
      ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
  }

  it('finds each file’s text (the reader is not blind)', () => {
    expect(writtenText('src/worlds/maths/fact-square-words.ts')).toContain('All my facts');
    expect(writtenText('src/learn/maths/families/times.ts').some((text) => /×/.test(text))).toBe(true);
  });

  it.each(FILES)('%s writes no ×, times or 91 outside a comment', (file) => {
    const text = writtenText(file);
    for (const [word, pattern] of WORDS) expect(text.filter((t) => pattern.test(t)), `${file} writes '${word}'`).toEqual([]);
  });
});
