// mw-9m54psq.10, AC1 to AC4: what each door says on Home, as pure code (src/features/home/door-lines.ts; docs/kestrel-home.md, "What each door says").
// One case for each row of the design's table, the words exactly the table's, and the tone of the rules held for every one of them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAY, type Schedule } from 'learn-kit/graph';
import { ALL_FACTS, TIMES, levelCounts, mathsGraph, type FactKnown, type FactRecords, type MathsNode, type RowMark } from '../../src/learn/maths';
import type { MathsKept } from '../../src/worlds/maths/maths-store';
import { NO_LICENCE_LINE } from '../../src/shell/licence-gate';
import {
  familyDoorLine,
  mathsDoorLine,
  spellingDoorLine,
  tutorDoorLine,
  type DoorLine,
  type MathsDoorInput,
  type SpellingCounts,
} from '../../src/features/home/door-lines';

const T0 = 1_000_000_000_000;
const review = (): Schedule => ({ step: 2, due: T0 + DAY, lastWhen: T0 - DAY, lapses: 0, rights: 0 });
const knowIt = (): FactKnown => ({ last: [true], review: review() });
const lookAgain = (): FactKnown => ({ last: [true, false], review: review() });

/** Records for the first `known` of the 91 facts as known, and the next `again` as to look at again. */
function records(known: number, again = 0): FactRecords {
  const out: Record<string, FactKnown> = {};
  ALL_FACTS.slice(0, known).forEach((key) => (out[key] = knowIt()));
  ALL_FACTS.slice(known, known + again).forEach((key) => (out[key] = lookAgain()));
  return out;
}

const RULE = (mathsGraph.byId.get('times-tables') as MathsNode).solid;
const SOLID: boolean[] = Array.from({ length: RULE.of }, () => true);
const marks = (rows: Record<string, RowMark>): { rows: Record<string, RowMark> } => ({ rows });
const everyRow = (mark: RowMark, except: Record<string, RowMark> = {}): Record<string, RowMark> => {
  const out: Record<string, RowMark> = {};
  for (let row = 0; row <= 12; row += 1) out[String(row)] = except[String(row)] ?? mark;
  return out;
};

// ---- Spelling ----

const spelling = (patch: Partial<SpellingCounts>): SpellingCounts => ({ words: 18, known: 12, due: 0, ready: 0, toLearn: 0, ...patch });

// ---- Math ----

const mathsInput = (patch: Partial<Omit<MathsDoorInput, 'kept'>> & { kept?: Partial<MathsKept> } = {}): MathsDoorInput => ({
  facts: records(34),
  solidSkills: 3,
  ...patch,
  kept: { placement: null, tries: {}, tables: [6], ...patch.kept },
});

interface Case {
  name: string;
  line: DoorLine;
  want: DoorLine;
}

