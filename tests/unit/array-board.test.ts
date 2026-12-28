// The array board's rules (docs/times-tables-playground.md, Story 1): a fact as rows of dots, finger to peg and the snap with its give, the turn,
// the gutter's counts, the size of the board for a window, and the words of the picture. Pure code: no React, no layout.
import { describe, expect, it } from 'vitest';
import {
  GIVE_PX,
  LAYOUT,
  MAX_SIDE,
  MIN_PITCH,
  boardPitch,
  factFrom,
  gutterCounts,
  pegCenter,
  pointToFact,
  productOf,
  turn,
  type Fact,
} from '../../src/worlds/maths/playground/array-board';
import { factName, factSentence, imageLabel, pictureWords } from '../../src/worlds/maths/playground/playground-words';

const PITCH = 24;
const start: Fact = { rows: 5, cols: 5 };
const at = (x: number, y: number, current: Fact = start): Fact => pointToFact({ x, y }, PITCH, current);

describe('finger to peg', () => {
  it('a point at the middle of each corner peg gives 1 × 1, 1 × 12, 12 × 1 and 12 × 12', () => {
    const peg = (row: number, col: number) => ({
      x: (LAYOUT.left + col - 0.5) * PITCH,
      y: (LAYOUT.top + row - 0.5) * PITCH,
    });
    for (const [row, col] of [[1, 1], [1, 12], [12, 1], [12, 12]] as const) {
      const { x, y } = peg(row, col);
      expect(at(x, y)).toEqual({ rows: row, cols: col });
    }
  });

  it('a point on the top ruler gives no rows, and one on the left ruler none in a row', () => {
    const midBoard = (LAYOUT.left + 6.5) * PITCH;
    expect(at(midBoard, (LAYOUT.top / 2) * PITCH)).toEqual({ rows: 0, cols: 7 });
    expect(at((LAYOUT.left / 2) * PITCH, (LAYOUT.top + 6.5) * PITCH)).toEqual({ rows: 7, cols: 0 });
    // the corner of the two rulers is nothing in nothing
    expect(at(1, 1)).toEqual({ rows: 0, cols: 0 });
  });

  it('a point past the far edges gives 12, and one past the near edges gives 0', () => {
    expect(at(10_000, 10_000)).toEqual({ rows: MAX_SIDE, cols: MAX_SIDE });
    expect(at(-50, -50)).toEqual({ rows: 0, cols: 0 });
    // the gutter is past the board's far edge
    expect(at((LAYOUT.left + 12.8) * PITCH, (LAYOUT.top + 2.5) * PITCH)).toEqual({ rows: 3, cols: 12 });
  });

  it('every fact from 0 × 0 to 12 × 12 comes back from the middle of its own corner peg', () => {
    const other: Fact = { rows: 6, cols: 6 };
    for (let rows = 0; rows <= MAX_SIDE; rows += 1) {
      for (let cols = 0; cols <= MAX_SIDE; cols += 1) {
        const fact = { rows, cols };
        expect(pointToFact(pegCenter(fact, PITCH), PITCH, other), `${rows} × ${cols}`).toEqual(fact);
        expect(pointToFact(pegCenter(fact, PITCH), PITCH, fact)).toEqual(fact);
      }
    }
  });

  it('a point within the give of a line leaves the fact as it was', () => {
    // the line between column 5 and column 6 lies at left + 5 pitches
    const line = (LAYOUT.left + 5) * PITCH;
    const y = (LAYOUT.top + 4.5) * PITCH;
    const five: Fact = { rows: 5, cols: 5 };
    const six: Fact = { rows: 5, cols: 6 };
    expect(pointToFact({ x: line + GIVE_PX - 0.5, y }, PITCH, five)).toEqual(five);
    expect(pointToFact({ x: line + GIVE_PX + 0.5, y }, PITCH, five)).toEqual(six);
    // and coming back, the same give on the other side
    expect(pointToFact({ x: line - GIVE_PX + 0.5, y }, PITCH, six)).toEqual(six);
    expect(pointToFact({ x: line - GIVE_PX - 0.5, y }, PITCH, six)).toEqual(five);
    // rows have the same give
    const rowLine = (LAYOUT.top + 5) * PITCH;
    const x = (LAYOUT.left + 4.5) * PITCH;
    expect(pointToFact({ x, y: rowLine + GIVE_PX - 0.5 }, PITCH, five)).toEqual(five);
    expect(pointToFact({ x, y: rowLine + GIVE_PX + 0.5 }, PITCH, five)).toEqual({ rows: 6, cols: 5 });
  });

  it('the give is a few pixels, less than half of the smallest peg', () => {
    expect(GIVE_PX).toBeGreaterThan(0);
    expect(GIVE_PX).toBeLessThan(MIN_PITCH / 2);
  });

  it('a finger at rest on a line does not flicker between two facts', () => {
    const line = (LAYOUT.left + 3) * PITCH;
    const y = (LAYOUT.top + 2.5) * PITCH;
    let fact: Fact = { rows: 3, cols: 3 };
    for (const jitter of [0, 1, -1, 2, -2, 1, 0, -1]) fact = pointToFact({ x: line + jitter, y }, PITCH, fact);
    expect(fact).toEqual({ rows: 3, cols: 3 });
  });
});

