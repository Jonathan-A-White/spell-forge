// src/worlds/maths/times-tables-place.ts — The place a times tables screen is asked to open at, held until the screen takes it. A view is a plain id
// (src/shell/worlds.ts), so "open the ×4 table" cannot ride on the id: whoever opens the screen (a tutor's "go", a button in Math) holds the place
// here first, and the screen takes it once when it draws. It is a small held place after Lampas's paradigm queue: one slot, taken once, never kept
// over a reload, so a screen reopened by hand starts at the list. Pure state, no storage and no network.

import { ALL_TABLES } from '../../learn/maths';

/** What the screen shows: the list of tables, Learn on one table, or Drill on one (where every tutor link lands: products blank). */
export type TimesTablesMode = 'list' | 'learn' | 'drill';

/** Where the screen opens. `table` names the table of Learn or Drill; a place with no table (or a table that is not ×0 to ×12) opens the list. */
export interface TimesTablesPlace {
  mode: TimesTablesMode;
  table?: number;
}

/** The list: where the screen opens when nothing is held. */
export const LIST_PLACE: TimesTablesPlace = { mode: 'list' };

let held: TimesTablesPlace | undefined;

/** A place made safe to open at: Learn or Drill only with a whole table from ×0 to ×12, else the list. */
export function tidyPlace(place: TimesTablesPlace): TimesTablesPlace {
  if (place.mode !== 'list' && place.table !== undefined && ALL_TABLES.includes(place.table)) return { mode: place.mode, table: place.table };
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
