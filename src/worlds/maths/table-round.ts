// src/worlds/maths/table-round.ts — the round of a times table's Fill (Kestrel, mw-g2cslw4.25), pure, no React. A round asks some rows; each is settled once, right or missed, and
// a settled row takes no second try in the round. The round is done when every row it asks is settled. The next round asks only the missed rows (missedPlaces), and so on
// until none is missed. Drill's own round is learn-kit/table's (startRun, gradeCell, scoreOf, drillMissed), which does the same; the words of the round's end are shared (countLine, drillMissedLabel).
// The one write a run of Drill or Fill makes is here too (recordFamilyMiss), for any table family: the round itself is pure.

import { TIMES, type MathsFamily } from '../../learn/maths';
import { recordTableTry } from '../../learn/table-family';
import { familyPartOf, withFamilyPart } from './family-store';
import type { MathsKeep } from './maths-store';
import { familyRule } from './times-tables-list';

export interface Round {
  /** The rows this round asks (their names, cellName), in the table's order. */
  readonly asking: readonly string[];
  readonly right: ReadonlySet<string>;
  readonly missed: ReadonlySet<string>;
}

export interface RoundScore {
  right: number;
  /** How many rows the round asks. */
  of: number;
  /** The rows missed, in the table's order. */
  missed: string[];
  /** Every row asked is right or missed (and there was one to ask). */
  done: boolean;
}

export function startRound(asking: readonly string[]): Round {
  return { asking: [...asking], right: new Set(), missed: new Set() };
}

/** Whether the row is right or missed already: it takes no more tries. */
export const settled = (round: Round, place: string): boolean => round.right.has(place) || round.missed.has(place);

/** The row is right. A row the round does not ask, or one settled already, changes nothing (the same round comes back). */
export function rightRow(round: Round, place: string): Round {
  if (!round.asking.includes(place) || settled(round, place)) return round;
  return { ...round, right: new Set(round.right).add(place) };
}

/** The row is missed for the round. A row the round does not ask, or one settled already, changes nothing (the same round comes back). */
export function missRow(round: Round, place: string): Round {
  if (!round.asking.includes(place) || settled(round, place)) return round;
  return { ...round, missed: new Set(round.missed).add(place) };
}

/** The rows missed, in the table's order: the rows of the next round. */
export const missedPlaces = (round: Round): string[] => round.asking.filter((place) => round.missed.has(place));

export function roundScore(round: Round): RoundScore {
  const missed = missedPlaces(round);
  const right = round.asking.filter((place) => round.right.has(place)).length;
  return { right, of: round.asking.length, missed, done: round.asking.length > 0 && right + missed.length >= round.asking.length };
}

/** The count at a round's end: '9 right, 3 missed'. */
export const countLine = (right: number, missed: number): string => `${right} right, ${missed} missed`;

/** The button that asks the missed rows alone: 'Drill the ones I missed (3)'. */
export const drillMissedLabel = (missed: number): string => `Drill the ones I missed (${missed})`;

/**
 * A run's first miss: one uncounted try on the end of the table's own tries, cut to the node's `of`, in the family's part of the keep (the times tables' top-level fields for
 * times) and no other. It can take a solid table back to learning but never the other way.
 */
export async function recordFamilyMiss(keep: MathsKeep, table: number, family: MathsFamily = TIMES): Promise<void> {
  const kept = await keep.load();
  const part = familyPartOf(kept, family);
  const tableTries = recordTableTry(family, part.tableTries ?? {}, table, false, familyRule(family).of);
  await keep.save(withFamilyPart(kept, family, { ...part, tableTries }));
}