describe('the rows of a fact', () => {
  it('reads a times fact the way it is written: a × b is a rows of b', () => {
    expect(factFrom('2 × 4 = ?')).toEqual({ rows: 2, cols: 4 });
    expect(factFrom('12 × 0 = ?')).toEqual({ rows: 12, cols: 0 });
  });

  it('is null for a problem that is no times fact', () => {
    expect(factFrom('2 + 4 = ?')).toBeNull();
    expect(factFrom('13 × 4 = ?')).toBeNull();
    expect(factFrom('what is two times four')).toBeNull();
    expect(factFrom('')).toBeNull();
  });

  it('the product is rows times in a row', () => {
    expect(productOf({ rows: 2, cols: 4 })).toBe(8);
    expect(productOf({ rows: 0, cols: 5 })).toBe(0);
  });
});

describe('the gutter and the turn', () => {
  it('the gutter of 2 × 4 is 4, 8, and of no rows is empty', () => {
    expect(gutterCounts({ rows: 2, cols: 4 })).toEqual([4, 8]);
    expect(gutterCounts({ rows: 0, cols: 5 })).toEqual([]);
    expect(gutterCounts({ rows: 3, cols: 0 })).toEqual([0, 0, 0]);
    expect(gutterCounts({ rows: 12, cols: 12 }).at(-1)).toBe(144);
  });

  it('the turn of 2 × 4 is 4 × 2, and twice is itself', () => {
    expect(turn({ rows: 2, cols: 4 })).toEqual({ rows: 4, cols: 2 });
    expect(turn(turn({ rows: 2, cols: 4 }))).toEqual({ rows: 2, cols: 4 });
    expect(productOf(turn({ rows: 7, cols: 9 }))).toBe(63);
  });
});

describe('the size of the board for a window', () => {
  it('is 22, 24 and 26 px a peg at 360 × 740, 390 × 844 and 412 × 892', () => {
    expect(boardPitch(360, 740)).toBe(22);
    expect(boardPitch(390, 844)).toBe(24);
    expect(boardPitch(412, 892)).toBe(26);
  });

  it('is never under 18 px, and the height can make it smaller than the width allows', () => {
    expect(boardPitch(200, 300)).toBe(MIN_PITCH);
    expect(MIN_PITCH).toBe(18);
    // a phone on its side: wide, but short
    expect(boardPitch(844, 390)).toBeLessThan(boardPitch(390, 844));
    expect(boardPitch(844, 390)).toBeGreaterThanOrEqual(MIN_PITCH);
  });
});

describe('the words of the picture', () => {
  it('3 rows of 4', () => expect(pictureWords({ rows: 3, cols: 4 })).toBe('3 rows of 4'));
  it('1 row of 4', () => expect(pictureWords({ rows: 1, cols: 4 })).toBe('1 row of 4'));
  it('3 rows of 1', () => expect(pictureWords({ rows: 3, cols: 1 })).toBe('3 rows of 1'));
  it('a square says so', () => expect(pictureWords({ rows: 4, cols: 4 })).toBe('4 rows of 4. A square.'));
  it('no rows', () => expect(pictureWords({ rows: 0, cols: 5 })).toBe('No rows. No dots.'));
  it('no rows and nothing in a row is still no rows', () => expect(pictureWords({ rows: 0, cols: 0 })).toBe('No rows. No dots.'));
  it('rows with nothing in them', () => {
    expect(pictureWords({ rows: 3, cols: 0 })).toBe('3 empty rows. No dots.');
    expect(pictureWords({ rows: 1, cols: 0 })).toBe('1 empty row. No dots.');
  });
  it('just turned, until he next moves it', () => {
    expect(pictureWords({ rows: 4, cols: 3 }, { turned: true })).toBe('Turned. Still 12.');
    expect(pictureWords({ rows: 4, cols: 2 }, { turned: true })).toBe('Turned. Still 8.');
  });
  it('is short, true, American and without an exclamation mark', () => {
    for (let rows = 0; rows <= MAX_SIDE; rows += 1) {
      for (let cols = 0; cols <= MAX_SIDE; cols += 1) {
        for (const turned of [false, true]) {
          const words = pictureWords({ rows, cols }, { turned });
          expect(words).not.toMatch(/!/);
          expect(words.length).toBeLessThan(40);
        }
      }
    }
  });

  // the line under the fact keeps the height of the 12 × 12 sentence (Playground.tsx), so a longer one would move the board (mw-r3lxnc9.102)
  it('no sentence, turned or not, has more letters than that of 12 × 12', () => {
    const widest = pictureWords({ rows: MAX_SIDE, cols: MAX_SIDE }).length;
    for (let rows = 0; rows <= MAX_SIDE; rows += 1) {
      for (let cols = 0; cols <= MAX_SIDE; cols += 1) {
        for (const turned of [false, true]) {
          const words = pictureWords({ rows, cols }, { turned });
          expect(words.length, words).toBeLessThanOrEqual(widest);
        }
      }
    }
  });

  it('the image is labelled with the picture and the total', () => {
    expect(imageLabel({ rows: 2, cols: 4 })).toBe('2 rows of 4 dots, 8 in all');
    expect(imageLabel({ rows: 1, cols: 1 })).toBe('1 row of 1 dot, 1 in all');
    expect(imageLabel({ rows: 0, cols: 5 })).toBe('No rows, no dots');
    expect(imageLabel({ rows: 3, cols: 0 })).toBe('3 empty rows, no dots');
  });

  it('names a fact and writes it out', () => {
    expect(factName({ rows: 2, cols: 4 })).toBe('2 × 4');
    expect(factSentence({ rows: 2, cols: 4 })).toBe('2 × 4 = 8');
  });
});
