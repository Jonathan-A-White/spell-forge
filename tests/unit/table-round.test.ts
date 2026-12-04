// tests/unit/table-round.test.ts: the round of a times table's Fill (mw-g2cslw4.25): a wrong placement marks its row missed for the round and the row takes no more tries, the round
// is done when every row is right or missed, and the next round asks only the missed rows, again and again until none is missed. Drill's own round is learn-kit/table's
// (drillMissed), which the same last test walks through to the end.
import { describe, expect, it } from 'vitest';
import { drillMissed, gradeCell, scoreOf, startRun } from 'learn-kit/table';
import { countLine, drillMissedLabel, missRow, missedPlaces, rightRow, roundScore, settled, startRound } from '../../src/worlds/maths/table-round';

const rows = ['4 × 0', '4 × 1', '4 × 2', '4 × 3'];

describe('a round of rows', () => {
  it('starts with nothing right or missed, and is not done', () => {
    const score = roundScore(startRound(rows));
    expect(score).toEqual({ right: 0, of: 4, missed: [], done: false });
  });

  it('keeps the missed rows set, in the table order, whichever order they were missed in', () => {
    let round = startRound(rows);
    round = missRow(round, '4 × 3');
    round = rightRow(round, '4 × 1');
    round = missRow(round, '4 × 0');
    expect(missedPlaces(round)).toEqual(['4 × 0', '4 × 3']);
    expect(roundScore(round)).toEqual({ right: 1, of: 4, missed: ['4 × 0', '4 × 3'], done: false });
  });

  it('is done when every row is right or missed', () => {
    let round = startRound(rows);
    for (const place of rows.slice(0, 3)) round = rightRow(round, place);
    expect(roundScore(round).done).toBe(false);
    round = missRow(round, rows[3]);
    expect(roundScore(round)).toEqual({ right: 3, of: 4, missed: ['4 × 3'], done: true });
  });

  it('takes no second try: a row settled stays as it was settled', () => {
    let round = missRow(startRound(rows), '4 × 2');
    expect(settled(round, '4 × 2')).toBe(true);
    expect(rightRow(round, '4 × 2')).toBe(round);
    round = rightRow(round, '4 × 1');
    expect(missRow(round, '4 × 1')).toBe(round);
  });

  it('ignores a row the round does not ask', () => {
    const round = startRound(rows);
    expect(rightRow(round, '4 × 9')).toBe(round);
    expect(missRow(round, '4 × 9')).toBe(round);
    expect(settled(round, '4 × 9')).toBe(false);
  });

  it('a round with no rows is never done', () => {
    expect(roundScore(startRound([])).done).toBe(false);
  });
});

describe('the words of a round end', () => {
  it('counts the right and the missed, and names the button with the missed count', () => {
    expect(countLine(9, 3)).toBe('9 right, 3 missed');
    expect(countLine(13, 0)).toBe('13 right, 0 missed');
    expect(drillMissedLabel(3)).toBe('Drill the ones I missed (3)');
  });
});

describe('the missed-only round, again and again until every row is right', () => {
  it('asks only the missed rows, and a row missed again stays for the next round', () => {
    let round = startRound(rows);
    round = rightRow(round, '4 × 0');
    round = missRow(round, '4 × 1');
    round = missRow(round, '4 × 2');
    round = rightRow(round, '4 × 3');
    // round 2: exactly the two missed
    expect(missedPlaces(round)).toEqual(['4 × 1', '4 × 2']);
    let again = startRound(missedPlaces(round));
    expect(roundScore(again).of).toBe(2);
    again = rightRow(again, '4 × 1');
    again = missRow(again, '4 × 2');
    // round 3: only the one still missed
    expect(missedPlaces(again)).toEqual(['4 × 2']);
    let last = startRound(missedPlaces(again));
    last = rightRow(last, '4 × 2');
    // nothing left: done, and none missed
    expect(roundScore(last)).toEqual({ right: 1, of: 1, missed: [], done: true });
    expect(missedPlaces(last)).toEqual([]);
  });

  it("is what learn-kit's drillMissed does for Drill: each round asks the missed, until the missed are none", () => {
    let drill = startRun(rows);
    for (const place of rows) drill = gradeCell(drill, place, place === '4 × 0' || place === '4 × 3');
    expect(scoreOf(drill).missed).toEqual(['4 × 1', '4 × 2']);
    drill = drillMissed(drill);
    expect(drill.asking).toEqual(['4 × 1', '4 × 2']);
    drill = gradeCell(gradeCell(drill, '4 × 1', true), '4 × 2', false);
    drill = drillMissed(drill);
    expect(drill.asking).toEqual(['4 × 2']);
    drill = gradeCell(drill, '4 × 2', true);
    expect(scoreOf(drill)).toEqual({ had: 1, of: 1, missed: [], done: true });
  });
});
