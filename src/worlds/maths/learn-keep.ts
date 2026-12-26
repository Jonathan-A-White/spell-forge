// src/worlds/maths/learn-keep.ts — What a sitting of Learn keeps and pays (docs/make-it-stick.md, decisions 2, 5 and 7; mw-r3lxnc9.16), every write in one place: a meeting for each
// taught fact that was asked (meet-store.ts), the mark of a fact in for today raised to nearly (table-path-store.ts), a known fact asked cold written and paid as any answer is
// (fact-store.ts, maths-earnings.ts) and the sitting itself. Teaching lowers nothing: no mark missed, no try for the table, and no record for a fact being taught. No React: the screen
// says what was answered and when the sitting ended or was left.
// The check of a fact owed one (screen 5; mw-r3lxnc9.17) is kept as it is answered: its meeting held or lost, and one still there is also written, paid and marked known. A
// lost one's miss waits for the sitting's end with the known facts'.
// A known fact with no record that he missed has nothing to write a miss to: it is kept with the meetings as one to teach (mw-r3lxnc9.61).
// A page that is hidden or closed unmounts nothing, so the meetings are also written as they stand then; the sitting's later write replaces them (mw-r3lxnc9.39). A copy of the
// sitting's count is kept then too, taken back when the page shows, and paid at the next opening if it never does (mw-r3lxnc9.51).
import { noteMeeting, noteMissed, settled, standing, type FactMeets, type FactRecords, type Meeting, type Meets, type RoundsFamily, type RowMark, type SittingResult } from '../../learn/table-family';
import type { MathsFamily } from '../../learn/maths';
import { noteAnswers, type FactStore } from './fact-store';
import { placeOf } from './learn-cards.ts';
import { answerEarnings, endSitting, factChanged, heldEarning, heldNow, keepHeld, noteAnswered, payEarnings, takeBack, type MathsEarn, type SittingStore } from './maths-earnings';
import type { MathsKeep } from './maths-store';
import { changeMeets, type MeetStore } from './meet-store';
import { markRows } from './table-path-store';

/** Where a sitting of one table is kept, and who it pays. */
export interface LearnStores {
  family: MathsFamily;
  /** The table the cards are of, and the tables he has: a fact's mark is on the row it was drawn as. */
  table: number;
  open: readonly number[];
  keep: MathsKeep;
  facts: FactStore;
  meets: MeetStore;
  earn?: MathsEarn;
  /** Where the sitting's count is kept while the page is hidden. Not kept when absent. */
  sittings?: SittingStore;
}

/** A sitting as it ended, or, with `left`, as it stood when he left it. */
export type KeptSitting = SittingResult & { left?: true };

/**
 * The known facts he missed that no record is kept of: each is to be taught from then on. None of a sitting that ended early, and none he also had right in it, which has its
 * record now though `records` may have been read before.
 */
function missedUnrecorded({ tired, known }: KeptSitting, records: FactRecords): string[] {
  if (tired) return [];
  const had = new Set(known.filter(({ right }) => right).map(({ fact }) => fact));
  return known.filter(({ fact, right }) => !right && !records[fact] && !had.has(fact)).map(({ fact }) => fact);
}

/**
 * The meetings after a sitting at `now`: one for each taught fact that had an asking, and each known fact he missed that has no record, to be taught. A sitting he left counts
 * against nothing: no fact of it is put down, and it is not one of the day's.
 */
export function meetsAfter(meets: Meets, family: Pick<RoundsFamily, 'picture'>, result: KeptSitting, now: number, records: FactRecords): Meets {
  const { facts, tired, left } = result;
  const way: Meeting['way'] = family.picture === 'array' ? 'coins' : 'plain';
  const met = facts.reduce(
    (kept, { fact, asks, misses, in: inToday, down }) =>
      noteMeeting(kept, fact, { at: now, way, asks, misses, in: inToday, ...(down && !left ? { down: true } : {}), ...(tired ? { tired: true } : {}) }),
    meets,
  );
  const after = missedUnrecorded(result, records).reduce((kept, fact) => noteMissed(kept, fact, now), met);
  return left && after !== meets ? { ...after, sittings: meets.sittings } : after;
}

/** Each fact a sitting has written meetings for, as it was before the sitting's first write. */
type Before = Map<string, FactMeets | undefined>;

/** Writes a sitting's meetings. What the same sitting wrote before (`before` remembers it) is taken back first, so one sitting leaves one meeting a fact at most. */
async function keepMeetings({ family, meets, facts: factStore }: LearnStores, result: KeptSitting, now: number, before: Before): Promise<void> {
  const records = result.known.some(({ right }) => !right) ? (await factStore.load()).facts : {};
  const missed = missedUnrecorded(result, records);
  if (result.facts.length === 0 && missed.length === 0 && before.size === 0) return;
  await changeMeets(meets, (kept) => {
    const facts = { ...kept.facts };
    // all of it: a sitting that has ended early keeps no miss that was written when the page was hidden
    for (const [fact, was] of before) {
      if (was) facts[fact] = was;
      else delete facts[fact];
    }
    for (const fact of [...result.facts.map((one) => one.fact), ...missed]) if (!before.has(fact)) before.set(fact, facts[fact]);
    return meetsAfter({ ...kept, facts }, family, result, now, records);
  });
}

