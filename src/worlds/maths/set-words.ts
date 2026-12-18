// src/worlds/maths/set-words.ts: the words of a set of 10 questions (docs/times-tables-path.md, Part 2, Sets of 10 questions: What he sees, The setting, How a set ends), and which
// end card a set earns. Pure words and pure choices: the numbers come from the rules (`SET_RULES`) and from the flow's round, never written here. The screen is set-cards.tsx.
import type { Levels } from 'learn-kit/table';
import { SET_POOLS, SET_RULES, TIMES, type SetPool } from '../../learn/maths';
import type { TableFamily } from '../../learn/table-family';
import { howSolid } from './times-tables-list';
import { practiceLabel } from './practice-table';
import { openedLine, solidLine } from './solid-round';

/** A round of a set: what it draws on. (A round aimed at one table is `SolidAim`, solid-round.ts.) Its table family is the Math screen's `family`. */
export interface SetAim {
  set: SetPool;
}

/** The chips in the order the list's chips go: Any, Solid and frontier, Frontier only, Solid only. */
export const SET_CHIPS: readonly SetPool[] = [SET_POOLS[3], SET_POOLS[1], SET_POOLS[2], SET_POOLS[0]];

export const SET_CHIP_LABEL: Readonly<Record<SetPool, string>> = { any: 'Any', 'solid+frontier': 'Solid and frontier', frontier: 'Frontier only', solid: 'Solid only' };

/** The one line under the chips, saying what the pressed chip means. */
export const SET_CHIP_LINE: Readonly<Record<SetPool, string>> = {
  solid: 'Tables you know.',
  'solid+frontier': 'Tables you know, and the ones you are learning.',
  frontier: 'Just the tables you are learning.',
  any: 'Every table, even ones you have not met.',
};

/** The pool a set falls back to when the chosen one has nothing to draw on, and the button that says so. */
export const GENTLE_POOL: SetPool = 'solid+frontier';
export const GENTLE_POOL_LABEL = `Use ${SET_CHIP_LABEL[GENTLE_POOL]}`;

/** The count on the start card: '10 questions'. */
export const setSizeLabel = (size: number = SET_RULES.size): string => `${size} questions`;

/** The heading's place in a set: '4 of 10'. */
export const placeLabel = (place: number, size: number): string => `${place} of ${size}`;

/** The picture's label: '8 of 10 right'. */
export const scoreLabel = (right: number, size: number): string => `${right} of ${size} right`;

/** The facts of a pool: does it draw on anything with the tables as they are (the levels the list reads)? Any and Solid and frontier always do when a table is open. */
export function poolHasFacts(pool: SetPool, levels: Levels): boolean {
  const have = (level: string): boolean => [...levels.values()].some((value) => value === level);
  if (pool === 'solid') return have('solid');
  if (pool === 'frontier') return have('frontier');
  if (pool === 'solid+frontier') return have('solid') || have('frontier');
  return true;
}

/** What a pool with nothing to draw on says: Solid only, the list's own sentence. */
export function emptyPoolLine(pool: SetPool): string {
  return pool === 'solid' ? `No table is solid yet. ${howSolid()}` : 'No table is being learned right now.';
}

/** Three or more missed is a hard set (how a set ends, third row). */
export const MANY_MISSED = 3;

export type SetEnd = 'all right' | 'a few missed' | 'many missed';

export const setEndOf = (missed: number): SetEnd => (missed === 0 ? 'all right' : missed < MANY_MISSED ? 'a few missed' : 'many missed');

const COUNT_WORD = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

/** The tables that went solid in the set and the ones that opened with them: the path's own sentences, in table order. */
export interface SetMoved {
  solid: readonly number[];
  opened: readonly number[];
}

