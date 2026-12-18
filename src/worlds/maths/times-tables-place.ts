// src/worlds/maths/times-tables-place.ts — The place a times tables screen is asked to open at, held until the screen takes it. A view is a plain id
// (src/shell/worlds.ts), so "open the ×4 table" cannot ride on the id: whoever opens the screen (a tutor's "go", a button in Math) holds the place
// here first, and the screen takes it once when it draws. It is a small held place after Lampas's paradigm queue: one slot, taken once, never kept
// over a reload, so a screen reopened by hand starts at the list. Pure state, no storage and no network. A place names its table family (absent is times), and
// the screen of a family takes only a place of its own: it is read, and made safe, against that family's tables and rows.

import { TIMES } from '../../learn/maths';
import type { TableFamily } from '../../learn/table-family';
import { rowLabel } from './times-tables-list';

/** What the screen shows: the list of tables, the square of all his facts, or Learn, Drill, Fill or Time me on one table. */
export type TimesTablesMode = 'list' | 'facts' | 'learn' | 'drill' | 'fill' | 'time';

/** The modes that are about one table. */
export const TABLE_MODES: readonly TimesTablesMode[] = ['learn', 'drill', 'fill', 'time'];

/** Where the screen opens. `table` names the table of Learn, Drill, Fill or Time me; a place with no table (or a table that is not ×0 to ×12) opens the list. */
export interface TimesTablesPlace {
  mode: TimesTablesMode;
  /** The id of the table family whose screen it is; absent is times. */
  family?: string;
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

/** Is this the label of a row of the table, as the family writes it ('4 × 2' of the 4 times table)? */
const isRowOf = (family: TableFamily, ring: string | undefined, table: number): boolean => ring !== undefined && family.rows.some((row) => ring === rowLabel(family, table, row));

/** The lit rows that are rows of the family's tables, each once, in order; none when there is no such row. */
const litRows = (family: TableFamily, lit: readonly number[] | undefined): number[] => family.rows.filter((row) => lit?.includes(row));

/** The id a place names: times when it names none. */
const familyIdOf = (place: TimesTablesPlace): string => place.family ?? TIMES.id;

/**
 * A place made safe to open at on a family's screen (times when none is given): a place of another family is the list; the square of his facts, with no table; Learn,
 * Drill, Fill or Time me only with one of the family's tables, else the list; a ring only in Drill and only on a row of the table; lit rows only in Learn and only rows of
 * the table (a row that is not one is dropped, and with none left the place carries no `lit`). A place of times names no family; any other keeps its family's id.
 */
export function tidyPlace(place: TimesTablesPlace, family: TableFamily = TIMES): TimesTablesPlace {
  if (familyIdOf(place) !== family.id) return LIST_PLACE;
  const named = family.id === TIMES.id ? {} : { family: family.id };
  if (place.mode === 'facts') return family.id === TIMES.id ? FACTS_PLACE : { ...FACTS_PLACE, ...named };
  if (TABLE_MODES.includes(place.mode) && place.table !== undefined && family.tables.includes(place.table)) {
    const at = { mode: place.mode, table: place.table };
    if (place.mode === 'drill' && isRowOf(family, place.ring, place.table)) return { ...at, ring: place.ring, ...named };
    const lit = place.mode === 'learn' ? litRows(family, place.lit) : [];
    return lit.length > 0 ? { ...at, lit, ...named } : { ...at, ...named };
  }
  return LIST_PLACE;
}

/** Holds a place for the screen of its family to take when it opens (a later one replaces an earlier one). It is made safe against that family when it is read. */
export function holdPlace(place: TimesTablesPlace): void {
  held = { ...place, ...(place.lit ? { lit: [...place.lit] } : {}) };
}

/** The held place for a family's screen (times when none is given), left held (a screen drawn twice reads it twice); the list when nothing is held, or a place of another family is. */
export function peekPlace(family: TableFamily = TIMES): TimesTablesPlace {
  return held ? tidyPlace(held, family) : LIST_PLACE;
}

/** The held place for a family's screen, once: the next call finds none. The list when nothing is held. */
export function takePlace(family: TableFamily = TIMES): TimesTablesPlace {
  const place = peekPlace(family);
  held = undefined;
  return place;
}

/** Lets go of a held place unread (for a test, or a screen that will not be shown). */
export function clearPlace(): void {
  held = undefined;
}
