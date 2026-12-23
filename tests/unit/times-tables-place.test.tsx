// tests/unit/times-tables-place.test.tsx: the held place of the Times tables screen (it is taken once, and only a whole table opens Learn), what a table that
// is not open waits for, and a screen opened at a held place (a tutor's "go" to one table) shows Learn on it, not the list.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import type { Levels } from 'learn-kit/table';
import { LIST_PLACE, clearPlace, holdPlace, peekPlace, takePlace, tidyPlace } from '../../src/worlds/maths/times-tables-place';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { howSolid, needLine, opensWhen, timesTablesRule } from '../../src/worlds/maths/times-tables-list';
import { memoryKeep } from '../../src/worlds/maths/maths-store';
import { memoryFactStore, noteAnswers, type FactsKept } from '../../src/worlds/maths/fact-store';
import { bestWords } from '../../src/worlds/maths/times-tables-list';
import { rightsToSolid } from '../../src/learn/maths';
import { currentScreen } from '../../src/shell/report-screen';
import { installDialog } from '../support/dialog';
import { MathsWorld } from '../../src/worlds/maths/MathsWorld';
import { openLookup } from '../../src/worlds/maths/practice-table';
import type { MathsFlow, MathsQuestion } from '../../src/worlds/maths/maths-flow';
import { clearAim, holdAim, makeSolidLabel, openSolidRound, peekAim, promiseLine, tidyAim } from '../../src/worlds/maths/solid-round';

beforeEach(() => {
  cleanup();
  clearPlace();
});

describe('times-tables-place.ts: the held place', () => {
  it('is the list when nothing is held', () => {
    expect(takePlace()).toBe(LIST_PLACE);
  });

  it('is taken once: the second take finds the list', () => {
    holdPlace({ mode: 'learn', table: 4 });
    expect(takePlace()).toEqual({ mode: 'learn', table: 4 });
    expect(takePlace()).toBe(LIST_PLACE);
  });

  it('can be looked at without being taken', () => {
    holdPlace({ mode: 'learn', table: 4 });
    expect(peekPlace()).toEqual({ mode: 'learn', table: 4 });
    expect(peekPlace()).toEqual({ mode: 'learn', table: 4 });
    expect(takePlace()).toEqual({ mode: 'learn', table: 4 });
  });

  it('a later place replaces an earlier one', () => {
    holdPlace({ mode: 'learn', table: 4 });
    holdPlace({ mode: 'learn', table: 7 });
    expect(takePlace()).toEqual({ mode: 'learn', table: 7 });
  });

  it('opens Learn only on a whole table from 0 to 12, else the list', () => {
    expect(tidyPlace({ mode: 'learn', table: 0 })).toEqual({
      mode: 'learn',
      table: 0,
    });
    expect(tidyPlace({ mode: 'learn', table: 12 })).toEqual({
      mode: 'learn',
      table: 12,
    });
    expect(tidyPlace({ mode: 'learn', table: 13 })).toBe(LIST_PLACE);
    expect(tidyPlace({ mode: 'learn', table: 2.5 })).toBe(LIST_PLACE);
    expect(tidyPlace({ mode: 'learn' })).toBe(LIST_PLACE);
    expect(tidyPlace({ mode: 'list', table: 4 })).toBe(LIST_PLACE);
  });
});

describe('opensWhen: what a table that is not open waits for', () => {
  const levels = (entries: Record<string, 'solid' | 'frontier' | 'notYet'>): Levels => new Map(Object.entries(entries));

  it('names the table before it in the school order', () => {
    expect(opensWhen(4, levels({ x3: 'frontier' }))).toBe('Opens when x3 is solid');
    expect(opensWhen(5, levels({ x2: 'notYet' }))).toBe('Opens when x2 is solid');
    expect(opensWhen(3, levels({}))).toBe('Opens when x10 is solid');
  });

  it('leaves it to a grown-up for x0 and x1, which no table comes before', () => {
    expect(opensWhen(0, levels({}))).toBe('A grown-up can open it');
    expect(opensWhen(1, levels({}))).toBe('A grown-up can open it');
  });

  it('leaves it to a grown-up when the table before it is already solid', () => {
    expect(opensWhen(4, levels({ x3: 'solid' }))).toBe('A grown-up can open it');
  });
});

describe('TimesTables at a held place', () => {
  it('opens Learn on the held table, never showing the list first', async () => {
    holdPlace({ mode: 'learn', table: 4 });
    render(
      createElement(TimesTables, {
        keep: memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3, 4] }),
      }),
    );
    expect(await screen.findByTestId('learn-fact')).toHaveTextContent('4 × 1 = 4');
    expect(screen.getByRole('heading', { name: 'The 4 times table' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Times tables' })).toBeNull();
  });

  it('opens the list when nothing is held', async () => {
    render(createElement(TimesTables, { keep: memoryKeep() }));
    expect(await screen.findByRole('list', { name: 'Times tables' })).toBeInTheDocument();
  });
});

