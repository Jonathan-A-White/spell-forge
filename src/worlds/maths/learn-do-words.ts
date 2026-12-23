// src/worlds/maths/learn-do-words.ts — The words of the Do card and its mend (docs/make-it-stick.md, "The screens", 3 and 4; mw-r3lxnc9.10): what is drawn and what the phone says, of
// any family, table and row. Pure code. The asking never holds the answer.

import type { RoundsFamily } from '../../learn/table-family';
import { askedFact, wholeFact } from './learn-cards.ts';
import { rowLabel } from './times-tables-list.ts';

/** A line as it is drawn and as it is said. */
export interface DoLine {
  readonly shown: string;
  readonly said: string;
}

export const SHOW_ME_LABEL = 'Show me';
export const CHECK_LABEL = 'Check';
export const UNDO_LABEL = 'Undo';
export const ANSWER_LABEL = 'Your answer';
export const PAD_LABEL = 'Number pad';
/** The one line of the mend that is the same for every fact. */
export const TAP_IT_IN = 'Tap it in.';

/**
 * The asking: '3 × 4 = ?', said '3 times 4?'. The said form is the family's fact with its ' is 12' taken off the end; a family whose words do not end so is asked as the fact is written
 * ('3 × 4?'), never with words that might hold the answer.
 */
export function askLine(family: RoundsFamily, table: number, row: number): DoLine {
  const whole = family.words.said(table, row);
  const tail = ` is ${family.fact(table, row).answer}`;
  const asked = whole.endsWith(tail) ? whole.slice(0, -tail.length) : rowLabel(family, table, row);
  return { shown: askedFact(family, table, row), said: `${asked}?` };
}

/** After a right answer, drawn and said: 'Yes. 3 times 4 is 12.', or only 'Yes.' for a fact he knows. */
export function yesLine(family: RoundsFamily, table: number, row: number, known: boolean): string {
  return known ? 'Yes.' : `Yes. ${family.words.said(table, row)}.`;
}

/** The fact as the mend draws it: '3 × 4 = 12'. */
export const mendFact = (family: RoundsFamily, table: number, row: number): string => wholeFact(family, table, row);

/** What the mend says: '3 times 4 is 12. Tap it in.' */
export const mendSaid = (family: RoundsFamily, table: number, row: number): string => `${family.words.said(table, row)}. ${TAP_IT_IN}`;