const CASES: Case[] = [
  // Spelling
  { name: 'Spelling, no words yet', line: spellingDoorLine(spelling({ words: 0, known: 0 })), want: { next: 'Add your first spelling words.' } },
  {
    name: 'Spelling, words due',
    line: spellingDoorLine(spelling({ due: 3, ready: 8 })),
    want: { done: 'You know 12 of your 18 words.', next: '3 are due today.' },
  },
  {
    name: 'Spelling, words ready',
    line: spellingDoorLine(spelling({ ready: 8, toLearn: 4 })),
    want: { done: 'You know 12 of your 18 words.', next: '8 words are ready to practice.' },
  },
  {
    name: 'Spelling, only new words left',
    line: spellingDoorLine(spelling({ toLearn: 4 })),
    want: { done: 'You know 12 of your 18 words.', next: '4 new words to learn.' },
  },
  {
    name: 'Spelling, every word mastered',
    line: spellingDoorLine(spelling({ known: 18, ready: 18 })),
    want: { done: 'You know all 18 of your words.', next: 'Games are free. Go play!' },
  },
  // Math
  { name: 'Math, never opened', line: mathsDoorLine(mathsInput({ facts: {}, solidSkills: 0, kept: { tables: undefined } })), want: { next: "Let's find out what you know." } },
  {
    name: 'Math, a table open and not solid: make it solid',
    line: mathsDoorLine(mathsInput({ kept: { tablePath: { '6': { held: [[0, 12]], rows: everyRow('known') } } } })),
    want: { done: 'You know 34 of the 91 times facts.', next: 'Next: make ×6 solid.' },
  },
  {
    name: 'Math, a table open and not solid: Learn',
    line: mathsDoorLine(mathsInput()),
    want: { done: 'You know 34 of the 91 times facts.', next: 'Next: Learn ×6.' },
  },
  {
    name: 'Math, a table open and not solid: Fill',
    line: mathsDoorLine(mathsInput({ kept: { tablePath: { '6': marks(everyRow('missed', { '0': 'known', '1': 'known' })) } } })),
    want: { done: 'You know 34 of the 91 times facts.', next: 'Next: Fill ×6.' },
  },
  {
    name: 'Math, a table open and not solid: Drill',
    line: mathsDoorLine(mathsInput({ kept: { tablePath: { '6': marks(everyRow('known', { '3': 'nearly' })) } } })),
    want: { done: 'You know 34 of the 91 times facts.', next: 'Next: Drill ×6.' },
  },
  {
    name: 'Math, rows to mend on a solid table',
    line: mathsDoorLine(mathsInput({ kept: { tables: [4], tableTries: { '4': SOLID }, tablePath: { '4': marks({ '2': 'missed', '7': 'missed' }) } } })),
    want: { done: 'You know 34 of the 91 times facts.', next: 'Next: 2 rows of ×4 to look at again.' },
  },
  {
    name: 'Math, one row to mend',
    line: mathsDoorLine(mathsInput({ kept: { tables: [4], tableTries: { '4': SOLID }, tablePath: { '4': marks({ '2': 'missed' }) } } })),
    want: { done: 'You know 34 of the 91 times facts.', next: 'Next: 1 row of ×4 to look at again.' },
  },
  {
    name: 'Math, every open table solid, Time me on',
    line: mathsDoorLine(mathsInput({ kept: { tables: [1, 10], tableTries: { '1': SOLID, '10': SOLID } }, nextSkill: 'Add within 20' })),
    want: { done: '×10 is solid!', next: 'Next: Time me on ×10.' },
  },
  {
    name: 'Math, every open table solid, Time me off',
    line: mathsDoorLine(mathsInput({ kept: { tables: [1, 10], tableTries: { '1': SOLID, '10': SOLID }, timing: false }, nextSkill: 'Add within 20' })),
    want: { done: '×10 is solid!', next: 'Next: Add within 20.' },
  },
  {
    name: 'Math, no table open',
    line: mathsDoorLine(mathsInput({ facts: {}, kept: { tables: undefined }, nextSkill: 'Add within 20' })),
    want: { done: '3 skills are solid.', next: 'Next: Add within 20.' },
  },
  // Tutor
  { name: 'Tutor, with a licence', line: tutorDoorLine('licensed'), want: { next: 'Stuck? Show me your homework.' } },
  { name: 'Tutor, no licence', line: tutorDoorLine('unlicensed'), want: { next: NO_LICENCE_LINE } },
];

describe('what each door says: the words of the design table', () => {
  it.each(CASES)('$name', ({ line, want }) => {
    expect(line).toEqual(want);
  });

  it('a tutor with the licence unknown says what a licensed one does (the mill decides)', () => {
    expect(tutorDoorLine('unknown')).toEqual({ next: 'Stuck? Show me your homework.' });
  });

  it('says one thing for one word, one row and one skill', () => {
    expect(spellingDoorLine(spelling({ due: 1 })).next).toBe('1 is due today.');
    expect(spellingDoorLine(spelling({ ready: 1 })).next).toBe('1 word is ready to practice.');
    expect(spellingDoorLine(spelling({ toLearn: 1 })).next).toBe('1 new word to learn.');
    expect(mathsDoorLine(mathsInput({ facts: {}, kept: { tables: undefined }, solidSkills: 1, nextSkill: 'Add within 20' })).done).toBe('1 skill is solid.');
  });

  it('leaves a done line out when there is nothing true to say', () => {
    expect(spellingDoorLine(spelling({ known: 0, ready: 5 })).done).toBeUndefined();
    expect(mathsDoorLine(mathsInput({ facts: {} })).done).toBeUndefined();
    expect(mathsDoorLine(mathsInput({ facts: {}, solidSkills: 0, kept: { tables: undefined, tries: { 'counting-5': [true] } }, nextSkill: 'Add within 20' })).done).toBeUndefined();
  });

  it('a family row says the same of its own tables', () => {
    const line = familyDoorLine(TIMES, {
      open: [6],
      solid: () => false,
      paths: {},
      facts: records(34),
      timing: true,
    });
    expect(line).toEqual({ done: 'You know 34 of the 91 times facts.', next: 'Next: Learn ×6.' });
  });
});

