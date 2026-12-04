// mw-g2cslw4.40, AC1 to AC3: the times tables' path as pure code (src/learn/maths/times-table-path.ts, docs/times-tables-path.md Story 1): the bites and the ladder,
// the thresholds, the one rule that moves a mark, the pieces a round passes and holds, the next step and the steps left to solid.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BITES,
  LADDER,
  PATH_RULES,
  holdFromRound,
  ladderOf,
  markCounts,
  nextOnLadder,
  nextStep,
  raiseMark,
  rightsToSolid,
  type Piece,
  type RowMark,
  type TablePathState,
} from '../../src/learn/maths/times-table-path';
import { mathsGraph, type MathsNode, type SolidRule } from '../../src/learn/maths';
import { triesSolid } from '../../src/worlds/maths/maths-flow';
import { triesSolid as spellingTriesSolid } from '../../src/worlds/spelling/spelling-flow';
import { triesSolid as learnTriesSolid } from '../../src/learn/solid-rule';

const rule = (mathsGraph.byId.get('times-tables') as MathsNode).solid;

describe('the ladder (AC1)', () => {
  it('from BITES is 0-3, 4-6, 0-6, 7-10, 0-10, 11-12, 0-12', () => {
    expect(BITES).toEqual([[0, 3], [4, 6], [7, 10], [11, 12]]);
    expect(LADDER).toEqual([[0, 3], [4, 6], [0, 6], [7, 10], [0, 10], [11, 12], [0, 12]]);
    expect(ladderOf(BITES)).toEqual(LADDER);
  });

  it('other bites make another ladder', () => {
    expect(ladderOf([[0, 2], [3, 5], [6, 9]])).toEqual([[0, 2], [3, 5], [0, 5], [6, 9], [0, 9]]);
    expect(ladderOf([[0, 12]])).toEqual([[0, 12]]);
    expect(ladderOf([])).toEqual([]);
  });
});

/** The first answers of a whole-table round: every row right but the missed ones. */
function whole(missed: readonly number[]): Record<string, boolean> {
  const first: Record<string, boolean> = {};
  for (let row = 0; row <= 12; row += 1) first[String(row)] = !missed.includes(row);
  return first;
}
/** The first answers of a round of rows from to: every one right but the missed ones. */
function span(from: number, to: number, missed: readonly number[]): Record<string, boolean> {
  const first: Record<string, boolean> = {};
  for (let row = from; row <= to; row += 1) first[String(row)] = !missed.includes(row);
  return first;
}

describe('passing, holding, joining: the worked examples (AC1)', () => {
  it('the whole table, all right: [[0,12]]', () => {
    expect(holdFromRound(whole([]), [])).toEqual([[0, 12]]);
  });
  it('the whole table, row 8 missed: [[0,12]] (12 of 13)', () => {
    expect(holdFromRound(whole([8]), [])).toEqual([[0, 12]]);
  });
  it('the whole table, rows 8 and 12 missed: [[0,10]]', () => {
    expect(holdFromRound(whole([8, 12]), [])).toEqual([[0, 10]]);
  });
  it('the whole table, rows 7, 8, 9 missed: [[0,6],[11,12]]', () => {
    expect(holdFromRound(whole([7, 8, 9]), [])).toEqual([[0, 6], [11, 12]]);
  });
  it('the whole table, rows 1, 5, 9 missed: [[11,12]]', () => {
    expect(holdFromRound(whole([1, 5, 9]), [])).toEqual([[11, 12]]);
  });
  it('4 to 6 with [[0,3]] held, all right: [[0,3],[4,6]], side by side and not joined', () => {
    expect(holdFromRound(span(4, 6, []), [[0, 3]])).toEqual([[0, 3], [4, 6]]);
  });
  it('0 to 6 with [[0,3],[4,6]] held, row 5 missed: [[0,6]]', () => {
    expect(holdFromRound(span(0, 6, [5]), [[0, 3], [4, 6]])).toEqual([[0, 6]]);
  });
  it('a bite missed once is not passed, and a round that did not ask a row of a piece does not pass it', () => {
    expect(holdFromRound(span(0, 3, [2]), [])).toEqual([]);
    expect(holdFromRound(span(0, 2, []), [])).toEqual([]);
  });
  it('a different set of rules and bites gives another hold', () => {
    const rules = { ...PATH_RULES, pass: { piece: 3, bite: 0 } };
    expect(holdFromRound(whole([5, 6, 7, 8]), [])).toEqual([[0, 3], [11, 12]]);
    expect(holdFromRound(whole([5, 6, 7, 8]), [], { rules })).toEqual([[0, 6], [11, 12]]);
    expect(holdFromRound({ 0: true, 1: true, 2: true }, [], { bites: [[0, 2]] })).toEqual([[0, 2]]);
  });
});

