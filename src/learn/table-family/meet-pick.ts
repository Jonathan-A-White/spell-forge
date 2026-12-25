// src/learn/table-family/meet-pick.ts — Which new facts of a table he meets (docs/make-it-stick.md, decision 2, "Which"): those he does not know, the rusty
// before the new, and each the least like the facts still being learned and the ones already picked, so that look-alikes (3 × 4 = 12 and 3 × 7 = 21) are kept
// apart. And which facts he knows are asked between them. Pure: no screen, no storage and no clock (`now` is a parameter). How many, and how alike is too
// alike, are the caller's. Written to be lifted into learn-kit; `alike` by
// digits stays with the table family.

import { isDue } from 'learn-kit/graph';
import { factKey, factLevel, factsOfTable, tablesOfFact, type FactRecords } from './facts.ts';
import type { TableFamily } from './family.ts';
import { MEET_RULES, type Meets } from './meet.ts';
import type { KnownAsk } from './meet-sitting.ts';
import type { RowMark } from './path.ts';

/** The different digits of a fact, over both its numbers and its answer: 3, 4, 1 and 2 for 3 × 4 = 12. None for a key that names no fact. */
function digitsOf(family: TableFamily, key: string): string[] {
  for (const table of tablesOfFact(family, key)) {
    const row = family.rows.find((r) => factKey(family, table, r) === key);
    if (row === undefined) continue;
    const { left, right, answer } = family.fact(table, row);
    return [...new Set(`${left}${right}${answer}`)];
  }
  return [];
}

/** How alike two facts (by their keys) are: the number of pairs of different digits they share. 3 for 3 × 4 = 12 and 3 × 7 = 21, which share 1, 2 and 3. */
export function alike(family: TableFamily, a: string, b: string): number {
  const other = new Set(digitsOf(family, b));
  const shared = digitsOf(family, a).filter((digit) => other.has(digit)).length;
  return (shared * (shared - 1)) / 2;
}

/** Every table's marks, by the table's number as text and then the row's: none for a table or a row never answered. */
export type TableMarks = Readonly<Record<string, Readonly<Record<string, RowMark | undefined>> | undefined>>;

/**
 * Is a row of a table red on the other table of its fact (there the table is the row), in a family that commutes? 3 × 2 and 2 × 3 are one fact,
 * so a red square on either table is red for both.
 */
function redOnTwin(family: TableFamily, table: number, row: number, tableMarks?: TableMarks): boolean {
  return family.commutes && tableMarks?.[String(row)]?.[String(table)] === 'missed';
}

/**
 * Is a row of a table a fact he probably knows, though nothing is kept of it? It has no record, its row is not marked 'missed' (in the table's
 * `marks`, or on its other table in `tableMarks`), and its other table (the row's, in a family that commutes) is solid, or is not in the order
 * tables open in (3 × 0: a rule, not a memory). A family that does not commute has no other table.
 */
export function probablyKnown(
  family: TableFamily,
  table: number,
  row: number,
  { records, solid, marks, tableMarks }: { records: FactRecords; solid: readonly number[]; marks?: Readonly<Record<string, RowMark | undefined>>; tableMarks?: TableMarks },
): boolean {
  if (!family.commutes || records[factKey(family, table, row)] || marks?.[String(row)] === 'missed' || redOnTwin(family, table, row, tableMarks)) return false;
  return solid.includes(row) || !family.order.includes(row);
}

export interface PickOptions {
  /** What he has shown of each fact, by its key. */
  records: FactRecords;
  /** The table's marks, by the row's number as text: none for a row never answered. */
  marks: Readonly<Record<string, RowMark | undefined>>;
  /** Every table's marks, for the other table of each fact; none when absent. */
  tableMarks?: TableMarks;
  /** The tables that are solid. */
  solid: readonly number[];
  /** The keys of the facts still being learned: none of them is picked, and a pick is kept unlike them. */
  learning: readonly string[];
  /** The most rows to pick. */
  count: number;
  /** A candidate that shares more than this many pairs with any one fact being learned or picked is passed over. */
  alikeMost: number;
}

interface Scored {
  row: number;
  /** 0 for a fact to look at again, 1 for a new one. */
  rank: number;
  /** The pairs it shares with every fact being learned and picked, together. */
  score: number;
  /** The most it shares with any one of them. */
  most: number;
}

/**
 * The rows of a table to teach, in the order picked. The candidates are its facts that are new or to be looked at again, whose row has no mark or
 * 'missed' (or is red on the other table, whatever its mark here), and that are not probably known. One at a time: a fact to look at again before a new one, then the lowest score, then the earlier row. A
 * pick may hold fewer than `count`; only when every candidate is too alike is the best of them taken, alone.
 */
