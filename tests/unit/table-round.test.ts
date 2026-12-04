// tests/unit/table-round.test.ts: the pure round of a times table's Fill and Drill (mw-g2cslw4.25): the missed rows set, a missed-only round, repeat until none is missed.
import { describe, expect, it } from 'vitest';
import { gradeCell, placeTile, scoreOf, showTheRest, startFill, startRun } from 'learn-kit/table';
import { missRow, missedInFill, missedInRun, missedRun, roundEnd } from '../../src/worlds/maths/table-round';

const places = ['a', 'b', 'c', 'd'];
const cells = places.map((place, i) => ({ place, form: String(i * 4) }));
const inOrder = () => 0.999;

describe('the missed rows of a Fill round', () => {
  it('closes a row on a wrong tile: the row shows its product, its own tile leaves, the wrong tile stays', () => {
    const fill = startFill(cells, inOrder);
    const placed = placeTile(fill, 2, 'a'); // the tile of c on row a
    expect(placed.right).toBe(false);
    const next = missRow(placed.fill, 'a');
    expect(missedInFill(next)).toEqual(['a']);
    expect(next.tiles.map((t) => t.id).sort()).toEqual([1, 2, 3]); // a's own tile (0) is gone, c's is back on the tray
    // a closed row takes no second tile
    expect(placeTile(next, 2, 'a').changed).toBe(false);
    expect(placeTile(next, 0, 'a').changed).toBe(false);
  });

  it('finds the tile of a row by its place, even where two products are alike', () => {
    const alike = startFill([{ place: 'a', form: '0' }, { place: 'b', form: '0' }, { place: 'c', form: '0' }], inOrder);
    expect(missRow(alike, 'b').tiles.map((t) => t.id).sort()).toEqual([0, 2]);
  });

  it('leaves a row placed rightly, a row closed already and a row not in the run as they were', () => {
    const fill = startFill(cells, inOrder);
    const right = placeTile(fill, 0, 'a').fill;
    expect(missRow(right, 'a')).toBe(right);
    const closed = missRow(fill, 'b');
    expect(missRow(closed, 'b')).toBe(closed);
    expect(missRow(fill, 'zz')).toBe(fill);
  });

  it('counts the rows Show me filled as missed, in the table order', () => {
    let fill = missRow(placeTile(startFill(cells, inOrder), 3, 'c').fill, 'c');
    fill = placeTile(fill, 0, 'a').fill;
    expect(missedInFill(showTheRest(fill))).toEqual(['b', 'c', 'd']);
  });

  it('has no missed row when every tile is placed rightly', () => {
    let fill = startFill(cells, inOrder);
    cells.forEach((cell, id) => (fill = placeTile(fill, id, cell.place).fill));
    expect(missedInFill(fill)).toEqual([]);
  });
});

describe('a round of only the missed rows', () => {
  it('asks the missed rows and keeps the others shown', () => {
    const run = missedRun(places, ['b', 'd']);
    expect(run.asking).toEqual(['b', 'd']);
    expect([...run.kept]).toEqual(['a', 'c']);
    expect(run.graded.size).toBe(0);
  });

  it('repeats until none is missed: a row missed again stays for the next round, and the last right one ends it', () => {
    // round 1 (from Fill): b, c and d missed
    let run = missedRun(places, ['b', 'c', 'd']);
    run = gradeCell(gradeCell(gradeCell(run, 'b', true), 'c', false), 'd', true);
    expect(scoreOf(run).done).toBe(true);
    expect(missedInRun(run)).toEqual(['c']);
    // round 2: only c, which is missed again
    run = missedRun(places, missedInRun(run));
    expect(run.asking).toEqual(['c']);
    run = gradeCell(run, 'c', false);
    expect(missedInRun(run)).toEqual(['c']);
    // round 3: c is right, and nothing is left
    run = gradeCell(missedRun(places, missedInRun(run)), 'c', true);
    expect(missedInRun(run)).toEqual([]);
    expect(roundEnd(places.length, missedInRun(run).length).allDone).toBe(true);
  });

  it('is empty-handed for a table with nothing missed', () => {
    expect(missedRun(places, []).asking).toEqual([]);
    expect(missedInRun(startRun(places))).toEqual([]);
  });
});

describe('what a round says at its end', () => {
  it('counts right and missed, and names the button with the number missed', () => {
    expect(roundEnd(13, 3)).toEqual({ right: 10, missed: 3, allDone: false, line: '10 right, 3 missed', again: 'Drill the ones I missed (3)' });
  });
  it('says All done! and offers no button when nothing was missed', () => {
    expect(roundEnd(13, 0)).toEqual({ right: 13, missed: 0, allDone: true, line: 'All done!', again: null });
  });
});
