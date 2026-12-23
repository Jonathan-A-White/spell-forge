// src/worlds/maths/learn-cards.ts — The rules of Learn's cards (docs/times-tables-path.md, "2. Learn"; mw-r3lxnc9.1): which facts of a table he meets, three at most (those he does not know,
// look-alikes apart: docs/make-it-stick.md, decision 2; meet-pick.ts picks them), and the run of one big card at a
// time: shown, asked with the answer hidden, flipped, and marked by himself. Then the three are asked again in another order, on the number pad (mw-r3lxnc9.11): the phone checks, a miss is
// mended and asked again after the next card, and the cards end when each has been answered right. "I got it" only moves him on. Pure code: no React, no storage, no clock, and nothing of any
// one family (it takes a RoundsFamily), so it can be lifted into learn-kit. Nothing here is written anywhere.

import { factKey, pickNew, type FactRecords, type RoundsFamily, type RowMark } from '../../learn/table-family';
import { rowLabel } from './times-tables-list.ts';

/** How many facts one run of the cards holds: a child holds three or four new things at once. */
export const CARDS_AT_A_TIME = 3;

/** The most digit pairs two facts may share and still be met together (meet-pick.ts, `alike`). */
export const CARDS_ALIKE_MOST = 2;

export const NOW_YOU_LABEL = 'Now you say it.';
/** The flip card's line, as it is drawn and as it is said. */
export const SAY_IT_LABEL = 'Say it. Then flip.';
export const SAY_IT_SAID = 'Say it out loud. Then flip.';
export const MY_TURN_LABEL = 'My turn';
export const FLIP_LABEL = 'Flip';
export const GOT_IT_LABEL = 'I got it';
export const NOT_YET_LABEL = 'Not yet';
export const WHOLE_TABLE_LABEL = 'See the whole table';
export const BACK_TO_CARDS_LABEL = 'Back to the cards';
export const TRY_LABEL = 'Try them for real';
export const DONE_LABEL = 'Done';

/** The line the cards end on: what he did, in a count that is true. */
export const workedOn = (facts: number): string => `You worked on ${facts} ${facts === 1 ? 'fact' : 'facts'}.`;
/** The way on to the next ones: '3 more', or fewer when fewer are left to meet together. */
export const moreLabel = (facts: number): string => `${facts} more`;

/** A fact with its answer hidden: '3 × 4 = ?', and with it: '3 × 4 = 12'. */
export const askedFact = (family: RoundsFamily, table: number, row: number): string => `${rowLabel(family, table, row)} = ?`;
export const wholeFact = (family: RoundsFamily, table: number, row: number): string => `${rowLabel(family, table, row)} = ${family.fact(table, row).answer}`;

/**
 * What the card shows: `show`, the fact with its answer (a new fact, or after "3 more"); `ask`, the answer hidden; `flipped`, the answer again and "I got it" or "Not yet"; `pad`, the number pad
 * asks it (learn-do-card.tsx); `mend`, the fact in sight to be tapped in, after "Not yet" or a miss on the pad.
 */
export type CardStep = 'show' | 'ask' | 'flipped' | 'pad' | 'mend';

/** What he taps, besides the card itself; and what the pad's card says of him: `right` and `miss` when it asked, `mended` when he has tapped the answer in. */
export type CardTap = 'my-turn' | 'flip' | 'got-it' | 'not-yet' | 'right' | 'miss' | 'mended';

export interface CardRun {
  /** The rows of this run, in the order they are met. */
  readonly rows: readonly number[];
  /** The rows of the runs before it in this sitting: "3 more" passes them by. */
  readonly before: readonly number[];
  /** The rows still to be got in this asking; the first is the card on the screen, and with none the cards are over. */
  readonly queue: readonly number[];
  readonly step: CardStep;
  /** Is this the second asking, on the pad? */
  readonly again: boolean;
  /** Did this step bring another card (it is dealt), or change the one that was there? */
  readonly dealt: boolean;
}

/** What is kept of the table's rows: a mark by the row's number as text, and none for a row never answered. */
interface Marks {
  readonly rows?: Readonly<Record<string, RowMark | undefined>>;
}

/** What is known of him, for the pick: the table the cards are of, what he has shown of each fact and the tables that are solid. */
export interface Knows {
  readonly table: number;
  readonly records: FactRecords;
  readonly solid: readonly number[];
}

/**
 * The rows the next cards are of, passing by the rows already seen. With `knows`, a pick of the facts he does not know, unlike each other and unlike
 * those seen (meet-pick.ts); without it, the first three rows, in the family's order, that have no mark or are to be looked at again.
 */
export function rowsToLearn(family: RoundsFamily, path: Marks, seen: readonly number[] = [], knows?: Knows): number[] {
  if (!knows) return family.rows.filter((row) => !seen.includes(row) && (path.rows?.[String(row)] ?? 'missed') === 'missed').slice(0, CARDS_AT_A_TIME);
  const { table, records, solid } = knows;
  const learning = seen.map((row) => factKey(family, table, row));
  return pickNew(family, table, { records, marks: path.rows ?? {}, solid, learning, count: CARDS_AT_A_TIME, alikeMost: CARDS_ALIKE_MOST });
}

export const startCards = (rows: readonly number[], before: readonly number[] = []): CardRun => ({ rows, before, queue: rows, step: 'show', again: false, dealt: true });

/** The rows after this run's: what "3 more" would bring. */
export const rowsAfter = (family: RoundsFamily, path: Marks, run: CardRun, knows?: Knows): number[] => rowsToLearn(family, path, [...run.before, ...run.rows], knows);

/** The run of the rows after this one's. */
export const moreCards = (family: RoundsFamily, path: Marks, run: CardRun, knows?: Knows): CardRun => startCards(rowsAfter(family, path, run, knows), [...run.before, ...run.rows]);

export const cardsOver = (run: CardRun): boolean => run.queue.length === 0;

/** The order of the pad's asking: not the order they were met in, and of three never the fact he has just seen first. */
function otherOrder(met: readonly number[]): readonly number[] {
  const [first, second, ...rest] = met;
  return second === undefined ? met : [second, first, ...rest];
}

/** On from the card he has done with, in the first asking: the next fact is shown; after the last, the pad asks them all. */
function onFromFlip(run: CardRun): CardRun {
  const [, ...rest] = run.queue;
  if (rest.length > 0) return { ...run, queue: rest, step: 'show', dealt: true };
  return { ...run, queue: otherOrder(run.rows), step: 'pad', again: true, dealt: true };
}

/** The run after a tap. A tap that is not one of the step's own changes nothing. */
export function tapCard(run: CardRun, tap: CardTap): CardRun {
  const [row, ...rest] = run.queue;
  if (row === undefined) return run;
  if (tap === 'my-turn' && run.step === 'show') return { ...run, step: 'ask', dealt: false };
  if (tap === 'flip' && run.step === 'ask') return { ...run, step: 'flipped', dealt: false };
  if (tap === 'got-it' && run.step === 'flipped') return onFromFlip(run);
  if (tap === 'not-yet' && run.step === 'flipped') return { ...run, step: 'mend', dealt: false };
  if (tap === 'right' && run.step === 'pad') return { ...run, queue: rest, dealt: true };
  if (tap === 'miss' && run.step === 'pad') return { ...run, step: 'mend', dealt: false };
  if (tap === 'mended' && run.step === 'mend') {
    if (!run.again) return onFromFlip(run);
    // the fact he missed comes back after the next one; with no other card left it comes straight back
    return { ...run, queue: [...rest.slice(0, 1), row, ...rest.slice(1)], step: 'pad', dealt: true };
  }
  return run;
}