describe('what the tutor is told of the screen', () => {
  const click = async (element: HTMLElement): Promise<void> => {
    await act(async () => void fireEvent.click(element));
  };

  it('says Filling on Fill, and Drilling once Fill opens the Drill of the missed rows', async () => {
    render(createElement(TimesTables, { keep: memoryKeep({ placement: null, tries: {}, tables: [4] }) }));
    await click(await screen.findByRole('button', { name: 'Fill the ×4 table' }));
    expect(currentScreen()?.facts).toEqual(['Filling the 4 times table']);
    // Show me fills every row for him: all are missed, so the round is done and the missed rows are drilled
    await click(screen.getByRole('button', { name: 'Show me' }));
    await click(await screen.findByRole('button', { name: /^Drill the ones I missed/ }));
    expect(screen.getByTestId('fill-missed-drill')).toBeInTheDocument();
    expect(currentScreen()?.facts).toEqual(['Drilling the 4 times table']);
  });
});

describe('what a table needs to go solid, read from the rule', () => {
  it('names the rule and how far a table has got', () => {
    expect(needLine([true, false, true], { right: 4, of: 5 })).toBe('Solid at 4 of 5 right in Math: 2 so far');
  });

  it('changes its words when the rule changes', () => {
    const tries = [true, true, false, true, true, true];
    expect(needLine(tries, { right: 3, of: 4 })).toBe('Solid at 3 of 4 right in Math: 3 so far');
    expect(needLine(tries, { right: 5, of: 6 })).toBe('Solid at 5 of 6 right in Math: 5 so far');
  });

  it('counts only the last of the tries', () => {
    expect(
      needLine([true, true, true, true, false, false, false, false], {
        right: 4,
        of: 5,
      }),
    ).toBe('Solid at 4 of 5 right in Math: 1 so far');
  });

  it('says 0 so far for a table never tried', () => {
    expect(needLine([], { right: 2, of: 3 })).toBe('Solid at 2 of 3 right in Math: 0 so far');
  });

  it('says in a sentence how a table goes solid, from the rule', () => {
    expect(howSolid({ right: 4, of: 5 })).toBe('A table goes solid when 4 of its last 5 answers in Math are right.');
    expect(howSolid({ right: 3, of: 4 })).toBe('A table goes solid when 3 of its last 4 answers in Math are right.');
  });
});

