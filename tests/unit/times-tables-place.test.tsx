// tests/unit/times-tables-place.test.tsx: the held place of the Times tables screen (it is taken once, and only a whole table opens Learn), what a table that
// is not open waits for, and a screen opened at a held place (a tutor's "go" to one table) shows Learn on it, not the list.
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import type { Levels } from 'learn-kit/table';
import { LIST_PLACE, clearPlace, holdPlace, peekPlace, takePlace, tidyPlace } from '../../src/worlds/maths/times-tables-place';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { howSolid, needLine, opensWhen, timesTablesRule } from '../../src/worlds/maths/times-tables-list';
import { memoryKeep } from '../../src/worlds/maths/maths-store';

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
    expect(tidyPlace({ mode: 'learn', table: 0 })).toEqual({ mode: 'learn', table: 0 });
    expect(tidyPlace({ mode: 'learn', table: 12 })).toEqual({ mode: 'learn', table: 12 });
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
    render(createElement(TimesTables, { keep: memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3, 4] }) }));
    expect(await screen.findByRole('list', { name: 'The 4 times table' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Times tables' })).toBeNull();
  });

  it('opens the list when nothing is held', async () => {
    render(createElement(TimesTables, { keep: memoryKeep() }));
    expect(await screen.findByRole('list', { name: 'Times tables' })).toBeInTheDocument();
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
    expect(needLine([true, true, true, true, false, false, false, false], { right: 4, of: 5 })).toBe('Solid at 4 of 5 right in Math: 1 so far');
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
    const keep = memoryKeep({ placement: null, tries: {}, tables: [2], tableTries: { '2': [false, true, true] } });
    render(createElement(TimesTables, { keep }));
    const row = await screen.findByTestId('table-2');
    expect(row).toHaveTextContent('Learning');
    expect(row).toHaveTextContent(`Solid at ${rule.right} of ${rule.of} right in Math: 2 so far`);
  });

  it('shows no need line on a solid table', async () => {
    const tries = Array.from({ length: rule.of }, () => true);
    const keep = memoryKeep({ placement: null, tries: {}, tables: [2], tableTries: { '2': tries } });
    render(createElement(TimesTables, { keep }));
    const row = await screen.findByTestId('table-2');
    expect(row).toHaveTextContent('Solid');
    expect(row).not.toHaveTextContent('so far');
  });

  it('says how a table goes solid when Solid only has none to list', async () => {
    render(createElement(TimesTables, { keep: memoryKeep({ placement: null, tries: {}, tables: [2] }) }));
    fireEvent.click(await screen.findByRole('button', { name: 'Solid only' }));
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('No table is solid yet.');
    expect(status).toHaveTextContent(howSolid(rule));
  });

  it('carries the same line on the table\'s own screen', async () => {
    holdPlace({ mode: 'learn', table: 2 });
    const keep = memoryKeep({ placement: null, tries: {}, tables: [2], tableTries: { '2': [true, true] } });
    render(createElement(TimesTables, { keep }));
    expect(await screen.findByText(`Solid at ${rule.right} of ${rule.of} right in Math: 2 so far`)).toBeInTheDocument();
  });
});
