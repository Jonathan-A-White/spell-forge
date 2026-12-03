// tests/unit/practice-table.test.ts: which table "Practice the x4 table" opens for a times fact, the row it rings, and that a ring is kept only in Drill on a
// row of the table (mw-g2cslw4.6). The scenarios of features/times-tables.feature hold the screens.
import { beforeEach, describe, expect, it } from 'vitest';
import { practiceFor, practiceLabel } from '../../src/worlds/maths/practice-table';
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
