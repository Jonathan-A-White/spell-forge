// src/worlds/maths/learn-cards.ts — The rules of Learn's cards (docs/times-tables-path.md, "2. Learn"; mw-r3lxnc9.1): which three facts of a table he meets, and the run of one big card at a
// time: shown, asked with the answer hidden, flipped, and marked by himself. Each fact is got once, then the three are asked again in another order and got again. Pure code: no React,
// no storage, no clock, and nothing of any one family (it takes a RoundsFamily), so it can be lifted into learn-kit. Nothing here is written anywhere: he marks himself, so it proves nothing.

import type { RoundsFamily, RowMark } from '../../learn/table-family';
import { rowLabel } from './times-tables-list.ts';

/** How many facts one run of the cards holds: a child holds three or four new things at once. */
export const CARDS_AT_A_TIME = 3;

export const NOW_YOU_LABEL = 'Now you say it.';
export const MY_TURN_LABEL = 'My turn';
export const FLIP_LABEL = 'Flip';
export const GOT_IT_LABEL = 'I got it';
export const NOT_YET_LABEL = 'Not yet';
export const NEXT_LABEL = 'Next';
export const WHOLE_TABLE_LABEL = 'See the whole table';
export const BACK_TO_CARDS_LABEL = 'Back to the cards';
export const TRY_LABEL = 'Try them for real';
export const DONE_LABEL = 'Done';

/** The line the cards end on: what he did, in a count that is true. */
export const workedOn = (facts: number): string => `You worked on ${facts} ${facts === 1 ? 'fact' : 'facts'}.`;
/** The way on to the next ones: '3 more', or '1 more' when one row is left. */
export const moreLabel = (facts: number): string => `${facts} more`;

/** A fact with its answer hidden: '3 × 4 = ?', and with it: '3 × 4 = 12'. */
export const askedFact = (family: RoundsFamily, table: number, row: number): string => `${rowLabel(family, table, row)} = ?`;
export const wholeFact = (family: RoundsFamily, table: number, row: number): string => `${rowLabel(family, table, row)} = ${family.fact(table, row).answer}`;

/**
 * What the card shows: `show`, the fact with its answer (a new fact, or after "3 more"); `ask`, the answer hidden; `flipped`, the answer again and "I got it" or "Not yet"; `look`, the fact
 * once more after "Not yet".
 */
export type CardStep = 'show' | 'ask' | 'flipped' | 'look';

/** What he taps, besides the card itself. */
export type CardTap = 'my-turn' | 'flip' | 'got-it' | 'not-yet' | 'next';

export interface CardRun {
  /** The rows of this run, in the family's order. */
  readonly rows: readonly number[];
  /** The rows of the runs before it in this sitting: "3 more" passes them by. */
  readonly before: readonly number[];
  /** The rows still to be got in this asking; the first is the card on the screen, and with none the cards are over. */
  readonly queue: readonly number[];
  readonly step: CardStep;
  /** The rows got in this asking, in the order he got them. */
  readonly got: readonly number[];
  /** The rows shown with their answers so far: a fact is shown before it is asked, once. */
  readonly shown: readonly number[];
  /** Is this the second asking? */
  readonly again: boolean;
  /** Did this step bring another card (it is dealt), or change the one that was there? */
  readonly dealt: boolean;
}

/** What is kept of the table's rows: a mark by the row's number as text, and none for a row never answered. */
interface Marks {
  readonly rows?: Readonly<Record<string, RowMark | undefined>>;
}

/** The rows the next cards are of: the first three, in the family's order, that have no mark or are to be looked at again, passing by the rows already seen. */
export function rowsToLearn(family: RoundsFamily, path: Marks, seen: readonly number[] = []): number[] {
  return family.rows.filter((row) => !seen.includes(row) && (path.rows?.[String(row)] ?? 'missed') === 'missed').slice(0, CARDS_AT_A_TIME);
}

export const startCards = (rows: readonly number[], before: readonly number[] = []): CardRun => ({ rows, before, queue: rows, step: 'show', got: [], shown: rows.slice(0, 1), again: false, dealt: true });

/** The rows after this run's: what "3 more" would bring. */
export const rowsAfter = (family: RoundsFamily, path: Marks, run: CardRun): number[] => rowsToLearn(family, path, [...run.before, ...run.rows]);

/** The run of the rows after this one's. */
export const moreCards = (family: RoundsFamily, path: Marks, run: CardRun): CardRun => startCards(rowsAfter(family, path, run), [...run.before, ...run.rows]);

export const cardsOver = (run: CardRun): boolean => run.queue.length === 0;

const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((row, i) => row === b[i]);

/** The order of the second asking: not the order he got them in; of three, not the order they were first met in either, and never the fact he has just said first. */
function otherOrder(got: readonly number[], met: readonly number[]): readonly number[] {
  const [first, second, ...rest] = got;
  if (second === undefined) return got;
  const swapped = [second, first, ...rest];
  return rest.length > 0 && same(swapped, met) ? [second, ...rest, first] : swapped;
}

/** Brings the first of `queue`: a fact not yet shown in this run is shown, any other is asked. */
function deal(run: CardRun, queue: readonly number[]): CardRun {
  const isNew = !run.shown.includes(queue[0]);
  return { ...run, queue, step: isNew ? 'show' : 'ask', shown: isNew ? [...run.shown, queue[0]] : run.shown, dealt: true };
}

/** The run after a tap. A tap that is not one of the step's own changes nothing. */
export function tapCard(run: CardRun, tap: CardTap): CardRun {
  const [row, ...rest] = run.queue;
  if (row === undefined) return run;
  if (tap === 'my-turn' && run.step === 'show') return { ...run, step: 'ask', dealt: false };
  if (tap === 'flip' && run.step === 'ask') return { ...run, step: 'flipped', dealt: false };
  if (tap === 'not-yet' && run.step === 'flipped') return { ...run, step: 'look', dealt: false };
  if (tap === 'got-it' && run.step === 'flipped') {
    const got = [...run.got, row];
    if (rest.length > 0) return deal({ ...run, got }, rest);
    if (run.again) return { ...run, got, queue: [], dealt: true };
    return deal({ ...run, got: [], again: true }, otherOrder(got, run.rows));
  }
  // the card he had not yet comes back after the next one; with no other card left it comes straight back
  if (tap === 'next' && run.step === 'look') return deal(run, [...rest.slice(0, 1), row, ...rest.slice(1)]);
  return run;
}