/** A known fact asked cold and right: written at once, a recalled right, and paid as any answer is. */
export async function keepRight({ family, facts, earn }: LearnStores, fact: string, now: number): Promise<void> {
  const [change] = await noteAnswers(facts, [{ fact, right: true, how: 'recalled' }], now, family);
  if (change) payEarnings(earn, answerEarnings({ right: true, how: 'recalled', family, fact: factChanged(change) }));
}

/**
 * An owed fact's check: its meeting is held or lost at once. One still there is written and paid as a known fact's right is, pays its one coin, and its row is raised to known.
 */
export async function keepCheck(stores: LearnStores, fact: string, right: boolean, now: number): Promise<void> {
  const { family, table, open, keep, meets, earn } = stores;
  await changeMeets(meets, (kept) => settled(kept, fact, right));
  if (!right) return;
  await keepRight(stores, fact, now);
  payEarnings(earn, [heldEarning(fact, family)]);
  const place = placeOf(family, table, open, fact);
  await markRows(keep, place.table, { [String(place.row)]: 'known' }, family);
}

/**
 * What a sitting leaves when it ends or he leaves it: its meetings, the mark of each fact in for today raised to nearly, and, unless he was worn out, a recalled miss for each known
 * fact he missed, and each that slipped in its check, whose record holds a right for it. A known one with no record is kept with the meetings instead, to be taught.
 */
export async function keepSitting(stores: LearnStores, result: KeptSitting, now: number, slipped: readonly string[] = [], before: Before = new Map()): Promise<void> {
  const { family, table, open, keep, facts } = stores;
  await keepMeetings(stores, result, now, before);

  const marks = new Map<number, Record<string, RowMark>>();
  for (const { fact, in: inToday } of result.facts) {
    if (!inToday) continue;
    const place = placeOf(family, table, open, fact);
    marks.set(place.table, { ...marks.get(place.table), [String(place.row)]: 'nearly' });
  }
  for (const [at, rows] of marks) await markRows(keep, at, rows, family);

  const missed = result.tired ? [] : [...result.known.filter(({ right }) => !right), ...slipped.map((fact) => ({ fact }))];
  if (missed.length === 0) return;
  const records = (await facts.load()).facts;
  const had = missed.filter(({ fact }) => standing(records[fact]) !== 'new');
  if (had.length > 0) await noteAnswers(facts, had.map(({ fact }) => ({ fact, right: false, how: 'recalled' as const })), now, family);
}

/**
 * The keeper of a screen's sittings, one after another: each answer the phone checked (`checked` for a fact owed a check), then the sitting's end (or his leaving it). `hidden` writes the meetings of a
 * sitting still running and keeps its count, for a page that may never come back; `shown` takes the count back. Its writes wait their turn, and the sitting is
 * paid after them, so that nothing of a sitting is paid after its own earning. A write that fails loses that write, never the screen.
 */
export function sittingKeeper(stores: LearnStores): {
  answered: (answer: { fact: string; cold: boolean; right: boolean }, now: number) => void;
  checked: (answer: { fact: string; right: boolean }, now: number) => void;
  hidden: (result: KeptSitting, now: number) => void;
  shown: () => void;
  over: (result: KeptSitting, now: number) => Promise<void>;
} {
  let held = heldNow();
  let slipped: string[] = [];
  let before: Before = new Map();
  let turn: Promise<void> = Promise.resolve();
  const inTurn = (run: () => Promise<void> | void): Promise<void> => (turn = turn.then(run).catch(() => undefined));
  return {
    answered: ({ fact, cold, right }, now) => {
      noteAnswered(held, right, now);
      if (cold && right) void inTurn(() => keepRight(stores, fact, now));
    },
    checked: ({ fact, right }, now) => {
      noteAnswered(held, right, now);
      if (!right) slipped.push(fact);
      void inTurn(() => keepCheck(stores, fact, right, now));
    },
    hidden: (result, now) => {
      // at once, not in turn: the page may be gone before a turn comes
      keepHeld(held, stores.sittings, now);
      const was = before;
      void inTurn(() => keepMeetings(stores, result, now, was));
    },
    shown: () => takeBack(held),
    over: (result, now) => {
      const was = before;
      before = new Map();
      const sitting = held;
      held = heldNow();
      const lost = slipped;
      slipped = [];
      void inTurn(() => keepSitting(stores, result, now, lost, was));
      return inTurn(() => endSitting(sitting, stores.earn, now));
    },
  };
}
