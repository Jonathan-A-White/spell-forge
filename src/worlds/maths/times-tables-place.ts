// src/worlds/maths/times-tables-place.ts — The place a times tables screen is asked to open at, held until the screen takes it. A view is a plain id
// (src/shell/worlds.ts), so "open the ×4 table" cannot ride on the id: whoever opens the screen (a tutor's "go", a button in Math) holds the place
// here first, and the screen takes it once when it draws. It is a small held place after Lampas's paradigm queue: one slot, taken once, never kept
// over a reload, so a screen reopened by hand starts at the list. Pure state, no storage and no network.

import { ALL_TABLES } from '../../learn/maths';

/** What the screen shows: the list of tables, the square of all his facts, or Learn, Drill, Fill or Time me on one table. */
export type TimesTablesMode = 'list' | 'facts' | 'learn' | 'drill' | 'fill' | 'time';

/** The modes that are about one table. */
export const TABLE_MODES: readonly TimesTablesMode[] = ['learn', 'drill', 'fill', 'time'];

/** Where the screen opens. `table` names the table of Learn, Drill, Fill or Time me; a place with no table (or a table that is not ×0 to ×12) opens the list. */
export interface TimesTablesPlace {
  mode: TimesTablesMode;
  table?: number;
  /** The label of the one row to ring in Drill ('4 × 2'): where a tutor's or a wrong answer's "Practice the x4 table" starts; only Drill takes it. */
  ring?: string;
  /** The rows of Learn to light, each the number a table is multiplied by (2 lights 4 × 2 in the 4 times table), where "Find it in the x4 table" or a look at missed rows lands; only Learn takes them. */
  lit?: number[];
}

/** The list: where the screen opens when nothing is held. */
export const LIST_PLACE: TimesTablesPlace = { mode: 'list' };

/** The square of all his facts ("All my facts"): it is about no one table. */
export const FACTS_PLACE: TimesTablesPlace = { mode: 'facts' };

let held: TimesTablesPlace | undefined;

/** Is this the label of a row of the table ('4 × 2' of the 4 times table)? */
const isRowOf = (ring: string | undefined, table: number): boolean => ring !== undefined && ALL_TABLES.some((a) => ring === `${table} × ${a}`);

/** The lit rows that are rows of a table (0 to 12, whole), each once, in order; none when there is no such row. */
const litRows = (lit: readonly number[] | undefined): number[] => ALL_TABLES.filter((a) => lit?.includes(a));

/**
 * A place made safe to open at: the square of his facts, with no table; Learn, Drill, Fill or Time me only with a whole table from ×0 to ×12, else the list; a ring only in Drill and only on a row of the table;
 * lit rows only in Learn and only rows of the table (a row that is not one is dropped, and with none left the place carries no `lit`).
 */
export function tidyPlace(place: TimesTablesPlace): TimesTablesPlace {
  if (place.mode === 'facts') return FACTS_PLACE;
  if (TABLE_MODES.includes(place.mode) && place.table !== undefined && ALL_TABLES.includes(place.table)) {
    if (place.mode === 'drill' && isRowOf(place.ring, place.table)) return { mode: place.mode, table: place.table, ring: place.ring };
    const lit = place.mode === 'learn' ? litRows(place.lit) : [];
    return lit.length > 0 ? { mode: place.mode, table: place.table, lit } : { mode: place.mode, table: place.table };
  }
  return LIST_PLACE;
}

/** Holds a place for the screen to take when it opens (a later one replaces an earlier one). */
export function holdPlace(place: TimesTablesPlace): void {
  held = tidyPlace(place);
}

/** The held place, left held (a screen drawn twice reads it twice); the list when nothing is held. */
export function peekPlace(): TimesTablesPlace {
  return held ?? LIST_PLACE;
}

/** The held place, once: the next call finds none. The list when nothing is held. */
export function takePlace(): TimesTablesPlace {
  const place = peekPlace();
  held = undefined;
  return place;
}

/** Lets go of a held place unread (for a test, or a screen that will not be shown). */
export function clearPlace(): void {
  held = undefined;
}