describe('the list says what each Learning table needs', () => {
  const rule = timesTablesRule();

  it('shows the rule and the count on a Learning table', async () => {
    const keep = memoryKeep({
      placement: null,
      tries: {},
      tables: [2],
      tableTries: { '2': [false, true, true] },
    });
    render(createElement(TimesTables, { keep }));
    const row = await screen.findByTestId('table-2');
    expect(row).toHaveTextContent('Learning');
    // the count on the list is the steps left, 'N more right in Math' (mw-g2cslw4.46); the table's own screen keeps 'N so far'
    expect(row).toHaveTextContent(`${rightsToSolid([false, true, true], rule)} more right in Math`);
    expect(row).not.toHaveTextContent('so far');
  });

  it('shows no need line on a solid table', async () => {
    const tries = Array.from({ length: rule.of }, () => true);
    const keep = memoryKeep({
      placement: null,
      tries: {},
      tables: [2],
      tableTries: { '2': tries },
    });
    render(createElement(TimesTables, { keep }));
    const row = await screen.findByTestId('table-2');
    expect(row).toHaveTextContent('Solid');
    expect(row).not.toHaveTextContent('so far');
  });

  it('says how a table goes solid when Solid only has none to list', async () => {
    render(
      createElement(TimesTables, {
        keep: memoryKeep({ placement: null, tries: {}, tables: [2] }),
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Solid only' }));
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('No table is solid yet.');
    expect(status).toHaveTextContent(howSolid(rule));
  });

  it("carries the same line on the table's own screen", async () => {
    holdPlace({ mode: 'learn', table: 2 });
    const keep = memoryKeep({
      placement: null,
      tries: {},
      tables: [2],
      tableTries: { '2': [true, true] },
    });
    render(createElement(TimesTables, { keep }));
    fireEvent.click(await screen.findByRole('button', { name: 'See the whole table' }));
    expect(await screen.findByText(`Solid at ${rule.right} of ${rule.of} right in Math: 2 so far`)).toBeInTheDocument();
  });
});

describe('the strip and its words on the list (mw-g2cslw4.46)', () => {
  const rule = timesTablesRule();
  const cellsOf = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>('[data-testid="table-strip"] [data-row]')];

  it("shows an open learning table's strip with its words", async () => {
    const keep = memoryKeep({
      placement: null,
      tries: {},
      tables: [2],
      tableTries: { '2': [true, true, true] },
      tablePath: {
        '2': {
          rows: { '0': 'known', '1': 'known', '2': 'nearly', '3': 'missed' },
          held: [[0, 3]],
        },
      },
    });
    render(createElement(TimesTables, { keep }));
    const row = await screen.findByTestId('table-2');
    const strip = row.querySelector('[data-testid="table-strip"]') as HTMLElement;
    expect(strip).not.toBeNull();
    expect(
      cellsOf(row)
        .map((c) => c.dataset.state)
        .slice(0, 5),
    ).toEqual(['known', 'known', 'nearly', 'missed', 'new']);
    expect(strip.getAttribute('aria-label')).toContain('You hold rows 0 to 3.');
    expect(row.querySelector('[data-testid="table-words"]')).toHaveTextContent(
      `You know 2 of 13. ${rightsToSolid([true, true, true], rule)} more right in Math.`,
    );
  });

  it('names how many more right in Math, and the number follows the tries', async () => {
    const keep = memoryKeep({
      placement: null,
      tries: {},
      tables: [2, 3],
      tableTries: { '2': [], '3': [true, true, true] },
    });
    render(createElement(TimesTables, { keep }));
    const two = await screen.findByTestId('table-2');
    expect(two.querySelector('[data-testid="table-words"]')).toHaveTextContent(`${rule.right} more right in Math.`);
    const three = screen.getByTestId('table-3');
    expect(three.querySelector('[data-testid="table-words"]')).toHaveTextContent(`${rightsToSolid([true, true, true], rule)} more right in Math.`);
    expect(rightsToSolid([true, true, true], rule)).toBeLessThan(rule.right);
  });

  it('shows a solid table with its strip and the word Solid, and no steps left', async () => {
    const tries = Array.from({ length: rule.of }, () => true);
    const keep = memoryKeep({
      placement: null,
      tries: {},
      tables: [2],
      tableTries: { '2': tries },
    });
    render(createElement(TimesTables, { keep }));
    const row = await screen.findByTestId('table-2');
    expect(row.querySelector('[data-testid="table-strip"]')).not.toBeNull();
    expect(cellsOf(row).every((c) => c.dataset.state === 'known')).toBe(true);
    expect(row).not.toHaveTextContent('more right in Math');
  });

  it('shows 13 new cells and no error for a keep with no tablePath', async () => {
    const keep = memoryKeep({ placement: null, tries: {}, tables: [2] });
    render(createElement(TimesTables, { keep }));
    const row = await screen.findByTestId('table-2');
    const cells = cellsOf(row);
    expect(cells).toHaveLength(13);
    expect(cells.every((c) => c.dataset.state === 'new')).toBe(true);
    expect(row.querySelector('[data-testid="table-words"]')).toHaveTextContent('You know 0 of 13.');
  });

  it('shows no strip on a table that is not open', async () => {
    const keep = memoryKeep({ placement: null, tries: {}, tables: [2] });
    render(createElement(TimesTables, { keep }));
    const locked = await screen.findByTestId('table-4');
    expect(locked.querySelector('[data-testid="table-strip"]')).toBeNull();
  });

  it('puts the key of four cells under the chips', async () => {
    render(
      createElement(TimesTables, {
        keep: memoryKeep({ placement: null, tries: {}, tables: [2] }),
      }),
    );
    const key = await screen.findByTestId('strip-key');
    expect(key).toHaveTextContent('Know it');
    expect(key).toHaveTextContent('Nearly');
    expect(key).toHaveTextContent('Look again');
    expect(key).toHaveTextContent('New');
    const chips = screen.getByRole('group', { name: 'Show' });
    expect(chips.compareDocumentPosition(key) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('solid-round.ts: the held aim', () => {
  beforeEach(() => clearAim());

  it('holds none until one is held, and can be looked at again and again', () => {
    expect(peekAim()).toBeUndefined();
    holdAim({ table: 4 });
    expect(peekAim()).toEqual({ table: 4 });
    expect(peekAim()).toEqual({ table: 4 });
  });

  it('a later aim replaces an earlier one, and clearing lets go', () => {
    holdAim({ table: 4 });
    holdAim({ table: 7 });
    expect(peekAim()).toEqual({ table: 7 });
    clearAim();
    expect(peekAim()).toBeUndefined();
  });

  it('holds only a whole table from 0 to 12', () => {
    expect(tidyAim({ table: 12 })).toEqual({ table: 12 });
    expect(tidyAim({ table: 13 })).toBeNull();
    expect(tidyAim({ table: 2.5 })).toBeNull();
    holdAim({ table: 13 });
    expect(peekAim()).toBeUndefined();
  });

  it('opens Math with the aim held, and holds nothing when there is no Math to open', () => {
    const open = vi.fn();
    expect(openSolidRound(4, open)).toBe(true);
    expect(open).toHaveBeenCalledExactlyOnceWith('maths-home');
    expect(peekAim()).toEqual({ table: 4 });
    clearAim();
    expect(openSolidRound(13, open)).toBe(false);
    expect(peekAim()).toBeUndefined();
  });

  it('words the button and the promise from the numbers it is given', () => {
    expect(makeSolidLabel(4)).toBe('Make ×4 solid');
    expect(promiseLine({ table: 4, right: 4, of: 5 })).toBe('5 questions. 4 right makes ×4 solid.');
    expect(promiseLine({ table: 7, right: 3, of: 4 })).toBe('4 questions. 3 right makes ×7 solid.');
  });
});

describe('"Make ×4 solid" on the list (mw-g2cslw4.43)', () => {
  const keepWith = () =>
    memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': [true, true, true, true, true] } });

  it('is a quiet button on every open table that is not solid, and on no other', async () => {
    render(createElement(TimesTables, { keep: keepWith(), onMakeSolid: vi.fn() }));
    await screen.findByTestId('table-2');
    expect(within(screen.getByTestId('table-2')).getByRole('button', { name: 'Make ×2 solid' })).toBeInTheDocument();
    expect(within(screen.getByTestId('table-3')).getByRole('button', { name: 'Make ×3 solid' })).toBeInTheDocument();
    // solid, locked: none
    expect(within(screen.getByTestId('table-1')).queryByRole('button', { name: /^Make/ })).toBeNull();
    expect(within(screen.getByTestId('table-4')).queryByRole('button', { name: /^Make/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Make ×\d+ solid$/ })).toHaveLength(2);
  });

  it('a tap asks for the aimed round of that table', async () => {
    const onMakeSolid = vi.fn();
    render(createElement(TimesTables, { keep: keepWith(), onMakeSolid }));
    await screen.findByTestId('table-3');
    await act(async () => void fireEvent.click(within(screen.getByTestId('table-3')).getByRole('button', { name: 'Make ×3 solid' })));
    expect(onMakeSolid).toHaveBeenCalledExactlyOnceWith(3);
  });

  it('is not drawn when the screen has nowhere to take it', async () => {
    render(createElement(TimesTables, { keep: keepWith() }));
    await screen.findByTestId('table-2');
    expect(screen.queryByRole('button', { name: /^Make ×/ })).toBeNull();
  });
});

// "Playground" on the list (docs/times-tables-playground.md, Story 6, mw-g2cslw4.58): the second door, which asks nothing of the child. It sits in the
// heading's row of the list alone, and opens on 2 rows of the newest open table (2 × 3 when none is open).
describe('"Playground" on the list (mw-g2cslw4.58)', () => {
  let restoreDialog: (() => void) | undefined;
  beforeEach(() => {
    restoreDialog = installDialog(); // jsdom has no modal <dialog>
  });
  afterEach(() => {
    cleanup(); // unmount a playground left open while the dialog's methods are still there
    restoreDialog?.();
  });

  const click = async (element: HTMLElement): Promise<void> => {
    await act(async () => void fireEvent.click(element));
  };
  const listWith = async (tables: number[]): Promise<void> => {
    render(createElement(TimesTables, { keep: memoryKeep({ placement: null, tries: {}, tables }) }));
    await screen.findByRole('list', { name: 'Times tables' });
  };
  const PLAYGROUND = { name: 'Playground' };

  it('shows "Playground" in the heading row of the list, after the name', async () => {
    await listWith([1, 2, 5]);
    const button = screen.getByRole('button', PLAYGROUND);
    const heading = screen.getByRole('heading', { name: 'Times tables' });
    expect(button.parentElement).toBe(heading.parentElement);
    expect(heading.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('opens on 2 rows of the newest open table: with x1, x2 and x5 open it is 2 × 5 = 10', async () => {
    await listWith([1, 2, 5]);
    await click(screen.getByRole('button', PLAYGROUND));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('playground-fact')).toHaveTextContent('2 × 5 = 10');
  });

  it('opens on 2 × 3 = 6 when no table is open', async () => {
    await listWith([]);
    await click(screen.getByRole('button', PLAYGROUND));
    expect(screen.getByTestId('playground-fact')).toHaveTextContent('2 × 3 = 6');
  });

  it('asks nothing of him and writes nothing to the keep', async () => {
    const keep = memoryKeep({ placement: null, tries: {}, tables: [1, 2, 5] });
    const before = JSON.stringify(await keep.load());
    render(createElement(TimesTables, { keep }));
    await click(await screen.findByRole('button', PLAYGROUND));
    await click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Done' }));
    expect(JSON.stringify(await keep.load())).toBe(before);
  });

  it('shows the list again on Done, with the playground gone', async () => {
    await listWith([1, 2, 5]);
    await click(screen.getByRole('button', PLAYGROUND));
    await click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('list', { name: 'Times tables' })).toBeInTheDocument();
    expect(screen.getByRole('button', PLAYGROUND)).toBeInTheDocument();
  });

  it('is not in the heading of Learn, Drill or Fill on a table', async () => {
    for (const word of ['Learn', 'Drill', 'Fill']) {
      cleanup();
      await listWith([4]);
      await click(screen.getByRole('button', { name: `${word} the ×4 table` }));
      expect(screen.getByRole('heading', { name: 'The 4 times table' })).toBeInTheDocument();
      expect(screen.queryByRole('button', PLAYGROUND)).toBeNull();
    }
  });
});

// "Find it in the x4 table" (mw-g2cslw4.57): Learn lights the rows the held place names and brings the first into view, and Math's button holds that place.
describe('Learn with lit rows', () => {
  const learnOn = async (lit: number[] | undefined, table = 4) => {
    holdPlace({ mode: 'learn', table, ...(lit ? { lit } : {}) });
    render(createElement(TimesTables, { keep: memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3, 4] }) }));
    await screen.findByRole('heading', { name: `The ${table} times table` });
    await screen.findAllByRole('button', { name: /× [01]\b/ }); // the screen is drawn: a card (4 × 1) or a row
    // with no lit row Learn opens on its cards (learn-cards.test.tsx): the whole table is a tap away
    const whole = screen.queryByRole('button', { name: 'See the whole table' });
    if (whole) await act(async () => void fireEvent.click(whole));
    return within(await screen.findByRole('list', { name: `The ${table} times table` }));
  };
  const litRows = (list: ReturnType<typeof within>) => list.getAllByRole('listitem').filter((li: HTMLElement) => li.getAttribute('data-lit') === 'true');

  it('a held place of Learn on ×4 with row 2 lit opens Learn with that one row marked lit and all 13 drawn', async () => {
    const list = await learnOn([2]);
    expect(list.getAllByRole('listitem')).toHaveLength(13);
    const lit = litRows(list);
    expect(lit).toHaveLength(1);
    expect(lit[0]).toHaveTextContent('4 × 2');
    expect(within(lit[0]).getByRole('button')).toHaveAttribute('aria-current', 'true');
  });

  it('a lit row that is not of the table is dropped', async () => {
    const list = await learnOn([2, 13]);
    expect(list.getAllByRole('listitem')).toHaveLength(13);
    expect(litRows(list)).toHaveLength(1);
    cleanup();
    const none = await learnOn([14]);
    expect(litRows(none)).toHaveLength(0);
  });

  it('with no lit rows none is marked', async () => {
    const list = await learnOn(undefined);
    expect(litRows(list)).toHaveLength(0);
  });

  it('brings the first lit row into view', async () => {
    const scrolled = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled(this);
    };
    try {
      await learnOn([6, 2]);
      expect(scrolled).toHaveBeenCalledTimes(1);
      expect(scrolled.mock.calls[0][0]).toHaveTextContent('4 × 2');
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('is taken once: the screen read it and let it go, and it writes nothing to the keep', async () => {
    const keep = memoryKeep({ placement: null, tries: {}, tables: [4] });
    const before = JSON.stringify(await keep.load());
    holdPlace({ mode: 'learn', table: 4, lit: [2] });
    render(createElement(TimesTables, { keep }));
    await screen.findByRole('list', { name: 'The 4 times table' });
    expect(peekPlace()).toBe(LIST_PLACE);
    expect(JSON.stringify(await keep.load())).toBe(before);
  });
});

describe('"Find it in the x4 table" from Math (mw-g2cslw4.57)', () => {
  let restoreDialog: (() => void) | undefined;
  beforeEach(() => {
    restoreDialog = installDialog();
  });
  afterEach(() => {
    cleanup();
    restoreDialog?.();
  });

  const asking: MathsFlow = (() => {
    const question: MathsQuestion = {
      key: 'fake:2 × 4',
      stage: 'frontier',
      nodeId: 'times-tables',
      nodeName: 'Times tables',
      form: 'type',
      item: { problem: '2 × 4 = ?', answer: '8', hint: 'Skip count by either number.', table: 4 },
    };
    return {
      question: async () => question,
      answer: async (given) => ({ right: given.trim() === '8', counted: given.trim() === '8', nodeId: 'times-tables', stage: 'frontier', solid: false, placementOver: false }),
    };
  })();

  const wrongTwoByFour = async (tables: number[], open: (view: string) => void) => {
    const keep = memoryKeep({ placement: null, tries: {}, tables });
    await act(async () => void render(createElement(MathsWorld, { flow: asking, keep, forms: ['type'], onLookUp: (place) => openLookup(place, open) })));
    await screen.findByText('2 × 4 = ?');
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '9' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Check' })));
    await act(async () => void fireEvent.click(await screen.findByRole('button', { name: 'Visualize it' })));
  };

  it('a tap holds Learn on ×4 with row 2 lit and opens the Times tables view', async () => {
    const open = vi.fn();
    await wrongTwoByFour([4], open);
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Find it in the x4 table' })));
    expect(peekPlace()).toEqual({ mode: 'learn', table: 4, lit: [2] });
    expect(open).toHaveBeenCalledExactlyOnceWith('times-tables');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('has no button when neither ×2 nor ×4 is open, and x2 when only ×2 is', async () => {
    await wrongTwoByFour([3], vi.fn());
    expect(screen.queryByRole('button', { name: /^Find it in/ })).toBeNull();
    cleanup();
    await wrongTwoByFour([2], vi.fn());
    expect(screen.getByRole('button', { name: 'Find it in the x2 table' })).toBeInTheDocument();
  });

  it('on the list, the Playground door finds the fact in Learn with its row lit', async () => {
    render(createElement(TimesTables, { keep: memoryKeep({ placement: null, tries: {}, tables: [1, 2, 5] }) }));
    const door = await screen.findByRole('button', { name: 'Playground' });
    await act(async () => void fireEvent.click(door));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Find it in the x5 table' })));
    expect(screen.queryByRole('dialog')).toBeNull();
    const list = within(screen.getByRole('list', { name: 'The 5 times table' }));
    const lit = list.getAllByRole('listitem').filter((li) => li.getAttribute('data-lit') === 'true');
    expect(lit).toHaveLength(1);
    expect(lit[0]).toHaveTextContent('5 × 2');
  });
});

// "Time me" on the list (docs/times-tables-path.md, Part 2, Time me; mw-g2cslw4.72): drawn only on a table that is solid, has no row marked look again, and while a grown-up has not
// switched Time me off; his best stands beside the word Solid.
describe('"Time me" on the list (mw-g2cslw4.72)', () => {
  const solidTries = (): boolean[] => Array.from({ length: timesTablesRule().of }, () => true);
  const keepOf = (extra: Record<string, unknown> = {}) =>
    memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': solidTries(), '2': [true] }, ...extra });
  const BEST = { right: 13, of: 13, ms: 41000, at: 9 };
  const withBest = (best = BEST): FactsKept => ({ facts: {}, times: { '1': { best, runs: [best] } } });

  it('is a quiet button on a solid table and on no table that is learning or locked', async () => {
    render(createElement(TimesTables, { keep: keepOf(), facts: memoryFactStore() }));
    await screen.findByTestId('table-1');
    expect(within(screen.getByTestId('table-1')).getByRole('button', { name: /^Time me/ })).toBeInTheDocument();
    expect(within(screen.getByTestId('table-2')).queryByRole('button', { name: /^Time me/ })).toBeNull();
    expect(within(screen.getByTestId('table-4')).queryByRole('button', { name: /^Time me/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Time me/ })).toHaveLength(1);
  });

  it('names its table in its accessible name, so a screen reader hears one button from the next (mw-g2cslw4.102)', async () => {
    render(createElement(TimesTables, { keep: keepOf({ tableTries: { '1': solidTries(), '3': solidTries(), '2': [true] } }), facts: memoryFactStore() }));
    await screen.findByTestId('table-1');
    expect(within(screen.getByTestId('table-1')).getByRole('button', { name: 'Time me on the ×1 table' })).toHaveTextContent('Time me');
    expect(within(screen.getByTestId('table-3')).getByRole('button', { name: 'Time me on the ×3 table' })).toHaveTextContent('Time me');
    const names = screen.getAllByRole('button', { name: /^Time me/ }).map((b) => b.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(names.length);
  });

  it('is not drawn on a solid table with a row marked look again', async () => {
    render(createElement(TimesTables, { keep: keepOf({ tablePath: { '1': { rows: { '3': 'missed', '4': 'known' } } } }), facts: memoryFactStore() }));
    await screen.findByTestId('table-1');
    expect(screen.queryByRole('button', { name: /^Time me/ })).toBeNull();
  });

  it('is drawn again when the rows marked look again are mended', async () => {
    render(createElement(TimesTables, { keep: keepOf({ tablePath: { '1': { rows: { '3': 'nearly', '4': 'known' } } } }), facts: memoryFactStore() }));
    await screen.findByTestId('table-1');
    expect(screen.getByRole('button', { name: /^Time me/ })).toBeInTheDocument();
  });

  it('is not drawn at all with Time me switched off, and then no best is shown either', async () => {
    render(createElement(TimesTables, { keep: keepOf({ timing: false }), facts: memoryFactStore(withBest()) }));
    await screen.findByTestId('table-1');
    expect(screen.queryByRole('button', { name: /^Time me/ })).toBeNull();
    expect(screen.getByTestId('table-1')).not.toHaveTextContent('best');
  });

  it('shows his best beside Solid: the time, or the count before a round with every answer right', async () => {
    render(createElement(TimesTables, { keep: keepOf(), facts: memoryFactStore(withBest()) }));
    const row = await screen.findByTestId('table-1');
    await act(async () => void (await Promise.resolve()));
    expect(row).toHaveTextContent('Solid');
    expect(row).toHaveTextContent('best 41 s');
    cleanup();
    render(createElement(TimesTables, { keep: keepOf(), facts: memoryFactStore(withBest({ right: 12, of: 13, ms: 30000, at: 9 })) }));
    expect(await screen.findByTestId('table-1')).toHaveTextContent('best 12 of 13');
  });

  it('shows no best on a table never timed', async () => {
    render(createElement(TimesTables, { keep: keepOf(), facts: memoryFactStore() }));
    expect(await screen.findByTestId('table-1')).not.toHaveTextContent('best');
  });

  it('a tap opens the ready card of that table, and tells the tutor, without a product', async () => {
    render(createElement(TimesTables, { keep: keepOf(), facts: memoryFactStore(withBest()) }));
    const button = await screen.findByRole('button', { name: /^Time me/ });
    await act(async () => void fireEvent.click(button));
    expect(await screen.findByText('13 questions. Right first, then fast.')).toBeInTheDocument();
    expect(screen.getByText('Your best: 13 of 13 in 41 seconds.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The 1 times table' })).toBeInTheDocument();
    expect(currentScreen()?.facts).toEqual(['Timing himself on the 1 times table']);
  });

  it('opens at a held place of Time me on a table', async () => {
    holdPlace({ mode: 'time', table: 1 });
    render(createElement(TimesTables, { keep: keepOf(), facts: memoryFactStore() }));
    expect(await screen.findByText('13 questions. Right first, then fast.')).toBeInTheDocument();
  });

  it('opens the list, not the clock, at a held place of Time me on a table that is learning, has a row to mend, or has Time me off', async () => {
    for (const [table, extra] of [
      [2, {}],
      [1, { tablePath: { '1': { rows: { '3': 'missed' } } } }],
      [1, { timing: false }],
    ] as const) {
      cleanup();
      holdPlace({ mode: 'time', table });
      render(createElement(TimesTables, { keep: keepOf(extra), facts: memoryFactStore() }));
      expect(await screen.findByRole('list', { name: 'Times tables' })).toBeInTheDocument();
      expect(screen.queryByText('13 questions. Right first, then fast.')).toBeNull();
    }
  });

  it('Done on the ready card leaves for the list', async () => {
    render(createElement(TimesTables, { keep: keepOf(), facts: memoryFactStore() }));
    const button = await screen.findByRole('button', { name: /^Time me/ });
    await act(async () => void fireEvent.click(button));
    const back = await screen.findByRole('button', { name: 'Go back' });
    await act(async () => void fireEvent.click(back));
    expect(await screen.findByRole('list', { name: 'Times tables' })).toBeInTheDocument();
  });

  it('words a best as the list shows it', () => {
    expect(bestWords({ right: 13, of: 13, ms: 41000 })).toBe('best 41 s');
    expect(bestWords({ right: 12, of: 13, ms: 30000 })).toBe('best 12 of 13');
    expect(bestWords({ right: 13, of: 13, ms: 72000 })).toBe('best 72 s');
    expect(bestWords({ right: 13, of: 13, ms: 100000 })).toBe('best 1 min 40 s');
  });
});

describe('the held place of Time me', () => {
  it('keeps the mode time only for a table', () => {
    expect(tidyPlace({ mode: 'time', table: 4 })).toEqual({ mode: 'time', table: 4 });
    expect(tidyPlace({ mode: 'time', table: 0 })).toEqual({ mode: 'time', table: 0 });
    expect(tidyPlace({ mode: 'time' })).toBe(LIST_PLACE);
    expect(tidyPlace({ mode: 'time', table: 13 })).toBe(LIST_PLACE);
    expect(tidyPlace({ mode: 'time', table: 2.5 })).toBe(LIST_PLACE);
  });

  it('carries no ring and no lit rows', () => {
    expect(tidyPlace({ mode: 'time', table: 4, ring: '4 × 2', lit: [2] })).toEqual({ mode: 'time', table: 4 });
  });
});

describe('the held place of the square', () => {
  it('keeps the mode facts with no table, and carries no table, ring or lit rows', () => {
    expect(tidyPlace({ mode: 'facts' })).toEqual({ mode: 'facts' });
    expect(tidyPlace({ mode: 'facts', table: 4, ring: '4 × 2', lit: [2] })).toEqual({ mode: 'facts' });
  });
});

// "All my facts" on the list (mw-g2cslw4.74): the quiet button in the heading's row opens the square of his facts, and Back returns to the list.
describe('"All my facts" on the list (mw-g2cslw4.74)', () => {
  const click = async (element: HTMLElement): Promise<void> => {
    await act(async () => void fireEvent.click(element));
  };
  const T0 = Date.UTC(2026, 11, 4, 9, 0, 0);
  const KEEP = { placement: null, tries: {}, tables: [1, 2, 7, 8] };
  const ALL_MY_FACTS = { name: 'All my facts' };
  const listWith = async (facts = memoryFactStore()): Promise<void> => {
    render(createElement(TimesTables, { keep: memoryKeep(KEEP), facts }));
    await screen.findByRole('list', { name: 'Times tables' });
  };

  it('is in the heading row of the list, after the name, and not in the heading of a table', async () => {
    await listWith();
    const button = screen.getByRole('button', ALL_MY_FACTS);
    const heading = screen.getByRole('heading', { name: 'Times tables' });
    expect(button.parentElement).toBe(heading.parentElement);
    expect(heading.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Learn the ×7 table' }));
    expect(screen.queryByRole('button', ALL_MY_FACTS)).toBeNull();
  });

  it('opens the square, drawn from the fact store, and Back returns to the list', async () => {
    const facts = memoryFactStore();
    await noteAnswers(facts, [{ fact: '4x7', right: false, how: 'recalled' }, { fact: '2x3', right: true, how: 'recalled' }], T0);
    await listWith(facts);
    await click(screen.getByRole('button', ALL_MY_FACTS));
    expect(screen.queryByRole('list', { name: 'Times tables' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'All my facts' })).toBeInTheDocument();
    expect(screen.getByTestId('square-words')).toHaveTextContent('You know 1 of the 91.');
    const square = screen.getByTestId('fact-square');
    expect(square.querySelectorAll('[data-cell]')).toHaveLength(169);
    expect(square.querySelector('[data-cell][data-row="7"][data-col="4"]')).toHaveAttribute('data-state', 'look-again');
    await click(screen.getByRole('button', { name: 'Go back' }));
    expect(screen.getByRole('list', { name: 'Times tables' })).toBeInTheDocument();
    expect(screen.queryByTestId('fact-square')).toBeNull();
  });

  it('lists a fact to look at only when one of its tables is open, and opens that table in Drill with the row ringed', async () => {
    const facts = memoryFactStore();
    // 7 × 8 has two open tables (×7, ×8); 4 × 6 has none of the open ones (×1, ×2, ×7, ×8)
    await noteAnswers(facts, [{ fact: '7x8', right: false, how: 'recalled' }, { fact: '4x6', right: false, how: 'recalled' }], T0);
    await listWith(facts);
    await click(screen.getByRole('button', ALL_MY_FACTS));
    const group = screen.getByRole('group', { name: 'Look again' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['7 × 8']);
    await click(within(group).getByRole('button'));
    expect(screen.getByRole('heading', { name: 'The 8 times table' })).toBeInTheDocument();
    expect(screen.getByTestId('row-8 × 7')).toHaveAttribute('data-ringed', 'true');
  });

  it('tells the tutor he is looking at his facts, with no product', async () => {
    await listWith();
    await click(screen.getByRole('button', ALL_MY_FACTS));
    expect(currentScreen()?.facts).toEqual(['Looking at all his facts']);
  });

  it('a held place of the facts opens the square', async () => {
    holdPlace({ mode: 'facts' });
    render(createElement(TimesTables, { keep: memoryKeep(KEEP), facts: memoryFactStore() }));
    expect(await screen.findByTestId('fact-square')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Times tables' })).toBeNull();
  });
});
