// src/worlds/maths/maths-earnings.ts: what Math says happened, never what it is worth (docs/kestrel-home.md, 'What Math earns, beside Spelling').
// From one answer (how it was given, the fact's record before and after, whether its table went solid with it) the Earnings to feed `earn`
// (src/rewards), which prices them; Math never touches a coin, the streak or the creature. The rule in one line: effort feeds the creature, proof
// pays coins. A right answer with no hint is a 'right' (a fact only when it was due or had no record: right today counts once); an answer by a
// chosen tile or after help is nothing; a fact made fast is 'mastered' once; a table made solid is a 'set' once. A label names the fact or the table,
// never its product. Pure, but for payEarnings, the one place Math calls the `earn` it is given.
import type { Earning } from '../../rewards';
import { factLevel, mathsGraph, TIMES, TIMES_TABLES, type FactHow, type FactLevel, type MathsFamily, type MathsNode, type TableTries } from '../../learn/maths';
import { triesSolid } from '../../learn/solid-rule';
import type { FactChange, FactsKept } from './fact-store';

/** What Math is given to say what happened: the shell's `earn` for the open child (src/shell/screens/maths.tsx). */
export type MathsEarn = (earning: Earning) => Promise<unknown>;

/** A times fact an answer was of: its key, whether it was due (or new) when answered, and its level before and after. */
export interface FactHappened {
  key: string;
  due: boolean;
  before: FactLevel;
  after: FactLevel;
}

/** What happened at one answer. */
export interface Happened {
  right: boolean;
  /** How it was answered: from memory ('recalled', or 'timed' in Time me), after help, or by choosing a tile or following the teaching. */
  how: FactHow;
  /** The times fact it was of, when its record was written by this answer. Absent for a problem that is no times fact, and for an answer that writes no record. */
  fact?: FactHappened;
  /** The table that went solid with this answer, if one did. */
  solidTable?: number;
  /** The family the fact and the table are of; times when absent. It words the labels and names the once ids. */
  family?: MathsFamily;
}

/** A change of a record, as the earnings read it. */
export function factChanged(change: FactChange): FactHappened {
  return { key: change.fact, due: change.due, before: factLevel(change.before), after: factLevel(change.after) };
}

const SUBJECT = 'maths' as const;

/** '7 × 8 made fast' (times), '28 ÷ 4 made fast' (another family, by its sign and the code of its keys): the fact, never its answer. */
export function madeFastLabel(key: string, family: Pick<MathsFamily, 'sign' | 'code'> = TIMES): string {
  const [a, b] = key.split(family.code);
  return `${a} ${family.sign} ${b} made fast`;
}

/** '×4 made solid' (times), the family's own short name of a table for another. */
export function madeSolidLabel(table: number, family: Pick<MathsFamily, 'words'> = TIMES): string {
  return `${family.words.short(table)} made solid`;
}

/**
 * The once id of a table made solid, and of a fact made fast: one each, however often it is lost and won again. Under the family's id and code, so the times tables'
 * stay 'maths:times:x4:solid' and 'maths:times:4x7:fast' (what is already paid is never paid again) and no other family's is ever one of them.
 */
const solidOnce = (table: number, family: Pick<MathsFamily, 'id' | 'code'> = TIMES): string => `maths:${family.id}:${family.code}${table}:solid`;
const fastOnce = (key: string, family: Pick<MathsFamily, 'id'> = TIMES): string => `maths:${family.id}:${key}:fast`;

/**
 * A fact still there the next day (Learn's check, mw-r3lxnc9.17): a step of one coin, the first time ever, under the family's id and the fact's key
 * ('maths:times:3x4:held'). The label names the fact, never its product.
 */
export function heldEarning(key: string, family: Pick<MathsFamily, 'id' | 'sign' | 'code'> = TIMES): Earning {
  const [a, b] = key.split(family.code);
  return { kind: 'step', subject: SUBJECT, label: `${a} ${family.sign} ${b} still there`, once: `maths:${family.id}:${key}:held` };
}

/**
 * What he already holds, as earnings, for the first open after the update (docs/kestrel-home.md, 'What he already holds is paid, once'): a 'set' for every table
 * solid now (by the times-tables node's rule over the table's own tries) and a 'mastered' for every fact fast now, each with the once id and label the live path
 * gives it, so `earn` pays each once and the ledger refuses a second. Tables first, by number, then facts in the order they are kept. Pure: it reads, never pays.
 */
export function owedEarnings(kept: { tableTries?: TableTries }, facts: FactsKept): Earning[] {
  const rule = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;
  const owed: Earning[] = [];
  const tries = kept.tableTries ?? {};
  for (const key of Object.keys(tries).sort((a, b) => Number(a) - Number(b))) {
    const table = Number(key);
    if (!Number.isInteger(table) || !triesSolid(tries[key] ?? [], rule)) continue;
    owed.push({ kind: 'set', subject: SUBJECT, label: madeSolidLabel(table), once: solidOnce(table) });
  }
  for (const [key, known] of Object.entries(facts.facts ?? {})) {
    if (factLevel(known) !== 'fast') continue;
    owed.push({ kind: 'mastered', subject: SUBJECT, label: madeFastLabel(key), once: fastOnce(key) });
  }
  return owed;
}

