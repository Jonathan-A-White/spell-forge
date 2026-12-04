// tests/unit/practice-table.test.ts: which table "Practice the x4 table" opens for a times fact, the row it rings, and that a ring is kept only in Drill on a
// row of the table (mw-g2cslw4.6). The scenarios of features/times-tables.feature hold the screens.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lookupFor, lookupLabel, openLookup, openTablesOf, practiceFor, practiceLabel } from '../../src/worlds/maths/practice-table';
import type { Levels } from 'learn-kit/table';
import { tableNeed } from '../../src/learn/maths';
import { clearPlace, holdPlace, peekPlace, tidyPlace } from '../../src/worlds/maths/times-tables-place';

beforeEach(() => clearPlace());

describe('practiceFor', () => {
  it('names the table the fact was asked of and rings the other factor in it', () => {
    expect(practiceFor('2 × 4 = ?', 4)).toEqual({ table: 4, ring: '4 × 2' });
    expect(practiceFor('4 × 2 = ?', 4)).toEqual({ table: 4, ring: '4 × 2' });
    expect(practiceFor('2 × 4 = ?', 2)).toEqual({ table: 2, ring: '2 × 4' });
  });

  it('takes the larger factor when no table was asked, or the one asked is not in the fact', () => {
    expect(practiceFor('2 × 4 = ?')).toEqual({ table: 4, ring: '4 × 2' });
    expect(practiceFor('7 × 12 = ?', 3)).toEqual({ table: 12, ring: '12 × 7' });
    expect(practiceFor('6 × 6 = ?')).toEqual({ table: 6, ring: '6 × 6' });
  });

  it('is none for a problem that is not a times fact, or a factor over 12', () => {
    expect(practiceFor('What is 5 + 3?')).toBeNull();
    expect(practiceFor('13 × 2 = ?')).toBeNull();
    expect(practiceFor('A shop sells 24 apples in 3 bags.')).toBeNull();
  });

  it('words the button as the story says', () => {
    expect(practiceLabel(4)).toBe('Practice the x4 table');
  });
});

describe('a ring in the held place', () => {
  it('is kept in Drill on a row of the table', () => {
    holdPlace({ mode: 'drill', table: 4, ring: '4 × 2' });
    expect(peekPlace()).toEqual({ mode: 'drill', table: 4, ring: '4 × 2' });
  });

  it('is left out in Learn and Fill, and when it is not a row of the table', () => {
    expect(tidyPlace({ mode: 'learn', table: 4, ring: '4 × 2' })).toEqual({ mode: 'learn', table: 4 });
    expect(tidyPlace({ mode: 'fill', table: 4, ring: '4 × 2' })).toEqual({ mode: 'fill', table: 4 });
    expect(tidyPlace({ mode: 'drill', table: 4, ring: '5 × 2' })).toEqual({ mode: 'drill', table: 4 });
    expect(tidyPlace({ mode: 'drill', table: 4, ring: '4 × 13' })).toEqual({ mode: 'drill', table: 4 });
  });
});

// "Find it in the x4 table" (mw-g2cslw4.57): the table a picture's fact is looked up in, only an open one, and the place that lands on Learn with the row lit.
describe('lookupFor', () => {
  const two4 = { rows: 2, cols: 4 };

  it('names the table the fact was asked of when it is open, with the other number as the row', () => {
    expect(lookupFor(two4, [4], 4)).toEqual({ table: 4, row: 2 });
    expect(lookupFor(two4, [2, 4], 2)).toEqual({ table: 2, row: 4 });
  });

  it('takes the larger number when no table was asked, or the one asked is not in the picture', () => {
    expect(lookupFor(two4, [2, 4])).toEqual({ table: 4, row: 2 });
    expect(lookupFor({ rows: 3, cols: 6 }, [3, 6], 4)).toEqual({ table: 6, row: 3 });
    expect(lookupFor({ rows: 6, cols: 6 }, [6])).toEqual({ table: 6, row: 6 });
  });

  it('falls to the other number when the first choice is locked: ×4 locked and ×2 open is x2', () => {
    expect(lookupFor(two4, [2], 4)).toEqual({ table: 2, row: 4 });
    expect(lookupFor(two4, [2])).toEqual({ table: 2, row: 4 });
  });

  it('is none when neither table is open', () => {
    expect(lookupFor(two4, [], 4)).toBeNull();
    expect(lookupFor(two4, [3, 5, 12], 4)).toBeNull();
  });

  it('follows the picture: after a drag to 3 × 6 the asked ×4 is not in it', () => {
    expect(lookupFor({ rows: 3, cols: 6 }, [4])).toBeNull();
    expect(lookupFor({ rows: 3, cols: 6 }, [3, 4], 4)).toEqual({ table: 3, row: 6 });
  });

  it('words the button as the story says', () => {
    expect(lookupLabel(4)).toBe('Find it in the x4 table');
    expect(lookupLabel(12)).toBe('Find it in the x12 table');
  });
});

describe('openTablesOf', () => {
  it('is every table that is not "not yet": open to learn, or solid', () => {
    const levels = new Map([[tableNeed(2), 'solid'], [tableNeed(4), 'frontier'], [tableNeed(7), 'notYet']]) as Levels;
    expect(openTablesOf(levels)).toEqual([2, 4]);
  });
});

describe('openLookup', () => {
  it('holds Learn on the table with the row lit and opens the Times tables view', () => {
    const open = vi.fn();
    expect(openLookup({ table: 4, row: 2 }, open)).toBe(true);
    expect(peekPlace()).toEqual({ mode: 'learn', table: 4, lit: [2] });
    expect(open).toHaveBeenCalledWith('times-tables');
  });
});

describe('lit rows in the held place', () => {
  it('are kept in Learn, once each and in order, and only rows of the table', () => {
    expect(tidyPlace({ mode: 'learn', table: 4, lit: [7, 2, 2, 13, -1, 2.5] })).toEqual({ mode: 'learn', table: 4, lit: [2, 7] });
  });

  it('are dropped when none is a row, and left out in Drill and Fill', () => {
    expect(tidyPlace({ mode: 'learn', table: 4, lit: [13] })).toEqual({ mode: 'learn', table: 4 });
    expect(tidyPlace({ mode: 'learn', table: 4, lit: [] })).toEqual({ mode: 'learn', table: 4 });
    expect(tidyPlace({ mode: 'fill', table: 4, lit: [2] })).toEqual({ mode: 'fill', table: 4 });
    expect(tidyPlace({ mode: 'drill', table: 4, lit: [2] })).toEqual({ mode: 'drill', table: 4 });
  });
});
