// src/worlds/maths/learn-cards.ts — The rules of Learn's cards (docs/make-it-stick.md, decisions 1 and 2, screens 1 to 4 and 6; mw-r3lxnc9.15): a sitting of the facts of a table he does not
// know, look-alikes apart, with facts he knows asked between. What card comes next, a miss, a fact put down and the end are the sitting's (src/learn/table-family/meet-sitting.ts), and which facts
// are meet-pick.ts's; here a new fact's card is taken through its three steps (shown, asked with the answer hidden, flipped and marked by himself), a tap is handed on to the sitting, and a fact's
// key is given the table and row it is drawn as. Pure code: no React, no storage, no clock (`now` is a parameter), and nothing of any one family (it takes a RoundsFamily), so it can be lifted
// into learn-kit. Nothing here is written anywhere: what a sitting keeps is learn-keep.ts's. What is kept of the sittings before (meet.ts's Meets) says how many this one teaches, which
// facts come first and whether there is a sitting at all today.
// A sitting opens on the check (screen 5; mw-r3lxnc9.17) when facts of an earlier day are owed one: a fact he knows, then each owed fact asked cold with a known one between. The facts to
// teach are picked when the check is over, so that one that slipped takes one of the sitting's places.

import { DAY } from 'learn-kit/graph';
import {
  MEET_RULES,
  alike,
  atOnceNext,
  begun,
  emptyMeets,
  factKey,
  factLevel,
  knownBetween,
  marked,
  nextCard,
  owed,
  pickNew,
  settled,
  sittingAnswered,
  sittingResult,
  sittingsToday,
  startSitting,
  tablesOfFact,
  type FactRecords,
  type KnownAsk,
  type Meeting,
  type Meets,
  type RoundsFamily,
  type RowMark,
  type Sitting,
  type SittingCard,
  type SittingResult,
  type TableMarks,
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
export const TIRED_LINE = 'Good work. That is enough for now.';
/** After the day's last sitting of new facts. */
export const ALL_TODAY_LINE = 'That is all the new facts for today.';
/** What the tick on a fact at the end means, for a screen reader. */
export const IN_LABEL = 'in for today';

/** The check's heading: "Last time's" when a fact asked was taught before yesterday. */
export const YESTERDAY_HEADING = 'Yesterday\'s facts';
export const LAST_TIME_HEADING = 'Last time\'s facts';
/** Said once, as the first owed fact is asked. */
export const checkIntro = (heading: string): string => `${heading}. Are they still there?`;
export const STILL_THERE_LINE = 'Still there!';
export const SLIPPED_LINE = 'It slipped. Here it is.';

/** How the check went, for the end's first line: '2 are still there. 1 came back today.' Empty with no check. */
export function checkedLine({ checked = [], sitting }: CardRun): string {
  const held = checked.filter(({ right }) => right).length;
  // only a slipped fact this sitting teaches has come back
  const back = checked.filter(({ fact, right }) => !right && sitting.taught.some((taught) => taught.fact === fact)).length;
  return [...(held ? [`${held} ${held === 1 ? 'is' : 'are'} still there.`] : []), ...(back ? [`${back} came back today.`] : [])].join(' ');
}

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
  /** The check, while it is on the screen: the sitting's own cards come after it. */
  readonly check?: Check;
  /** The owed facts asked in this sitting's check, in order. */
  readonly checked?: readonly Answer[];
}

/** A fact asked, and whether he had it. */
export interface Answer {
  readonly fact: string;
  readonly right: boolean;
}

/** A card of the check: an owed fact, or a known one asked before and between them. */
export interface CheckCard {
  readonly fact: string;
  readonly owed: boolean;
}

/** The check at a sitting's start, as it stands. */
export interface Check {
  /** The cards still to come, the one on the screen first. */
  readonly cards: readonly CheckCard[];
  /** The card on the screen was missed and is tapped in. */
  readonly mend: boolean;
  readonly heading: string;
  /** What the sitting after it is picked from: the meetings are settled as the owed facts are answered. */
  readonly family: RoundsFamily;
  readonly knows: Knows;
  readonly at: number;
  /** The known facts, the next to be asked first: as a sitting keeps them. */
  readonly known: readonly KnownAsk[];
  readonly knownAsked: readonly Answer[];
  readonly sureMisses: number;
}

