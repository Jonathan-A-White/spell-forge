// src/learn/table-family/meet-sitting.ts — One sitting of new facts (docs/make-it-stick.md, decisions 1, 2 and 7): which card comes next, a miss mended,
// a fact put down, the end and the early end. Pure: no screen, no storage and no clock; every number is MEET_RULES'. No sitting is changed in place.
//
// A card, for the gaps, is a look or an asking. A mend is the tail of the card it follows and counts as none, so that "Not yet" on a new fact moves no
// asking. Written to be lifted into learn-kit.

import { MEET_RULES, inForToday, type Ask, type MeetRules } from './meet.ts';

/** A fact he knows, to be asked cold between the askings of new ones. */
export interface KnownAsk {
  fact: string;
  /** His record holds it as known: a miss of it says something of him, not of the fact. */
  sure: boolean;
}

/** The card to show. */
export type SittingCard =
  /** A new fact's first card: look, say and flip. */
  | { kind: 'look'; fact: string }
  /** An asking of a taught fact, or of a known one, cold. */
  | { kind: 'ask'; fact: string; cold: boolean }
  /** After a miss or a "Not yet": the fact is shown and tapped in. */
  | { kind: 'mend'; fact: string; otherWay: boolean }
  | { kind: 'end' };

/** One fact being taught, as the sitting stands. */
export interface TaughtFact {
  fact: string;
  /** Its look card has been shown. */
  brought: boolean;
  asks: readonly Ask[];
  misses: number;
  /** The card its answer was last on the screen. */
  seen: number;
  /** Which of `gaps` its next asking waits. */
  gap: number;
  in: boolean;
  down: boolean;
}

export interface Sitting {
  rules: MeetRules;
  card: SittingCard;
  /** The number of the latest look or asking. */
  turn: number;
  taught: readonly TaughtFact[];
  /** The known facts still to be asked, the next one first: one asked goes to the back, one missed is gone. */
  known: readonly KnownAsk[];
  /** The known facts asked, in order. */
  knownAsked: readonly { fact: string; right: boolean }[];
  /** Sure known facts missed one after the other. */
  sureMisses: number;
  /** The last asking was a miss. */
  missed: boolean;
  /** A known fact was asked after every taught one was settled. */
  closing: boolean;
  /** He is worn out: the sitting ends after the mend. */
  tired: boolean;
}

export interface SittingStart {
  /** The facts to teach, in order. */
  teach: readonly string[];
  /** The facts he knows, in the order to ask them. */
  known: readonly KnownAsk[];
  /** Sure known facts already missed running, before the first card (in Learn's check). */
  sureMisses?: number;
  rules?: MeetRules;
}

export interface SittingResult {
  tired: boolean;
  /** Each taught fact that had at least one asking. */
  facts: { fact: string; asks: number; misses: number; in: boolean; down: boolean }[];
  /** Each asking of a known fact, in order. */
  known: { fact: string; right: boolean }[];
}

const asked = (sitting: Sitting): number => sitting.knownAsked.length + sitting.taught.reduce((sum, t) => sum + t.asks.length, 0);

/** The card after `card` is done: a look or an asking has its own turn. */
function withCard(sitting: Sitting, card: SittingCard, changes: Partial<Sitting> = {}): Sitting {
  const turn = card.kind === 'look' || card.kind === 'ask' ? sitting.turn + 1 : sitting.turn;
  return { ...sitting, ...changes, card, turn };
}

const look = (sitting: Sitting, fact: string): Sitting => {
  const turn = sitting.turn + 1;
  const taught = sitting.taught.map((t) => (t.fact === fact ? { ...t, brought: true, seen: turn } : t));
  return withCard(sitting, { kind: 'look', fact }, { taught });
};

const ask = (sitting: Sitting, fact: string, cold: boolean): Sitting => withCard(sitting, { kind: 'ask', fact, cold });

