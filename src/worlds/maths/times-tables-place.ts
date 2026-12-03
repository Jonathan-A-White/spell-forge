// src/worlds/maths/times-tables-place.ts — The place a times tables screen is asked to open at, held until the screen takes it. A view is a plain id
// (src/shell/worlds.ts), so "open the ×4 table" cannot ride on the id: whoever opens the screen (a tutor's "go", a button in Math) holds the place
// here first, and the screen takes it once when it draws. It is a small held place after Lampas's paradigm queue: one slot, taken once, never kept
// over a reload, so a screen reopened by hand starts at the list. Pure state, no storage and no network.

import { ALL_TABLES } from '../../learn/maths';

/** What the screen shows: the list of tables, or Learn, Drill or Fill on one table. */
export type TimesTablesMode = 'list' | 'learn' | 'drill' | 'fill';

/** The modes that are about one table. */
export const TABLE_MODES: readonly TimesTablesMode[] = ['learn', 'drill', 'fill'];

/** Where the screen opens. `table` names the table of Learn, Drill or Fill; a place with no table (or a table that is not ×0 to ×12) opens the list. */
export interface TimesTablesPlace {
  mode: TimesTablesMode;
  table?: number;
  /** The label of the one row to ring in Drill ('4 × 2'): where a tutor's or a wrong answer's "Practice the x4 table" starts; only Drill takes it. */
  ring?: string;
}

/** The list: where the screen opens when nothing is held. */
export const LIST_PLACE: TimesTablesPlace = { mode: 'list' };

let held: TimesTablesPlace | undefined;

/** Is this the label of a row of the table ('4 × 2' of the 4 times table)? */
const isRowOf = (ring: string | undefined, table: number): boolean => ring !== undefined && ALL_TABLES.some((a) => ring === `${table} × ${a}`);

/** A place made safe to open at: Learn, Drill or Fill only with a whole table from ×0 to ×12, else the list; a ring only in Drill and only on a row of the table. */
export function tidyPlace(place: TimesTablesPlace): TimesTablesPlace {
  if (TABLE_MODES.includes(place.mode) && place.table !== undefined && ALL_TABLES.includes(place.table)) {
    return place.mode === 'drill' && isRowOf(place.ring, place.table) ? { mode: place.mode, table: place.table, ring: place.ring } : { mode: place.mode, table: place.table };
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
