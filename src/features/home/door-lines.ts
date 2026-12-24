// src/features/home/door-lines.ts: the two lines each door of Home says (docs/kestrel-home.md, "What each door says"): what he has done, said first, and
// the one next step. Pure words over counts the caller has read from the stores: no storage, no React, and every number in a line is counted from what is
// passed in, none is written here. Every line is short (48 characters at most), has one count at most, no percent and nothing unkind; door-lines.test.ts holds it.
import { allFacts, levelCounts, newestTable, tidyTables, type FactRecords, type TableFamily } from '../../learn/table-family';
import { nextStep, tableLevels, TIMES, type Piece, type RowMarks, type Step } from '../../learn/maths';
import type { MathsKept } from '../../worlds/maths/maths-store';
import { NO_LICENCE_LINE, type LicenceState } from '../../shell/licence-gate';

/** What a door says: what he has done (left out when there is nothing true to say), and the one next step. */
export interface DoorLine {
  done?: string;
  next: string;
}

const FREE_PLAY = 'Games are free. Go play!';
const FIND_OUT = "Let's find out what you know.";

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);

// ---- Spelling ----

/** What the Spelling door reads, counted by the caller over the active words: the words, those mastered, those due, those ready to practice and those not yet learned. */
export interface SpellingCounts {
  /** The active words. */
  words: number;
  /** How many are mastered (`countMasteredWords`). */
  known: number;
  /** How many are due today (`getWordsDueCount`). */
  due: number;
  /** How many he has met and can practice (home's `practiceReady`). */
  ready: number;
  /** How many he has not yet learned (home's `wordsToLearn`). */
  toLearn: number;
}

/** The Spelling door: no words, words due, words ready, only new words left, or every word mastered. */
export function spellingDoorLine(counts: SpellingCounts): DoorLine {
  const { words, known, due, ready, toLearn } = counts;
  if (words === 0) return { next: 'Add your first spelling words.' };
  const allKnown = known >= words;
  const done = allKnown
    ? words === 1
      ? 'You know your word.'
      : `You know all ${words} of your words.`
    : known > 0
      ? `You know ${known} of your ${words} words.`
      : undefined;
  const line = (next: string): DoorLine => (done === undefined ? { next } : { done, next });
  if (due > 0) return line(`${due} ${plural(due, 'is', 'are')} due today.`);
  if (allKnown) return line(FREE_PLAY);
  if (ready > 0) return line(`${ready} ${plural(ready, 'word is', 'words are')} ready to practice.`);
  if (toLearn > 0) return line(`${toLearn} new ${plural(toLearn, 'word', 'words')} to learn.`);
  return line('Pick a game to play.');
}

// ---- Math and its families ----

/** The path of one table, as the keep holds it (`TablePath`): its marks and the pieces he holds. */
export interface TablePathKept {
  rows?: RowMarks;
  held?: Piece[];
}

/** What a family's row reads: its open tables, which of them are solid, the paths, the facts' records and whether Time me is on. */
export interface FamilyLineInput {
  /** The tables a grown-up has opened. */
  open: readonly number[];
  /** Is this table solid by its own tries? */
  solid(table: number): boolean;
  /** Each table's path by its number as text. */
  paths: Readonly<Record<string, TablePathKept | undefined>>;
  /** The facts' records of the family. */
  facts: FactRecords;
  /** Is Time me on? */
  timing: boolean;
  /** The graph's next skill by its child-facing name, said when Time me is off; absent when there is none. */
  nextSkill?: string;
  /** The table whose facts are owed a check (mw-r3lxnc9.18), said before any other next step; absent when none is. */
  waiting?: number;
}

const small = (family: TableFamily, table: number): string => family.words.short(table);

/** What the next step of one table says, or undefined when the table has nothing to do. */
function stepWords(family: TableFamily, table: number, step: Step): string | undefined {
  const name = small(family, table);
  if (step.kind === 'none') return undefined;
  if (step.kind === 'math') return `Next: make ${name} solid.`;
  if (step.mend) return `Next: ${step.rows.length} ${plural(step.rows.length, 'row', 'rows')} of ${name} to look at again.`;
  const verb = step.kind === 'learn' ? 'Learn' : step.kind === 'fill' ? 'Fill' : 'Drill';
  return `Next: ${verb} ${name}.`;
}