/** What is known of him, for the pick: the table the cards are of and its marks, what he has shown of each fact, and the tables that are solid and that he has. */
export interface Knows {
  readonly table: number;
  /** By the row's number as text: none for a row never answered. */
  readonly marks: Readonly<Record<string, RowMark | undefined>>;
  /** Every table's marks, so that a fact red on its other table is not one he knows; none when absent. */
  readonly tableMarks?: TableMarks;
  readonly records: FactRecords;
  readonly solid: readonly number[];
  readonly open: readonly number[];
  /** What is kept of the sittings before; none when absent. */
  readonly meets?: Meets;
}

/** The phone's calendar day of a time, as text. */
export const dayOf = (time: number): string => new Date(time).toDateString();

/** Has he had the day's sittings of new facts? Only one with a fact in for today counts. */
export const enoughToday = (meets: Meets, now: number): boolean => sittingsToday(meets, now, dayOf) >= MEET_RULES.sittingsADay;

/** Is a fact's last meeting one that waits for its check the next day? (meet.ts's `owed` says which of these are cold.) */
const waitsForCheck = ({ in: inToday, down, tired, next }: Meeting): boolean => inToday && !down && !tired && next === undefined;

/** The facts that are no new ones: those taught in the last `learningDays`, and those in for today that wait for their check. */
function stillLearning({ facts }: Meets, now: number): string[] {
  return Object.entries(facts).flatMap(([fact, kept]) => {
    const last = kept?.meetings[kept.meetings.length - 1];
    return last && (now - last.at < MEET_RULES.learningDays * DAY || waitsForCheck(last)) ? [fact] : [];
  });
}

/**
 * The facts (by key) the next sitting teaches, `atOnceNext` of them: first those already begun (lost, put down or left; one put down only from the next day), then those of the table he
 * does not know, unlike each other and unlike those still being learned and `before`, which it passes by. A fact begun that is too like one already taken waits for a later sitting.
 */
export function factsToLearn(
  family: RoundsFamily,
  { table, marks, tableMarks, records, solid, meets = emptyMeets() }: Knows,
  before: readonly string[] = [],
  now = 0,
  slipped: readonly string[] = [],
): string[] {
  const { alikeMost } = MEET_RULES;
  const count = atOnceNext(meets, now);
  const waiting = begun(meets, now, dayOf);
  const again: string[] = [];
  // one that slipped in this sitting's check comes before an older one begun
  for (const fact of [...waiting.filter((one) => slipped.includes(one)), ...waiting.filter((one) => !slipped.includes(one))]) {
    if (again.length < count && again.every((other) => alike(family, fact, other) <= alikeMost)) again.push(fact);
  }
  const learning = [...new Set([...before, ...stillLearning(meets, now), ...again])];
  const fresh = pickNew(family, table, { records, marks, tableMarks, solid, learning, count: count - again.length, alikeMost }).map((row) => factKey(family, table, row));
  // pickNew takes a look-alike alone rather than nothing: with a fact begun there is something, and the look-alike waits
  return [...again, ...fresh.filter((fact) => again.every((other) => alike(family, fact, other) <= alikeMost))];
}

/** The facts owed a check at `now`, this table's first and then any, `checksMost` at most. */
function dueChecks(family: RoundsFamily, { table, meets = emptyMeets() }: Knows, now: number): string[] {
  const all = owed(meets, now, dayOf, { ...MEET_RULES, checksMost: Number.POSITIVE_INFINITY });
  const ofTable = (fact: string): boolean => tablesOfFact(family, fact).includes(table);
  return [...all.filter(ofTable), ...all.filter((fact) => !ofTable(fact))].slice(0, MEET_RULES.checksMost);
}

/** Was a fact's last meeting before yesterday? */
function beforeYesterday(meets: Meets, fact: string, now: number): boolean {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const meetings = meets.facts[fact]?.meetings ?? [];
  const last = meetings[meetings.length - 1];
  return last !== undefined && dayOf(last.at) !== yesterday.toDateString();
}

