// src/worlds/maths/solid-round.ts — "Make ×4 solid" (Kestrel, mw-g2cslw4.43): the aim of a Math round and the words it shows. A view is a plain id (src/shell/worlds.ts), so "Math, aimed at
// the ×4 table" cannot ride on the id: the Times tables list holds the aim here first, and the Math screen takes it when it draws. It is a small held aim after
// times-tables-place.ts: one slot, never kept over a reload, so a Math opened by hand asks what it always asked. The numbers in the words are the flow's (the rule's `right` of `of`),
// never written here. Pure state and pure words: no storage, no network.

import { ALL_TABLES, TIMES } from "../../learn/maths";
import type { TableFamily } from "../../learn/table-family";
import { openView, type ViewId } from "../../shell/worlds";

/** The table a Math round is aimed at, and the id of its table family (absent is times). */
export interface SolidAim {
  table: number;
  family?: string;
}

/** The table whose red rows a Math round is aimed at ("Math on my red rows", mw-g2cslw4.106), and the id of its table family (absent is times). */
export interface RedAim {
  red: number;
  family?: string;
}

/** What the aimed round is, as `MathsFlow.round()` reads it from the rule. */
export interface SolidRoundNumbers {
  table: number;
  right: number;
  of: number;
}

let held: SolidAim | RedAim | undefined;

/**
 * An aim made safe to open at: a whole table from ×0 to ×12, else none. An aim of another family (its id) is a whole number, and the Math screen reads it against that family's
 * tables (the flow asks nothing of a table that is not open); a times aim names no family, as it always did.
 */
export function tidyAim(aim: SolidAim | RedAim): SolidAim | RedAim | null {
  const other = aim.family !== undefined && aim.family !== TIMES.id ? { family: aim.family } : undefined;
  const fits = (table: number): boolean => (other ? Number.isInteger(table) && table >= 0 : ALL_TABLES.includes(table));
  if ('red' in aim) return fits(aim.red) ? { red: aim.red, ...other } : null;
  return fits(aim.table) ? { table: aim.table, ...other } : null;
}

/** Holds an aim for the Math screen to take when it opens (a later one replaces an earlier one; one that is not a table holds none). */
export function holdAim(aim: SolidAim | RedAim): void {
  held = tidyAim(aim) ?? undefined;
}

/** The held aim, left held (a screen drawn twice reads it twice); undefined when nothing is held. */
export function peekAim(): SolidAim | RedAim | undefined {
  return held;
}

/** Lets go of the held aim, read or not. */
export function clearAim(): void {
  held = undefined;
}

/** Holds the aim (at a table of the family whose id is given; times when none) and opens Math through the shell's `open` of a view; false (and nothing held) when there is no Math screen to open. */
export function openSolidRound(
  table: number,
  open: (view: ViewId) => void,
  family?: string,
): boolean {
  holdAim({ table, family });
  if (held !== undefined && openView("maths-home", open)) return true;
  clearAim();
  return false;
}

/** Holds the aim at a table's red rows and opens Math through the shell's `open` of a view; false (and nothing held) when there is no Math screen to open. */
export function openRedRound(table: number, open: (view: ViewId) => void, family?: string): boolean {
  holdAim({ red: table, family });
  if (held !== undefined && openView("maths-home", open)) return true;
  clearAim();
  return false;
}

/** A table in the family's short words ('×4'), which is what every line of an aimed round names. Times when no family is given. */
const named = (table: number, family: TableFamily): string => family.words.short(table);

/** The quiet button on the list, and the heading of the round: 'Make ×4 solid'. */
export const makeSolidLabel = (table: number, family: TableFamily = TIMES): string => `Make ${named(table, family)} solid`;

/** The promise, true of every aimed round: '5 questions. 4 right makes ×4 solid.' */
export const promiseLine = ({ table, right, of }: SolidRoundNumbers, family: TableFamily = TIMES): string =>
  `${of} questions. ${right} right makes ${named(table, family)} solid.`;

/** What a screen reader hears of the marks under the heading: '1 of 4 steps to ×4 solid'. */
export const stepsLabel = (
  { table, right }: SolidRoundNumbers,
  filled: number,
  family: TableFamily = TIMES,
): string => `${filled} of ${right} steps to ${named(table, family)} solid`;

/** The line after a right answer that counted and is not the last. */
export const stepLine = "Right. One step closer.";

/** The line after the right answer that makes the table solid. */
export const lastStepLine = "Right. That is the last step.";

/** The end, at solid: '×4 is solid! You earned that.' */
export const solidLine = (table: number, family: TableFamily = TIMES): string =>
  `${named(table, family)} is solid! You earned that.`;

/** The table that opened with it: '×6 is open now.' */
export const openedLine = (table: number, family: TableFamily = TIMES): string => `${named(table, family)} is open now.`;

/** The button to the table that opened. */
export const openedLabel = (table: number, family: TableFamily = TIMES): string =>
  `Go to the ${named(table, family)} table`;

/** The end of a round that is short: '3 right. 2 more will do it.' */
export const shortLine = (right: number, toGo: number): string =>
  `${right} right. ${toGo} more will do it.`;

/** A round of a table that is not open: nothing is asked. */
export const notOpenLine = (table: number, family: TableFamily = TIMES): string =>
  `${named(table, family)} is not open yet.`;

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
  family: TableFamily = TIMES,
): string {
  if (last === null) return notOpenLine(table, family);
  if (last.tableSolid)
    return last.opened === undefined
      ? solidLine(table, family)
      : `${solidLine(table, family)} ${openedLine(last.opened, family)}`;
  return shortLine(got, last.toGo ?? round?.toGo ?? 0);
}

// ─── Math on my red rows (mw-g2cslw4.106) ──────────────────────────────────────────────────────────────────────────────────────────

/** The heading of the round on a table's red rows. */
export const REDS_TITLE = "Math on my red rows";

/** The button on a table's card, and on the round's end for what is left: 'Math on my red rows (2)', `rows` the facts it will ask. */
export const redRowsLabel = (rows: number): string => `${REDS_TITLE} (${rows})`;

/** What the round is, said once as it shows its first question: '4 questions. Each of the 2 rows twice.' (a single row has one solid fact between its two). */
export const redPromiseLine = (rows: number, size: number): string =>
  `${size} questions. ${rows === 1 ? "The row twice, with a solid fact between" : `Each of the ${rows} rows twice`}.`;

/** The line the round ends on: '2 green, 1 to look at'; with nothing left, 'All green. Nothing left to look at.' */
export const redEndLine = (green: number, left: number): string =>
  left === 0 ? "All green. Nothing left to look at." : `${green} green, ${left} to look at`;
