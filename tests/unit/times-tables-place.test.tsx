// tests/unit/times-tables-place.test.tsx: the held place of the Times tables screen (it is taken once, and only a whole table opens Learn), what a table that
// is not open waits for, and a screen opened at a held place (a tutor's "go" to one table) shows Learn on it, not the list.
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import type { Levels } from 'learn-kit/table';
import { LIST_PLACE, clearPlace, holdPlace, peekPlace, takePlace, tidyPlace } from '../../src/worlds/maths/times-tables-place';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { opensWhen } from '../../src/worlds/maths/times-tables-list';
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