/**
 * The earnings of one answer, in the order they are paid. A 'right' for a right answer from memory that counted (a times fact only when it was due or new); a 'mastered'
 * for a fact that became fast, once; a 'set' for a table that became solid, once. A wrong answer, an answer after help and an answer by a chosen tile are nothing.
 */
export function answerEarnings(happened: Happened): Earning[] {
  const { right, how, fact, solidTable, family = TIMES } = happened;
  if (!right || how === 'chosen' || how === 'helped') return [];
  const earnings: Earning[] = [];
  if (!fact || fact.due) earnings.push({ kind: 'right', subject: SUBJECT });
  if (fact && fact.before !== 'fast' && fact.after === 'fast') {
    earnings.push({ kind: 'mastered', subject: SUBJECT, label: madeFastLabel(fact.key, family), once: fastOnce(fact.key, family) });
  }
  if (solidTable !== undefined) {
    earnings.push({ kind: 'set', subject: SUBJECT, label: madeSolidLabel(solidTable, family), once: solidOnce(solidTable, family) });
  }
  return earnings;
}

/** What a sitting held: first askings answered, how many right, and when it began and ended (ms). */
export interface SittingHeld {
  answered: number;
  right: number;
  startedAt: number;
  endedAt: number;
}

/** A sitting ended: what he answered, or none when he answered nothing. */
export function sittingEarning(held: SittingHeld): Earning | null {
  if (held.answered <= 0) return null;
  return { kind: 'sitting', subject: SUBJECT, answered: held.answered, right: held.right, startedAt: held.startedAt, endedAt: held.endedAt };
}

/** Says each earning to `earn`, in order; no `earn` is no earning, and a refusal is never a reason to stop a round. */
export function payEarnings(earn: MathsEarn | undefined, earnings: readonly Earning[]): void {
  if (!earn) return;
  for (const earning of earnings) {
    try {
      void Promise.resolve(earn(earning)).catch(() => undefined);
    } catch {
      // a reward that cannot be paid is no reason to stop a round
    }
  }
}

/**
 * The first askings answered since the last sitting ended: a screen says one sitting for them when a round ends, or when Math is left with answers given. `startedAt` is the first answer's time, null until there is one: Math open and idle is no sitting.
 * While the page is hidden a copy of it is kept (keepHeld); `takeBack` removes that copy, and is false when another opening has paid it.
 */
export type Held = Omit<SittingHeld, 'endedAt' | 'startedAt'> & { startedAt: number | null; takeBack?: () => boolean };

/** Where the copies of sittings are kept for a page that may never come back (kept-sitting.ts). */
export interface SittingStore {
  /** Keeps a copy under its id; false when it could not be written. */
  put: (id: string, sitting: SittingHeld) => boolean;
  /** Removes a copy; false when there is none. */
  take: (id: string) => boolean;
  /** Removes every copy, and gives them. */
  takeAll: () => SittingHeld[];
}

/** A fresh count of a sitting, with no answer yet. */
export const heldNow = (): Held => ({ answered: 0, right: 0, startedAt: null });

/** Marks the sitting begun at its first answer; a later answer leaves it. */
export function beginSitting(held: Held, now = Date.now()): void {
  held.startedAt ??= now;
}

/** One first asking answered: counted, and the sitting begun by the first. */
export function noteAnswered(held: Held, right: boolean, now = Date.now()): void {
  beginSitting(held, now);
  held.answered += 1;
  if (right) held.right += 1;
}

const clear = (held: Held): void => {
  held.answered = 0;
  held.right = 0;
  held.startedAt = null;
};

/** The screen has the sitting again: its kept copy is removed. A copy already paid by another opening takes what it held out of this one, so no answer is paid twice. */
export function takeBack(held: Held): void {
  const take = held.takeBack;
  held.takeBack = undefined;
  if (take && !take()) clear(held);
}

/**
 * The page is hidden, and may never come back (a closed app unmounts nothing): a copy of the sitting is kept, to be paid at the next opening (payKeptSittings). Nothing is paid here,
 * so a glance away costs and earns nothing. A sitting with no answer is not kept.
 */
export function keepHeld(held: Held, store: SittingStore | undefined, now = Date.now()): void {
  takeBack(held);
  if (!store || held.answered <= 0) return;
  const startedAt = held.startedAt ?? now;
  const id = `${startedAt}-${Math.random().toString(36).slice(2, 8)}`;
  if (store.put(id, { answered: held.answered, right: held.right, startedAt, endedAt: now })) held.takeBack = () => store.take(id);
}

/** An opening of Math pays the sittings a closed app left, each once: a copy is removed before it is said to `earn`. */
export function payKeptSittings(store: SittingStore, earn: MathsEarn | undefined): void {
  if (!earn) return;
  payEarnings(
    earn,
    store.takeAll().flatMap((sitting) => sittingEarning(sitting) ?? []),
  );
}

/** Says the sitting held, if he answered anything, and starts the next one. A screen never touches a coin, the streak or the creature: `earn` is the shell's. */
export function endSitting(held: Held, earn: MathsEarn | undefined, now = Date.now()): void {
  takeBack(held);
  const sitting = sittingEarning({ answered: held.answered, right: held.right, startedAt: held.startedAt ?? now, endedAt: now });
  clear(held);
  if (sitting) payEarnings(earn, [sitting]);
}
