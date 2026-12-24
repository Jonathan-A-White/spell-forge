// src/worlds/maths/learn-cards.ts — The rules of Learn's cards (docs/make-it-stick.md, decisions 1 and 2, screens 1 to 4 and 6; mw-r3lxnc9.15): a sitting of the facts of a table he does not
// know, look-alikes apart, with facts he knows asked between. What card comes next, a miss, a fact put down and the end are the sitting's (src/learn/table-family/meet-sitting.ts), and which facts
// are meet-pick.ts's; here a new fact's card is taken through its three steps (shown, asked with the answer hidden, flipped and marked by himself), a tap is handed on to the sitting, and a fact's
// key is given the table and row it is drawn as. Pure code: no React, no storage, no clock (`now` is a parameter), and nothing of any one family (it takes a RoundsFamily), so it can be lifted
// into learn-kit. Nothing here is written anywhere.

import {
  MEET_RULES,
  factKey,
  knownBetween,
  marked,
  nextCard,
  pickNew,
  sittingAnswered,
  startSitting,
  tablesOfFact,
  type FactRecords,
  type RoundsFamily,
  type RowMark,
  type Sitting,
  type TaughtFact,
} from '../../learn/table-family';
import { rowLabel } from './times-tables-list.ts';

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
export const MORE_FACTS_LABEL = 'More facts';
export const DONE_LABEL = 'Done';

/** A fact put down for today, said once: at its third miss. */
export const TRICKY_LINE = 'This one is tricky. It comes back another day.';
/** Under the facts he worked on, when one of them is in for today and so is asked again. */
export const TOMORROW_LINE = 'See if they are still there tomorrow.';
/** The whole of what a sitting that ended early says: he was worn out. */
export const TIRED_LINE = 'Good work. More tomorrow.';
/** What the tick on a fact at the end means, for a screen reader. */
export const IN_LABEL = 'in for today';

/** The line the cards end on: what he did, in a count that is true. */
export const workedOn = (facts: number): string => `You worked on ${facts} ${facts === 1 ? 'fact' : 'facts'}.`;

const COUNTS = ['none', 'one', 'two', 'three'] as const;
/** What the dots say to a screen reader, in words: a digit could be the answer to the fact he is asked. */
export const dotsLabel = (inToday: number, facts: number): string => `Facts in for today: ${COUNTS[inToday] ?? 'many'} of ${COUNTS[facts] ?? 'many'}`;

/** A fact with its answer hidden: '3 × 4 = ?', and with it: '3 × 4 = 12'. */
export const askedFact = (family: RoundsFamily, table: number, row: number): string => `${rowLabel(family, table, row)} = ?`;
export const wholeFact = (family: RoundsFamily, table: number, row: number): string => `${rowLabel(family, table, row)} = ${family.fact(table, row).answer}`;

/** How far a new fact's card has come: `show`, the fact with its answer; `ask`, the answer hidden; `flipped`, the answer again and "I got it" or "Not yet". */
export type LookStep = 'show' | 'ask' | 'flipped';

/** What he taps, besides the card itself; and what the pad's card says of him: `right` and `miss` when it asked, `mended` when he has tapped the answer in. */
export type CardTap = 'my-turn' | 'flip' | 'got-it' | 'not-yet' | 'right' | 'miss' | 'mended';

export interface CardRun {
  /** The sitting: its card is the one on the screen. */
  readonly sitting: Sitting;
  /** Where he is in a look card; `show` on every other. */
  readonly step: LookStep;
  /** The facts (by key) of the sittings before this one, this visit: "More facts" passes them by. */
  readonly before: readonly string[];
  /** Did this step bring another card (it is dealt), or change the one that was there? */
  readonly dealt: boolean;
}

/** What is known of him, for the pick: the table the cards are of and its marks, what he has shown of each fact, and the tables that are solid and that he has. */
export interface Knows {
  readonly table: number;
  /** By the row's number as text: none for a row never answered. */
  readonly marks: Readonly<Record<string, RowMark | undefined>>;
  readonly records: FactRecords;
  readonly solid: readonly number[];
  readonly open: readonly number[];
}

/** The facts (by key) the next sitting teaches: those of the table he does not know, unlike each other and unlike `met`, which it passes by. */
export function factsToLearn(family: RoundsFamily, { table, marks, records, solid }: Knows, met: readonly string[] = []): string[] {
  const { atOnce, alikeMost } = MEET_RULES;
  return pickNew(family, table, { records, marks, solid, learning: met, count: atOnce.start, alikeMost }).map((row) => factKey(family, table, row));
}

/** A sitting of the facts to learn, with the facts he knows between; null when there is none to learn. */
export function startCards(family: RoundsFamily, knows: Knows, now: number, before: readonly string[] = []): CardRun | null {
  const teach = factsToLearn(family, knows, before);
  if (teach.length === 0) return null;
  return { sitting: startSitting({ teach, known: knownBetween(family, knows.table, { ...knows, now }) }), step: 'show', before, dealt: true };
}

/** The facts of this sitting he has met, in order. */
export const metFacts = (run: CardRun): readonly TaughtFact[] => run.sitting.taught.filter((fact) => fact.brought);

const metSoFar = (run: CardRun): string[] => [...run.before, ...metFacts(run).map(({ fact }) => fact)];

/** The facts "More facts" would teach. */
export const factsAfter = (family: RoundsFamily, knows: Knows, run: CardRun): string[] => factsToLearn(family, knows, metSoFar(run));

/** The sitting after this one. */
export const moreCards = (family: RoundsFamily, knows: Knows, run: CardRun, now: number): CardRun | null => startCards(family, knows, now, metSoFar(run));

export const cardsOver = (run: CardRun): boolean => nextCard(run.sitting).kind === 'end';

/** The table and row a fact is drawn as: this table's when it is a fact of it, else those of the first table he has that holds it. */
export function placeOf(family: RoundsFamily, table: number, open: readonly number[], fact: string): { table: number; row: number } {
  const tables = tablesOfFact(family, fact);
  const at = [table, ...open, ...tables].find((t) => tables.includes(t)) ?? table;
  return { table: at, row: family.rows.find((row) => factKey(family, at, row) === fact) ?? family.rows[0] };
}

/** The run after a tap. A tap that is not one of the step's own changes nothing. */
export function tapCard(run: CardRun, tap: CardTap): CardRun {
  const { sitting, step } = run;
  const { kind } = nextCard(sitting);
  /** On to the sitting's next card; a mend is the same card, changed. */
  const on = (next: Sitting): CardRun => ({ ...run, sitting: next, step: 'show', dealt: nextCard(next).kind !== 'mend' });
  if (kind === 'look') {
    if (tap === 'my-turn' && step === 'show') return { ...run, step: 'ask', dealt: false };
    if (tap === 'flip' && step === 'ask') return { ...run, step: 'flipped', dealt: false };
    if ((tap === 'got-it' || tap === 'not-yet') && step === 'flipped') return on(marked(sitting, tap === 'got-it'));
  }
  if (kind === 'ask' && (tap === 'right' || tap === 'miss')) return on(sittingAnswered(sitting, tap === 'right'));
  if (kind === 'mend' && tap === 'mended') return on(sittingAnswered(sitting, true));
  return run;
}