describe('a held piece is never removed by a later round (AC1)', () => {
  it('whatever a later round answers, every piece held before is inside a piece held after', () => {
    const rounds: Record<string, boolean>[] = [];
    for (const missed of [[], [0], [1, 5, 9], [7, 8, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]) {
      rounds.push(whole(missed));
    }
    for (const [from, to] of LADDER) rounds.push(span(from, to, []), span(from, to, [from]));
    const holds: Piece[][] = [[], [[0, 3]], [[0, 3], [4, 6]], [[0, 6], [11, 12]], [[0, 12]], [[7, 10]]];
    for (const held of holds) {
      for (const round of rounds) {
        const after = holdFromRound(round, held);
        for (const [a, b] of held) expect(after.some(([c, d]) => c <= a && b <= d)).toBe(true);
        // only the largest are kept, lowest first
        for (const [i, [a, b]] of after.entries()) {
          expect(after.some(([c, d], j) => j !== i && c <= a && b <= d)).toBe(false);
          if (i > 0) expect(a).toBeGreaterThan(after[i - 1][0]);
        }
      }
    }
  });

  it('a round with every row missed leaves the held pieces as they were', () => {
    expect(holdFromRound(whole([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), [[0, 6], [11, 12]])).toEqual([[0, 6], [11, 12]]);
  });

  it('does not change the list it was given', () => {
    const held: Piece[] = [[0, 3]];
    holdFromRound(span(4, 6, []), held);
    expect(held).toEqual([[0, 3]]);
  });
});

describe('raiseMark (AC1)', () => {
  const marks: (RowMark | undefined)[] = [undefined, 'missed', 'nearly', 'known'];
  const answers: RowMark[] = ['missed', 'nearly', 'known'];
  const expected: Record<string, RowMark> = {
    'undefined+missed': 'missed',
    'undefined+nearly': 'nearly',
    'undefined+known': 'known',
    'missed+missed': 'missed',
    'missed+nearly': 'nearly',
    'missed+known': 'known',
    'nearly+missed': 'missed',
    'nearly+nearly': 'nearly',
    'nearly+known': 'known',
    'known+missed': 'missed',
    'known+nearly': 'known',
    'known+known': 'known',
  };
  for (const mark of marks) {
    for (const answer of answers) {
      it(`${mark ?? 'new'} then ${answer} is ${expected[`${mark}+${answer}`]}`, () => {
        expect(raiseMark(mark, answer)).toBe(expected[`${mark}+${answer}`]);
      });
    }
  }
  it('a right answer never lowers a mark, and a wrong one always sets look again', () => {
    for (const mark of marks) {
      expect(raiseMark(mark, 'missed')).toBe('missed');
      const order = ['missed', 'nearly', 'known'];
      for (const answer of ['nearly', 'known'] as const) {
        expect(order.indexOf(raiseMark(mark, answer))).toBeGreaterThanOrEqual(order.indexOf(mark ?? 'missed'));
      }
    }
  });
});

describe('nextOnLadder (AC1)', () => {
  it('is the first step not inside a held piece', () => {
    expect(nextOnLadder([])).toEqual([0, 3]);
    expect(nextOnLadder([[0, 3]])).toEqual([4, 6]);
    expect(nextOnLadder([[0, 3], [4, 6]])).toEqual([0, 6]);
    expect(nextOnLadder([[0, 6]])).toEqual([7, 10]);
    expect(nextOnLadder([[0, 6], [11, 12]])).toEqual([7, 10]);
    expect(nextOnLadder([[0, 10]])).toEqual([11, 12]);
    expect(nextOnLadder([[11, 12]])).toEqual([0, 3]);
  });
  it('is null when the whole table is held', () => {
    expect(nextOnLadder([[0, 12]])).toBeNull();
  });
  it('reads another ladder', () => {
    expect(nextOnLadder([[0, 2]], ladderOf([[0, 2], [3, 5]]))).toEqual([3, 5]);
  });
});

/** A table state: marks by row, held, open and solid as given. */
function state(over: Partial<TablePathState> = {}): TablePathState {
  return { open: true, solid: false, marks: {}, held: [], ...over };
}
/** Marks of rows from to, all the one mark. */
function marked(mark: RowMark, ...rows: number[]): Record<string, RowMark> {
  return Object.fromEntries(rows.map((r) => [String(r), mark]));
}
const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('nextStep: every line of the table (AC1)', () => {
  it('line 1: a table that is not open has none', () => {
    expect(nextStep(state({ open: false }))).toEqual({ kind: 'none' });
    expect(nextStep(state({ open: false, solid: true, marks: marked('missed', 3) }))).toEqual({ kind: 'none' });
  });

  it('line 2: solid with no row marked look again has none', () => {
    expect(nextStep(state({ solid: true }))).toEqual({ kind: 'none' });
    expect(nextStep(state({ solid: true, held: [[0, 12]], marks: marked('nearly', 2) }))).toEqual({ kind: 'none' });
  });

  it('line 3: solid with rows marked look again is Drill on those rows only', () => {
    expect(nextStep(state({ solid: true, marks: marked('missed', 2, 9) }))).toEqual({ kind: 'drill', piece: [2, 9], rows: [2, 9], mend: true });
  });

  it('line 3: the whole table held with rows marked look again is Drill on those rows only', () => {
    expect(nextStep(state({ held: [[0, 12]], marks: marked('missed', 7) }))).toEqual({ kind: 'drill', piece: [7, 7], rows: [7], mend: true });
  });

  it('line 4: the whole table held and nothing to mend is Math', () => {
    expect(nextStep(state({ held: [[0, 12]] }))).toEqual({ kind: 'math' });
    expect(nextStep(state({ held: [[0, 12]], marks: marked('known', 0, 1, 2) }))).toEqual({ kind: 'math' });
  });

  it('line 5: a piece with no marked row is Learn on the piece', () => {
    // a table nobody has touched starts at the whole table
    expect(nextStep(state())).toEqual({ kind: 'learn', piece: [0, 12], rows: range(0, 12), mend: false });
    // 0 to 6 held: the next piece is 7 to 10
    expect(nextStep(state({ held: [[0, 6]], marks: marked('known', 0, 1, 2) }))).toEqual({ kind: 'learn', piece: [7, 10], rows: range(7, 10), mend: false });
  });

  it('line 5: marks on other rows do not make the piece marked', () => {
    expect(nextStep(state({ held: [[0, 3]], marks: marked('known', 0, 1, 2, 3) }))).toEqual({ kind: 'learn', piece: [4, 6], rows: [4, 5, 6], mend: false });
  });

  it('line 6: more new or look-again rows than the Fill allowance is Fill on the piece', () => {
    // a bite of four rows allows one: two rows new or missed is Fill
    expect(nextStep(state({ held: [[0, 3]], marks: marked('nearly', 4) }))).toEqual({ kind: 'fill', piece: [4, 6], rows: [4, 5, 6], mend: false });
    // 7 to 10, with 7 and 8 missed and 9 nearly, 10 unmarked: three not there
    expect(nextStep(state({ held: [[0, 6]], marks: { ...marked('missed', 7, 8), ...marked('nearly', 9) } }))).toEqual({
      kind: 'fill',
      piece: [7, 10],
      rows: range(7, 10),
      mend: false,
    });
    // a piece of seven or more allows two: three rows not there is Fill
    expect(nextStep(state({ held: [[0, 3], [4, 6]], marks: marked('known', 0, 1, 2, 3) }))).toEqual({ kind: 'fill', piece: [0, 6], rows: range(0, 6), mend: false });
  });

  it('line 7: anything else is Drill on the piece', () => {
    // a bite with one row not there is within the allowance
    expect(nextStep(state({ held: [[0, 3]], marks: marked('nearly', 4, 5) }))).toEqual({ kind: 'drill', piece: [4, 6], rows: [4, 5, 6], mend: false });
    // the whole table, 13 rows, two not there: within the allowance of a piece of seven or more
    expect(nextStep(state({ marks: { ...marked('known', ...range(0, 10)) } }))).toEqual({ kind: 'drill', piece: [0, 12], rows: range(0, 12), mend: false });
  });

  it('the piece he is on: nothing held and three rows marked look again begins the ladder at its first step', () => {
    expect(nextStep(state({ marks: marked('missed', 7, 8, 9) }))).toEqual({ kind: 'learn', piece: [0, 3], rows: [0, 1, 2, 3], mend: false });
  });

  it('the piece he is on: nothing held and fewer than three rows marked look again is the whole table', () => {
    const step = nextStep(state({ marks: marked('missed', 7, 8) }));
    // the whole table, and eleven rows not there is Fill on it
    expect(step).toEqual({ kind: 'fill', piece: [0, 12], rows: range(0, 12), mend: false });
  });

  it('a solid table with no marks draws no mend, and its unmarked rows count as known', () => {
    expect(nextStep(state({ solid: true, held: [] }))).toEqual({ kind: 'none' });
  });

  it('the ladder and rules it reads can be given', () => {
    const step = nextStep(state({ held: [[0, 2]] }), { ladder: ladderOf([[0, 2], [3, 5]]) });
    expect(step).toEqual({ kind: 'learn', piece: [3, 5], rows: [3, 4, 5], mend: false });
  });
});

describe('the counts the words need (AC1)', () => {
  it('counts each mark, the rows not yet answered, and the rows held', () => {
    expect(markCounts(state({ marks: { ...marked('known', 0, 1), ...marked('nearly', 2), ...marked('missed', 3, 4, 5) }, held: [[0, 3], [11, 12]] }))).toEqual({
      known: 2,
      nearly: 1,
      missed: 3,
      fresh: 7,
      held: 6,
      rows: 13,
    });
  });
  it('a solid table counts its unmarked rows as known, and a missed row stays missed', () => {
    expect(markCounts(state({ solid: true, marks: marked('missed', 4) }))).toMatchObject({ known: 12, missed: 1, fresh: 0 });
  });
  it('ignores rows outside the table', () => {
    expect(markCounts(state({ marks: marked('known', 13, 99) })).known).toBe(0);
  });
});

/** Every list of tries of length 0 to 5, oldest first. */
function allTries(max: number): boolean[][] {
  const lists: boolean[][] = [[]];
  for (let n = 1; n <= max; n += 1) {
    for (let bits = 0; bits < 2 ** n; bits += 1) lists.push(Array.from({ length: n }, (_, i) => Boolean((bits >> i) & 1)));
  }
  return lists;
}

describe('rightsToSolid (AC2)', () => {
  it('the steps-left table of the design', () => {
    expect(rightsToSolid([], rule)).toBe(4);
    expect(rightsToSolid([true, true, true], rule)).toBe(1);
    expect(rightsToSolid([true, true, true, false], rule)).toBe(1);
    expect(rightsToSolid([true, true, true, false, false], rule)).toBe(4);
    expect(rightsToSolid([true, false], rule)).toBe(3);
    expect(rightsToSolid([true, true, true, true, false], rule)).toBe(0);
  });

  const rules: SolidRule[] = [rule, { right: 3, of: 4 }, { right: 2, of: 2 }, { right: 1, of: 3 }];

  for (const r of rules) {
    describe(`a rule of ${r.right} of ${r.of}`, () => {
      const lists = allTries(5);
      it('is 0 exactly when triesSolid is true, over every list of tries of length 0 to 5', () => {
        for (const tries of lists) expect(rightsToSolid(tries, r) === 0).toBe(triesSolid(tries, r));
      });
      it('is never more than the rights the rule asks for', () => {
        for (const tries of lists) expect(rightsToSolid(tries, r)).toBeLessThanOrEqual(r.right);
      });
      it('a counted right lowers it by exactly one when it is above 0', () => {
        for (const tries of lists) {
          const before = rightsToSolid(tries, r);
          const after = rightsToSolid([...tries, true], r);
          if (before > 0) expect(after).toBe(before - 1);
          else expect(after).toBe(0);
        }
      });
      it('a miss never lowers it', () => {
        for (const tries of lists) expect(rightsToSolid([...tries, false], r)).toBeGreaterThanOrEqual(rightsToSolid(tries, r));
      });
    });
  }

  it('a rule of 3 of 4 gives other numbers', () => {
    const three: SolidRule = { right: 3, of: 4 };
    expect(rightsToSolid([], three)).toBe(3);
    expect(rightsToSolid([true, true], three)).toBe(1);
    expect(rightsToSolid([true, true, true], three)).toBe(0);
    expect(rightsToSolid([true, true, false, false], three)).toBe(3);
    expect(rightsToSolid([], three)).not.toBe(rightsToSolid([], rule));
  });
});

describe('the module (AC2, AC3)', () => {
  const source = readFileSync('src/learn/maths/times-table-path.ts', 'utf8');
  it('writes no screen, storage or world', () => {
    expect(source.match(/react|localStorage/gi) ?? []).toEqual([]);
    expect(source).not.toMatch(/from '\.\.\/\.\.\/(worlds|shell|features)/);
  });
  it('keeps the thresholds in PATH_RULES', () => {
    expect(PATH_RULES.pass).toEqual({ piece: 1, bite: 0 });
    expect(PATH_RULES.ready).toEqual({ piece: 2, bite: 1 });
    expect(PATH_RULES.struggling).toEqual({ piece: 3, bite: 2 });
  });
  it('writes no 4 or 5 in the steps-to-solid code: the rule gives the numbers', () => {
    const body = source.slice(source.indexOf('export function rightsToSolid'));
    const code = body.slice(0, body.indexOf('\n}\n'));
    expect(code).not.toMatch(/[45]/);
  });
});

describe('one triesSolid (mw-g2cslw4.79)', () => {
  it('is the same function in the learn layer, the maths flow and the spelling flow', () => {
    expect(triesSolid).toBe(learnTriesSolid);
    expect(spellingTriesSolid).toBe(learnTriesSolid);
  });
  it('is the only place that cuts the last `of` tries from a rule', () => {
    const hits: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && /slice\(-rule\.of\)/.test(readFileSync(path, 'utf8'))) hits.push(path);
      }
    };
    walk('src');
    expect(hits).toEqual(['src/learn/solid-rule.ts']);
  });
  it('rightsToSolid reads the rule through the same function', () => {
    expect(readFileSync('src/learn/maths/times-table-path.ts', 'utf8')).toMatch(/triesSolid/);
  });
});