/** The end card's line: '10 of 10.' and the path's solid line; '8 of 10. Two to look at.'; 'These are hard right now. That is how learning starts.' A table is named in its family's words. */
export function setEndLine(right: number, size: number, moved: SetMoved = { solid: [], opened: [] }, family: TableFamily = TIMES): string {
  const missed = size - right;
  const end = setEndOf(missed);
  if (end === 'many missed') return 'These are hard right now. That is how learning starts.';
  const score = `${placeLabel(right, size)}.`;
  const looking = end === 'a few missed' ? ` ${COUNT_WORD[missed] ?? missed} to look at.` : '';
  const solid = moved.solid.map((table) => ` ${solidLine(table, family)}`).join('');
  const opened = moved.opened.map((table) => ` ${openedLine(table, family)}`).join('');
  return `${score}${looking}${solid}${opened}`;
}

/** The sentence at the end of a sitting's last set: 'That is 30 today. A good place to stop.' */
export const stopLine = (questions: number): string => `That is ${questions} today. A good place to stop.`;

/** The buttons' words that are not a table's practice. */
export const MORE_LABEL = `${SET_RULES.size} more`;
export const GENTLER_LABEL = 'A gentler set';
export const SEE_TABLES_LABEL = 'See the tables';
export const DONE_LABEL = 'Done';
export const START_LABEL = 'Start';

/** One button of an end card. */
export interface EndButton {
  id: 'more' | 'gentler' | 'tables' | 'done' | 'practice';
  label: string;
  /** The table, for a practice button. */
  table?: number;
}

export interface EndCard {
  /** The primary button, and then at most three quiet ones. */
  primary: EndButton;
  quiet: EndButton[];
}

/** The table missed most among `missed` (a table of each missed first asking, offered ones only), the first missed among equals; undefined when none. */
export function mostMissed(missed: readonly number[]): number | undefined {
  const counts = new Map<number, number>();
  for (const table of missed) counts.set(table, (counts.get(table) ?? 0) + 1);
  let best: number | undefined;
  for (const [table, n] of counts) if (best === undefined || n > (counts.get(best) as number)) best = table;
  return best;
}

export interface EndCardInput {
  /** First askings not answered right with no hint, the table each was asked of (only the tables that are open), in the order they were asked. */
  missedTables: readonly number[];
  /** How many first askings went wrong in all (a hinted right is one), whether or not a table of it is open. */
  missed: number;
  /** The pool the set drew on. */
  pool: SetPool;
  /** The sets this sitting has had, this one counted. */
  setsDone: number;
  /** Whether the screen can open a practice button and the list. */
  canPractice: boolean;
  canSeeTables: boolean;
  /** The family the set is of, which names a practice button's table; the times tables when absent. */
  family?: TableFamily;
}

/** The end card's buttons by the table under How a set ends. The third set of a sitting makes Done the primary one. */
export function endCardOf({ missedTables, missed, pool, setsDone, canPractice, canSeeTables, family = TIMES }: EndCardInput): EndCard {
  const more: EndButton = { id: 'more', label: MORE_LABEL };
  const done: EndButton = { id: 'done', label: DONE_LABEL };
  const tables: EndButton = { id: 'tables', label: SEE_TABLES_LABEL };
  const gentler: EndButton = { id: 'gentler', label: GENTLER_LABEL };
  const end = setEndOf(missed);
  const practice = (table: number): EndButton => ({ id: 'practice', label: practiceLabel(table, family), table });
  const distinct = canPractice ? [...new Set(missedTables)] : [];
  const worst = canPractice ? mostMissed(missedTables) : undefined;
  let card: EndCard;
  if (end === 'all right') card = { primary: more, quiet: [...(canSeeTables ? [tables] : []), done] };
  else if (end === 'a few missed') card = { primary: more, quiet: [...distinct.slice(0, 2).map(practice), done] };
  else {
    const easier = pool === 'any' || pool === 'frontier';
    card = worst === undefined ? { primary: more, quiet: [...(easier ? [gentler] : []), done] } : { primary: practice(worst), quiet: [...(easier ? [gentler] : []), more, done] };
  }
  if (setsDone < SET_RULES.aSitting) return card;
  // a good place to stop: Done is the big button, and what else the end offered stays quiet
  const rest = [card.primary, ...card.quiet].filter((button) => button.id !== 'done');
  return { primary: done, quiet: [more, ...rest.filter((button) => button.id !== 'more')].slice(0, 3) };
}