export function pickNew(family: TableFamily, table: number, { records, marks, tableMarks, solid, learning, count, alikeMost }: PickOptions): number[] {
  const candidates = family.rows.flatMap((row) => {
    const key = factKey(family, table, row);
    const level = factLevel(records[key]);
    const open = (level === 'new' || level === 'look-again') && ((marks[String(row)] ?? 'missed') === 'missed' || redOnTwin(family, table, row, tableMarks));
    if (!open || learning.includes(key) || probablyKnown(family, table, row, { records, solid, marks, tableMarks })) return [];
    return [{ row, key, rank: level === 'look-again' ? 0 : 1 }];
  });
  const picked: number[] = [];
  const held = [...learning];
  while (picked.length < count) {
    const scored: Scored[] = candidates
      .filter(({ row }) => !picked.includes(row))
      .map(({ row, key, rank }) => {
        const shared = held.map((other) => alike(family, key, other));
        return { row, rank, score: shared.reduce((sum, n) => sum + n, 0), most: Math.max(0, ...shared) };
      })
      .sort((a, b) => a.rank - b.rank || a.score - b.score || a.row - b.row);
    const next = scored.find(({ most }) => most <= alikeMost) ?? (picked.length === 0 ? scored[0] : undefined);
    if (!next) break;
    picked.push(next.row);
    // all too alike: the best of them, alone
    if (next.most > alikeMost) break;
    held.push(factKey(family, table, next.row));
  }
  return picked;
}

export interface BetweenOptions {
  /** What he has shown of each fact, by its key. */
  records: FactRecords;
  /**
   * The marks of `table`, by the row's number as text: a row marked 'missed' is not asked as a fact he knows, and one marked 'known' or 'nearly' with no
   * record is, though not sure, unless `meets` says it is being taught.
   */
  marks?: Readonly<Record<string, RowMark | undefined>>;
  /** Every table's marks: a fact red on either of its tables is not asked as one he knows unless it has a record. None when absent. */
  tableMarks?: TableMarks;
  /** The tables that are solid. */
  solid: readonly number[];
  /** The tables he has. */
  open: readonly number[];
  now: number;
  /** What is kept of the sittings of new facts; none when absent. A fact it has met and that has no record is still being taught, and is not asked as known. */
  meets?: Meets;
}

/**
 * The known facts to ask between the new ones of `table`, in order (decision 2, "Known facts mixed in"), each once: first this table's probably-known
 * facts, so that none is left as a hole, not sure since nothing is kept of them; then the facts at know it or fast of every open table, those due for
 * review first and after them the ones answered longest ago, sure. This table's rows marked known or nearly that have no record (no new facts, so never
 * taught) come in after the first `tiredAt` of those sure ones, not sure either. When all these are fewer than a sitting of the most facts asks for,
 * the probably-known facts of the other tables he has follow (0 × 1, 0 × 2 …), not sure, so that one fact is not asked again and again. A fact Learn
 * has met and keeps no record of is still being taught, so it is passed by wherever it would come from: probably known, or marked (the meeting is what
 * raised its row to nearly).
 */
export function knownBetween(family: TableFamily, table: number, { records, marks, tableMarks, solid, open, now, meets }: BetweenOptions): KnownAsk[] {
  // by key, so that a fact missed on this table is not let in again as its twin of another table
  const missed = new Set(
    family.rows.filter((row) => marks?.[String(row)] === 'missed' || redOnTwin(family, table, row, tableMarks)).map((row) => factKey(family, table, row)),
  );
  const unmetOf = (t: number): string[] =>
    family.rows
      .filter((row) => probablyKnown(family, t, row, { records, solid, marks: tableMarks?.[String(t)], tableMarks }))
      .map((row) => factKey(family, t, row))
      // nor one Learn has met: probably known means no record, so it is still being taught
      .filter((fact) => !missed.has(fact) && !meets?.facts[fact]);
  const unmet = [...new Set(unmetOf(table))];
  const marked = family.rows
    .filter((row) => (marks?.[String(row)] ?? 'missed') !== 'missed')
    .map((row) => factKey(family, table, row))
    // a fact both probably known and marked keeps its place among the probably known
    .filter((fact) => !records[fact] && !meets?.facts[fact] && !unmet.includes(fact) && !missed.has(fact));
  const had = [...new Set(open.flatMap((t) => factsOfTable(family, t)))]
    .flatMap((fact) => {
      const known = records[fact];
      const level = factLevel(known);
      return known && (level === 'know-it' || level === 'fast') ? [{ fact, review: known.review }] : [];
    })
    .sort((a, b) => Number(isDue(b.review, now)) - Number(isDue(a.review, now)) || a.review.lastWhen - b.review.lastWhen);
  const unsure = (facts: readonly string[]): KnownAsk[] => facts.map((fact) => ({ fact, sure: false }));
  const sure: KnownAsk[] = had.map(({ fact }) => ({ fact, sure: true }));
  // the marked rows wait for the sure ones that can find him worn out: an unsure one between them would start the count of misses again
  const { tiredAt } = MEET_RULES;
  const own: KnownAsk[] = [...unsure(unmet), ...sure.slice(0, tiredAt), ...unsure(marked), ...sure.slice(tiredAt)];
  if (own.length >= MEET_RULES.knownToNew * MEET_RULES.atOnce.most) return own;
  // a fact with a record is never probably known, so none of these is in `had`
  const more = [...new Set(open.flatMap(unmetOf))].filter((fact) => !unmet.includes(fact) && !marked.includes(fact));
  return [...own, ...unsure(more)];
}