describe('the tone holds for every line', () => {
  const BANNED = /\b(slow|wrong|behind|only|still)\b/i;
  /** A count is a number that is not a table's sign number (×6) or part of a skill's name ('within 20'); 'N of the/your M' and 'all N of' are one. */
  const countsIn = (text: string): number => {
    const bare = text
      .replace(/\ball \d+ of your\b/g, 'COUNT')
      .replace(/\b\d+ of (the|your) \d+\b/g, 'COUNT')
      .replace(/×\d+/g, 'TABLE')
      .replace(/\bwithin \d+/g, 'within N');
    return (bare.match(/\d+|COUNT/g) ?? []).length;
  };

  const lines = CASES.flatMap(({ name, line }) => [
    ...(line.done === undefined ? [] : [{ name: `${name}: done`, text: line.done }]),
    { name: `${name}: next`, text: line.next },
  ]);

  it.each(lines)('$name', ({ name, text }) => {
    // The no-licence line is the licence gate's own words (docs/kestrel-home.md names NO_LICENCE_LINE), 57 characters: the one line the length rule does not reach.
    if (text !== NO_LICENCE_LINE) expect(text.length, text).toBeLessThanOrEqual(48);
    expect(text).not.toMatch(/%/);
    expect(text).not.toMatch(/\d\.\d/);
    expect(text).not.toMatch(BANNED);
    expect(text).not.toMatch(/…|\.\.\./);
    expect(countsIn(text), `${name}: ${text}`).toBeLessThanOrEqual(1);
  });

  it('the no-licence line is the gate’s own, and the tone rules other than length hold for it', () => {
    expect(tutorDoorLine('unlicensed').next).toBe(NO_LICENCE_LINE);
  });
});

// mw-r3lxnc9.18, AC1: a table whose facts are owed a check is said before any other step. The story's words hold 'still', which the tone rules above ban
// for every other line, so the line is held here to the other rules and is not one of CASES.
describe('a check that is waiting', () => {
  const input = (waiting: number | undefined, open: number[] = [3, 6]): Parameters<typeof familyDoorLine>[1] => ({
    open,
    solid: () => false,
    paths: {},
    facts: records(34),
    timing: true,
    waiting,
  });

  it('is the next line of the times row, before any other step', () => {
    expect(familyDoorLine(TIMES, input(3))).toEqual({ done: 'You know 34 of the 91 times facts.', next: 'Are your ×3 facts still there?' });
  });

  it('is said over a solid table too', () => {
    expect(familyDoorLine(TIMES, { ...input(3, [3]), solid: () => true }).next).toBe('Are your ×3 facts still there?');
  });

  it('leaves the line as it was when nothing is waiting', () => {
    expect(familyDoorLine(TIMES, input(undefined))).toEqual({ done: 'You know 34 of the 91 times facts.', next: 'Next: Learn ×6.' });
  });

  it.each([...TIMES.tables])('keeps to 48 characters and one count for table %i', (table) => {
    const { next } = familyDoorLine(TIMES, input(table, [table]));
    expect(next).toBe(`Are your ×${table} facts still there?`);
    expect(next.length).toBeLessThanOrEqual(48);
    expect(next.replace(/×\d+/g, 'TABLE')).not.toMatch(/\d|%|\.\.\.|…/);
    expect(next).not.toMatch(/\b(slow|wrong|behind|only)\b/i);
  });
});

describe('Math counts what the square counts', () => {
  it('finds the same number of known facts in the door as levelCounts gives the square', () => {
    for (const [known, again] of [
      [34, 0],
      [20, 9],
      [1, 5],
    ] as const) {
      const facts = records(known, again);
      const counts = levelCounts(facts);
      const squareKnown = counts['know-it'] + counts.fast;
      expect(squareKnown).toBe(known);
      expect(mathsDoorLine(mathsInput({ facts })).done).toBe(`You know ${squareKnown} of the ${ALL_FACTS.length} times facts.`);
    }
  });

  it('counts fast facts as known, as the square does', () => {
    const facts: Record<string, FactKnown> = { ...records(10), '0x0': { ...knowIt(), fast: true } };
    const counts = levelCounts(facts);
    expect(counts.fast).toBe(1);
    expect(mathsDoorLine(mathsInput({ facts })).done).toBe(`You know ${counts['know-it'] + counts.fast} of the 91 times facts.`);
  });
});

describe('the lines are pure code', () => {
  it('reads no storage, no React and no repository', () => {
    const source = readFileSync('src/features/home/door-lines.ts', 'utf8');
    expect(source).not.toMatch(/localStorage|from 'react'|repositories/);
  });
});
