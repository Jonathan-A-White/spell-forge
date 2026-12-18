// src/worlds/maths/fact-sheet-words.ts: the words of the sheet a tap on the square of his facts opens (mw-g2cslw4.107): one fact, its level in the square's own words, how right
// he has been, how quick, and one next step by level. Pure words over a fact's key and its record. The tone is the point: true, short, for motivation and direction, so no
// percentage, no millisecond, no average, and at most one numeral to a line. Every number of the fast rule is read from `FAST_RULES` (or the rules given) and never written
// here; the know-it rule has no number (his last answer from memory was right), so its words have none. The fact is read, and written, as its family writes it (times when
// none is named): '7 × 8 = 56' of times, '28 ÷ 4 = 7' of divide.
import { FACT_KEEP, TIMES, factLevel, type FactKnown, type FactLevel, type FactRules } from '../../learn/maths';
import { fastTime, type TableFamily } from '../../learn/table-family';
import { firstPlaceOf } from './times-tables-list';

/** A level in the square's own words (its key's too). */
export const LEVEL_WORD: Readonly<Record<FactLevel, string>> = {
  new: 'New',
  'look-again': 'Look again',
  'know-it': 'Know it',
  fast: 'Fast',
};

/** The button that opens the fact's table in Drill with its row ringed. */
export const SHEET_DRILL_LABEL = 'Look at it in Drill';

/** The words of one fact's sheet. */
export interface FactSheetWords {
  /** The fact in large type: '7 × 8 = 56'. */
  title: string;
  level: FactLevel;
  levelWord: string;
  /** His last answers, oldest first: '✓' right with no help, '✕' not. Empty for a fact never answered. */
  marks: string[];
  /** The marks in words, for a screen reader. */
  marksLabel: string;
  /** One line on correctness: 'Right 4 times out of your last five.' */
  right: string;
  /** Speed: his best time and the fast time, each a line; or the one line 'Not timed yet: try Time me.' */
  speed: string[];
  /** What next, a line each: none for a fast fact. */
  next: string[];
  /** The label of the Drill button, for a fact at look again or new; null for the others. */
  drill: string | null;
}

const NUMBER_WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** A small count as a word, so a line keeps its one numeral for the number that is his. */
const word = (n: number): string => NUMBER_WORDS[n] ?? String(n);

/** Seconds in whole or half seconds: 2740 is '2.5', 4000 is '4'. */
function seconds(ms: number): string {
  return String(Math.round(ms / 500) / 2);
}

/** '2.5 seconds', '1 second'. */
function secondsText(ms: number): string {
  const text = seconds(ms);
  return `${text} ${text === '1' ? 'second' : 'seconds'}`;
}

/** Where a key is first a row, its table and its row; a key that names no fact of the family is read as its two numbers ('7x8' as table 7, row 8). */
function placeOf(family: TableFamily, key: string): { table: number; row: number } {
  const place = firstPlaceOf(family, key);
  if (place) return place;
  const [table, row] = key.split(family.code).map(Number);
  return { table, row };
}

/** How right he has been, in one line. */
function rightLine(last: readonly boolean[]): string {
  const n = last.length;
  if (n === 0) return 'Not answered yet.';
  if (n === 1) return last[0] ? 'Your last answer was right.' : 'Your last answer was not right.';
  const right = last.filter(Boolean).length;
  if (right === n) return `Right every time in your last ${word(n)}.`;
  if (right === 0) return `Not right yet in your last ${word(n)}.`;
  return `Right ${right} ${right === 1 ? 'time' : 'times'} out of your last ${word(n)}.`;
}

/** How many of his Time me times, newest backwards, are inside the fast time, up to what the rule asks. */
function runSoFar(ms: readonly number[], limit: number, rule: number): number {
  let run = 0;
  for (let i = ms.length - 1; i >= 0 && ms[i] <= limit && run < rule; i -= 1) run += 1;
  return run;
}

/** The sheet's words for a fact of a family (its key, '7x8' of times when no family is named) and what he has shown of it (undefined for one never answered). */
export function factSheetWords(key: string, known: FactKnown | undefined, given?: FactRules, family: TableFamily = TIMES): FactSheetWords {
  const rules = given ?? family.rules.fast;
  const { table, row } = placeOf(family, key);
  const fact = family.fact(table, row);
  const level = factLevel(known);
  const last = (known?.last ?? []).slice(-FACT_KEEP.last);
  const marks = last.map((ok) => (ok ? '✓' : '✕'));
  const limit = fastTime(family, table, row, rules);
  const times = known?.ms ?? [];
  const best = times.length > 0 ? Math.min(...times) : null;
  const speed = best === null ? ['Not timed yet: try Time me.'] : [`Your best: ${secondsText(best)}.`, `Fast is ${secondsText(limit)} or less.`];
  const rule = Math.max(rules.inARow, 1);
  const so = runSoFar(times, limit, rule);
  let next: string[] = [];
  if (level === 'know-it') {
    next = [
      `To make it Fast: get it right in Time me ${word(rule)} times in a row, each in ${secondsText(limit)} or less.`,
      `So far: ${so === 0 ? 'none' : so} in a row.`,
    ];
  } else if (level !== 'fast') {
    next = ['To make it Know it: answer it right from memory, with no hint.'];
  }
  return {
    title: `${fact.left} ${family.sign} ${fact.right} = ${fact.answer}`,
    level,
    levelWord: LEVEL_WORD[level],
    marks,
    marksLabel: marks.length === 0 ? 'No answers yet' : `Your last answers, oldest first: ${marks.map((m) => (m === '✓' ? 'right' : 'not right')).join(', ')}`,
    right: rightLine(last),
    speed,
    next,
    drill: level === 'look-again' || level === 'new' ? SHEET_DRILL_LABEL : null,
  };
}

/** Every line of the sheet that tells him something, the title and the marks row aside: what the tone's rules are held over. */
export function factSheetLines(words: FactSheetWords): string[] {
  return [words.levelWord, words.right, ...words.speed, ...words.next, ...(words.drill ? [words.drill] : [])];
}