/** The check of the facts owed one: a fact he knows well first, so that his first answer is a right one, then each owed fact with a known one between. */
function startCheck(family: RoundsFamily, knows: Knows, due: readonly string[], now: number, before: readonly string[]): CardRun {
  const meets = knows.meets ?? emptyMeets();
  // no fact that waits for a check is asked as a known one
  const waiting = new Set(owed(meets, now, dayOf, { ...MEET_RULES, checksMost: Number.POSITIVE_INFINITY }));
  let known = knownBetween(family, knows.table, { ...knows, now }).filter(({ fact }) => !waiting.has(fact));
  // known well: one his record holds, a fast one before any
  const well = known.find(({ fact }) => factLevel(knows.records[fact]) === 'fast') ?? known.find(({ sure }) => sure);
  if (well) known = [well, ...known.filter((other) => other !== well)];
  const cards: CheckCard[] = [];
  let next = 0;
  for (const fact of due) {
    // with few known facts they come round again
    if (known.length) cards.push({ fact: known[next++ % known.length].fact, owed: false });
    cards.push({ fact, owed: true });
  }
  const heading = due.some((fact) => beforeYesterday(meets, fact, now)) ? LAST_TIME_HEADING : YESTERDAY_HEADING;
  return {
    sitting: startSitting({ teach: [], known: [] }),
    step: 'show',
    before,
    dealt: true,
    check: { cards, mend: false, heading, family, knows, at: now, known, knownAsked: [], sureMisses: 0 },
    checked: [],
  };
}

/** The card on the screen: the check's while there is one, then the sitting's. */
export function cardOf({ check, sitting }: CardRun): SittingCard {
  if (!check) return nextCard(sitting);
  const { fact } = check.cards[0];
  return check.mend ? { kind: 'mend', fact, otherWay: false } : { kind: 'ask', fact, cold: true };
}

/** Has he missed enough sure facts running to be worn out? So from that miss on, though its mend is still to tap. */
const wornOut = ({ sureMisses }: Check): boolean => sureMisses >= MEET_RULES.tiredAt;

/** The sitting once its check is over: the facts to teach, those that slipped among them, and the known ones asked in the check counted as asked. */
function afterCheck(run: CardRun, check: Check): CardRun {
  const { family, knows, at, known, knownAsked, sureMisses } = check;
  const tired = wornOut(check);
  const checked = run.checked ?? [];
  const slipped = checked.filter(({ right }) => !right).map(({ fact }) => fact);
  // one still there is no new fact, though what was read before the check does not know it yet
  const still = checked.filter(({ right }) => right).map(({ fact }) => fact);
  const teach = tired ? [] : factsToLearn(family, knows, [...run.before, ...still], at, slipped);
  // the misses go in with the start: with nothing to teach, the first card is picked by them
  const sitting: Sitting = { ...startSitting({ teach, known: tired ? [] : known, sureMisses }), knownAsked, tired };
  return { ...run, sitting, check: undefined, step: 'show', dealt: true };
}

/** The check after its card is done. */
function onward(run: CardRun, check: Check): CardRun {
  const [, ...rest] = check.cards;
  if (wornOut(check) || rest.length === 0) return afterCheck(run, check);
  return { ...run, check: { ...check, cards: rest, mend: false }, dealt: true };
}

/** The run after a tap on a card of the check. */
function tapCheck(run: CardRun, check: Check, tap: CardTap): CardRun {
  if (check.mend) return tap === 'mended' ? onward(run, check) : run;
  if (tap !== 'right' && tap !== 'miss') return run;
  const right = tap === 'right';
  const { fact, owed: isOwed } = check.cards[0];
  let after: Check = check;
  let { checked = [] } = run;
  if (isOwed) {
    checked = [...checked, { fact, right }];
    after = { ...check, knows: { ...check.knows, meets: settled(check.knows.meets ?? emptyMeets(), fact, right) } };
  } else {
    // as in a sitting (meet-sitting.ts): one asked goes to the back, one missed is gone, and sure ones missed running are counted
    const had = check.known.find((ask) => ask.fact === fact);
    const others = check.known.filter((ask) => ask !== had);
    after = {
      ...check,
      // one missed is not asked again between the checks either
      cards: right ? check.cards : [check.cards[0], ...check.cards.slice(1).filter((card) => card.owed || card.fact !== fact)],
      known: right && had ? [...others, had] : others,
      knownAsked: [...check.knownAsked, { fact, right }],
      sureMisses: had?.sure && !right ? check.sureMisses + 1 : 0,
    };
  }
  return right ? onward({ ...run, checked }, after) : { ...run, checked, check: { ...after, mend: true }, step: 'show', dealt: false };
}