/** The card that follows, by the order of decision 2 and the ends of decision 7. */
function next(sitting: Sitting): Sitting {
  const { rules, taught, known } = sitting;
  const end = (): Sitting => withCard(sitting, { kind: 'end' });
  if (sitting.tired || asked(sitting) >= rules.asksMost) return end();

  const cold = known[0];
  const full = taught.filter((t) => t.down).length >= rules.putDownBack;
  const waiting = full ? undefined : taught.find((t) => !t.brought);
  const pending = taught.filter((t) => t.brought && !t.in && !t.down);

  // every taught fact is settled: the known facts still owed, and one more so that he ends on a right answer
  if (!waiting && !pending.length) {
    const brought = taught.filter((t) => t.brought).length;
    const had = new Set(sitting.knownAsked.map((k) => k.fact));
    const short = had.size < rules.knownToNew * brought ? known.find((k) => !had.has(k.fact)) : undefined;
    // one sure fact missed says nothing yet: another says whether he is worn out. First, since an unsure one would break the run
    const second = sitting.sureMisses ? known.find((k) => k.sure) : undefined;
    const last = second ?? short ?? (sitting.missed && !sitting.closing ? cold : undefined);
    return last ? withCard(sitting, { kind: 'ask', fact: last.fact, cold: true }, { closing: true }) : end();
  }

  // the last asking a sitting may make is one he knows
  if (cold && asked(sitting) === rules.asksMost - 1) return ask(sitting, cold.fact, true);

  const dueAt = (t: TaughtFact): number => t.seen + rules.gaps[t.gap] + 1;
  // the longest overdue first (the earliest due); of two due together, the one on the smaller gap
  const soonest = [...pending].sort((a, b) => dueAt(a) - dueAt(b) || a.gap - b.gap);
  if (soonest[0] && dueAt(soonest[0]) <= sitting.turn + 1) return ask(sitting, soonest[0].fact, false);
  if (waiting && !pending.some((t) => !t.asks.length)) return look(sitting, waiting.fact);
  // a known fact each once, then a fact in for today, then a known one again. One asked goes to the back, so while the first has not been asked
  // there is one still owed
  if (cold && !sitting.knownAsked.some((k) => k.fact === cold.fact)) return ask(sitting, cold.fact, true);
  // never the same known one twice running, unless no other card can stand here: an asking `apart` cards after its answer counts before its time
  const justAsked = sitting.card.kind === 'ask' && sitting.card.fact === cold?.fact;
  const another = waiting || (soonest[0] && sitting.turn - soonest[0].seen >= rules.apart);
  const again = justAsked && another ? undefined : cold;
  const filler = taught.filter((t) => t.in).sort((a, b) => a.seen - b.seen)[0];
  // the fact in for today that was just on the screen gives way to a known one
  if (filler && !(again && filler.seen === sitting.turn)) return ask(sitting, filler.fact, false);
  if (again) return ask(sitting, again.fact, true);
  // nothing can stand between: the next new fact, else an asking before its time
  return waiting ? look(sitting, waiting.fact) : ask(sitting, soonest[0].fact, false);
}

export function startSitting({ teach, known, sureMisses = 0, rules = MEET_RULES }: SittingStart): Sitting {
  const facts = [...new Set(teach)];
  return next({
    rules,
    card: { kind: 'end' },
    turn: 0,
    taught: facts.map((fact) => ({ fact, brought: false, asks: [], misses: 0, seen: 0, gap: 0, in: false, down: false })),
    known: known.filter((k) => !facts.includes(k.fact)),
    knownAsked: [],
    sureMisses,
    missed: false,
    closing: false,
    tired: false,
  });
}

export const nextCard = (sitting: Sitting): SittingCard => sitting.card;

/** An asking of a known fact answered. */
function coldAnswered(sitting: Sitting, fact: string, right: boolean): Sitting {
  const had = sitting.known.find((k) => k.fact === fact)!;
  const others = sitting.known.filter((k) => k !== had);
  const sureMisses = had.sure && !right ? sitting.sureMisses + 1 : 0;
  const after: Sitting = {
    ...sitting,
    known: right ? [...others, had] : others,
    knownAsked: [...sitting.knownAsked, { fact, right }],
    sureMisses,
    missed: !right,
    tired: sureMisses >= sitting.rules.tiredAt,
  };
  return right ? next(after) : withCard(after, { kind: 'mend', fact, otherWay: false });
}

/** An asking of a taught fact answered. */
function taughtAnswered(sitting: Sitting, fact: string, right: boolean): Sitting {
  const { rules, turn } = sitting;
  const was = sitting.taught.find((t) => t.fact === fact)!;
  const asks = [...was.asks, { right, since: turn - was.seen - 1 }];
  const misses = was.misses + (right ? 0 : 1);
  // no known fact is left and none is in for today: `apart` may never be met, so more right answers running stand in for it
  const alone = !sitting.known.length && !sitting.taught.some((t) => t.in);
  const enough = inForToday(asks, rules) || (alone && inForToday(asks, { ...rules, inARow: rules.inARowAlone, apart: 0 }));
  const now: TaughtFact = {
    ...was,
    asks,
    misses,
    seen: turn,
    gap: right ? Math.min(was.gap + 1, rules.gaps.length - 1) : 0,
    // once in for today, a right answer given sooner does not take it back; a miss does
    in: right && (was.in || enough),
    down: was.down || misses >= rules.downAt,
  };
  const after: Sitting = { ...sitting, taught: sitting.taught.map((t) => (t === was ? now : t)), missed: !right };
  return right ? next(after) : withCard(after, { kind: 'mend', fact, otherWay: misses >= rules.switchAt });
}

/** The sitting after an asking is answered, or after a mend is tapped in (`right` says nothing then). Any other card: the very sitting given. */
export function answered(sitting: Sitting, right: boolean): Sitting {
  const { card } = sitting;
  if (card.kind === 'mend') return next(sitting);
  if (card.kind !== 'ask') return sitting;
  return card.cold ? coldAnswered(sitting, card.fact, right) : taughtAnswered(sitting, card.fact, right);
}

/** The sitting after a look card: "I got it" goes on, "Not yet" is mended first. The mark says nothing else. Any other card: the very sitting given. */
export function marked(sitting: Sitting, got: boolean): Sitting {
  const { card } = sitting;
  if (card.kind !== 'look') return sitting;
  return got ? next(sitting) : withCard(sitting, { kind: 'mend', fact: card.fact, otherWay: false });
}

export function sittingResult({ tired, taught, knownAsked }: Sitting): SittingResult {
  return {
    tired,
    facts: taught.filter((t) => t.asks.length).map((t) => ({ fact: t.fact, asks: t.asks.length, misses: t.misses, in: t.in, down: t.down })),
    known: [...knownAsked],
  };
}