/**
 * A family's row behind the Math door. The done line counts the facts he knows (know it and fast, as the square does); the next line is a check that is waiting, else the next step of the
 * newest open table that has one; with every open table solid it says so and gives Time me, or the graph's next skill when Time me is off. With no table open it asks to find out.
 */
export function familyDoorLine(family: TableFamily, input: FamilyLineInput): DoorLine {
  const open = tidyTables(family, input.open);
  const newest = newestTable(family, open);
  if (newest === null) return { next: FIND_OUT };

  const counts = levelCounts(family, input.facts);
  const known = counts['know-it'] + counts.fast;
  const total = allFacts(family).length;
  const noun = `${family.id} facts`;
  const made = (done: string | undefined, next: string): DoorLine => (done === undefined ? { next } : { done, next });
  const knownLine = known > 0 ? `You know ${known} of the ${total} ${noun}.` : undefined;
  if (input.waiting !== undefined) return made(knownLine, `Are your ${small(family, input.waiting)} facts still there?`);

  // Newest first: the table he is on, then the ones before it that have rows to mend.
  const newestFirst = [...open].sort((a, b) => family.order.indexOf(b) - family.order.indexOf(a));
  for (const table of newestFirst) {
    const path = input.paths[String(table)];
    const step = nextStep({ open: true, solid: input.solid(table), marks: path?.rows ?? {}, held: path?.held ?? [] });
    const next = stepWords(family, table, step);
    if (next !== undefined) return made(knownLine, next);
  }

  const solidLine = `${small(family, newest)} is solid!`;
  if (input.timing) return { done: solidLine, next: `Next: Time me on ${small(family, newest)}.` };
  return { done: solidLine, next: input.nextSkill === undefined ? FREE_PLAY : `Next: ${input.nextSkill}.` };
}

/** What the Math door reads: the keep, the facts' records and what the graph holds. */
export interface MathsDoorInput {
  /** What the keep holds (`MathsKept`): the placement, the tries, the open tables, their tries and paths, and whether Time me is off. */
  kept: Pick<MathsKept, 'placement' | 'tries' | 'tables' | 'tableTries' | 'tablePath' | 'timing'>;
  /** The facts' records (`sf-maths-facts:<id>`). */
  facts: FactRecords;
  /** How many skills of the graph are solid. */
  solidSkills: number;
  /** The first skill of his frontier by its child-facing name (door-context's `next[0]`); absent when none is left. */
  nextSkill?: string;
}

/** The Math door: never opened, a table open (its next step, rows to mend, every table solid), or no table open yet (the graph's next skill). */
export function mathsDoorLine(input: MathsDoorInput): DoorLine {
  const { kept, facts, solidSkills, nextSkill } = input;
  const open = kept.tables ?? [];
  if (open.length > 0) {
    const levels = tableLevels(kept);
    return familyDoorLine(TIMES, {
      open,
      solid: (table) => levels.get(`${TIMES.code}${table}`) === 'solid',
      paths: kept.tablePath ?? {},
      facts,
      timing: kept.timing !== false,
      nextSkill,
    });
  }
  const opened = kept.placement !== null || Object.keys(kept.tries).length > 0 || solidSkills > 0;
  if (!opened) return { next: FIND_OUT };
  const done = solidSkills > 0 ? `${solidSkills} ${plural(solidSkills, 'skill is', 'skills are')} solid.` : undefined;
  const next = nextSkill === undefined ? FREE_PLAY : `Next: ${nextSkill}.`;
  return done === undefined ? { next } : { done, next };
}

// ---- Tutor ----

/** The Tutor door: one line, and with no licence the licence gate's own words (the door still opens). An unknown licence refuses nothing, so it says the same as a held one. */
export function tutorDoorLine(licence: LicenceState): DoorLine {
  return { next: licence === 'unlicensed' ? NO_LICENCE_LINE : 'Stuck? Show me your homework.' };
}