/**
 * A sitting of the facts to learn, with the facts he knows between, its check first when facts are owed one; null when there is nothing to check or to learn, or he has had
 * the day's sittings.
 */
export function startCards(family: RoundsFamily, knows: Knows, now: number, before: readonly string[] = []): CardRun | null {
  if (enoughToday(knows.meets ?? emptyMeets(), now)) return null;
  const due = dueChecks(family, knows, now);
  if (due.length > 0) return startCheck(family, knows, due, now, before);
  const teach = factsToLearn(family, knows, before, now);
  if (teach.length === 0) return null;
  return { sitting: startSitting({ teach, known: knownBetween(family, knows.table, { ...knows, now }) }), step: 'show', before, dealt: true };
}

/** The facts of this sitting he has met, in order. */
export const metFacts = (run: CardRun): readonly TaughtFact[] => run.sitting.taught.filter((fact) => fact.brought);

const metSoFar = (run: CardRun): string[] => [...run.before, ...(run.checked ?? []).map(({ fact }) => fact), ...metFacts(run).map(({ fact }) => fact)];

/** The facts "More facts" would teach. */
export const factsAfter = (family: RoundsFamily, knows: Knows, run: CardRun, now = 0): string[] =>
  enoughToday(knows.meets ?? emptyMeets(), now) ? [] : factsToLearn(family, knows, metSoFar(run), now);

/** The sitting after this one. */
export const moreCards = (family: RoundsFamily, knows: Knows, run: CardRun, now: number): CardRun | null => startCards(family, knows, now, metSoFar(run));

export const cardsOver = (run: CardRun): boolean => cardOf(run).kind === 'end';

/** What the sitting did, as it is kept: in its check only the known facts asked (the owed ones are kept as they are answered). */
export const resultOf = ({ check, sitting }: CardRun): SittingResult =>
  check ? { tired: wornOut(check), facts: [], known: [...check.knownAsked] } : sittingResult(sitting);

/** What the phone checked between two states of a run: the fact, whether it was asked cold, and whether it was owed a check; null when the card was no asking. */
export function answerOf(before: CardRun, after: CardRun): (Answer & { cold: boolean; owed: boolean }) | null {
  if (!before.check) {
    const answer = answerBetween(before.sitting, after.sitting);
    return answer && { ...answer, owed: false };
  }
  if (before === after || before.check.mend) return null;
  const { fact, owed: isOwed } = before.check.cards[0];
  return { fact, cold: true, right: !after.check?.mend, owed: isOwed };
}

/** What the phone checked between two states of a sitting: the fact asked, whether it was one he knows asked cold, and whether he had it; null when the card was no asking. */
export function answerBetween(before: Sitting, after: Sitting): { fact: string; cold: boolean; right: boolean } | null {
  const card = nextCard(before);
  if (card.kind !== 'ask' || after === before) return null;
  const asks = card.cold ? after.knownAsked : (after.taught.find((taught) => taught.fact === card.fact)?.asks ?? []);
  const last = asks[asks.length - 1];
  return last ? { fact: card.fact, cold: card.cold, right: last.right } : null;
}

/** The table and row a fact is drawn as: this table's when it is a fact of it, else those of the first table he has that holds it. */
export function placeOf(family: RoundsFamily, table: number, open: readonly number[], fact: string): { table: number; row: number } {
  const tables = tablesOfFact(family, fact);
  const at = [table, ...open, ...tables].find((t) => tables.includes(t)) ?? table;
  return { table: at, row: family.rows.find((row) => factKey(family, at, row) === fact) ?? family.rows[0] };
}

/** The run after a tap. A tap that is not one of the step's own changes nothing. */
export function tapCard(run: CardRun, tap: CardTap): CardRun {
  if (run.check) return tapCheck(run, run.check, tap);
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
