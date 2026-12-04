// src/worlds/maths/solid-round.ts — "Make ×4 solid" (Kestrel, mw-g2cslw4.43): the aim of a Math round and the words it shows. A view is a plain id (src/shell/worlds.ts), so "Math, aimed at
// the ×4 table" cannot ride on the id: the Times tables list holds the aim here first, and the Math screen takes it when it draws. It is a small held aim after
// times-tables-place.ts: one slot, never kept over a reload, so a Math opened by hand asks what it always asked. The numbers in the words are the flow's (the rule's `right` of `of`),
// never written here. Pure state and pure words: no storage, no network.

import { ALL_TABLES } from "../../learn/maths";
import { openView, type ViewId } from "../../shell/worlds";

/** The table a Math round is aimed at. */
export interface SolidAim {
  table: number;
}

/** What the aimed round is, as `MathsFlow.round()` reads it from the rule. */
export interface SolidRoundNumbers {
  table: number;
  right: number;
  of: number;
}

let held: SolidAim | undefined;

/** An aim made safe to open at: a whole table from ×0 to ×12, else none. */
export function tidyAim(aim: SolidAim): SolidAim | null {
  return ALL_TABLES.includes(aim.table) ? { table: aim.table } : null;
}

/** Holds an aim for the Math screen to take when it opens (a later one replaces an earlier one; one that is not a table holds none). */
export function holdAim(aim: SolidAim): void {
  held = tidyAim(aim) ?? undefined;
}

/** The held aim, left held (a screen drawn twice reads it twice); undefined when nothing is held. */
export function peekAim(): SolidAim | undefined {
  return held;
}

/** Lets go of the held aim, read or not. */
export function clearAim(): void {
  held = undefined;
}

/** Holds the aim and opens Math through the shell's `open` of a view; false (and nothing held) when there is no Math screen to open. */
export function openSolidRound(
  table: number,
  open: (view: ViewId) => void,
): boolean {
  holdAim({ table });
  if (held !== undefined && openView("maths-home", open)) return true;
  clearAim();
  return false;
}

/** The quiet button on the list, and the heading of the round: 'Make ×4 solid'. */
export const makeSolidLabel = (table: number): string => `Make ×${table} solid`;

/** The promise, true of every aimed round: '5 questions. 4 right makes ×4 solid.' */
export const promiseLine = ({ table, right, of }: SolidRoundNumbers): string =>
  `${of} questions. ${right} right makes ×${table} solid.`;

/** What a screen reader hears of the marks under the heading: '1 of 4 steps to ×4 solid'. */
export const stepsLabel = (
  { table, right }: SolidRoundNumbers,
  filled: number,
): string => `${filled} of ${right} steps to ×${table} solid`;

/** The line after a right answer that counted and is not the last. */
export const stepLine = "Right. One step closer.";

/** The line after the right answer that makes the table solid. */
export const lastStepLine = "Right. That is the last step.";

/** The end, at solid: '×4 is solid! You earned that.' */
export const solidLine = (table: number): string =>
  `×${table} is solid! You earned that.`;

/** The table that opened with it: '×6 is open now.' */
export const openedLine = (table: number): string => `×${table} is open now.`;

/** The button to the table that opened. */
export const openedLabel = (table: number): string =>
  `Go to the ×${table} table`;

/** The end of a round that is short: '3 right. 2 more will do it.' */
export const shortLine = (right: number, toGo: number): string =>
  `${right} right. ${toGo} more will do it.`;

/** A round of a table that is not open: nothing is asked. */
export const notOpenLine = (table: number): string =>
  `×${table} is not open yet.`;

/** What the last answer of a round says of the table's own state (a `MathsAnswer`'s `tableSolid`, `toGo` and `opened`). */
export interface RoundLast {
  tableSolid?: boolean;
  toGo?: number;
  opened?: number;
}

/**
 * The line a round ends on, said and shown: the table solid and the one that opened; else how many right and how many more will do it; and for a round that never asked
 * (no answer was given) that the table is not open. `toGo` is the answer's, else the round's.
 */
export function endLineOf(
  table: number,
  last: RoundLast | null,
  got: number,
  round: { toGo: number } | null,
): string {
  if (last === null) return notOpenLine(table);
  if (last.tableSolid)
    return last.opened === undefined
      ? solidLine(table)
      : `${solidLine(table)} ${openedLine(last.opened)}`;
  return shortLine(got, last.toGo ?? round?.toGo ?? 0);
}
