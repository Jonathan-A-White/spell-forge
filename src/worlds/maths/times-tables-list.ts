// src/worlds/maths/times-tables-list.ts — What a table family's screen reads off the levels, as pure code (no React): the screen's name, the chips' words, where each
// table stands under a chip, which tables a chip lists, and what a table that is not open waits for. TimesTables.tsx (TableFamilyScreen) draws it. Every function that
// names a table, a row or a fact takes the family (times when none is named), and its sign, its words and its counts come from the family's data: none is written here.

import { rightsInWindow } from '../../learn/solid-rule';
import type { TablePath } from './maths-store';
import type { Fact } from './playground/array-board.ts';
import { EXTENTS, standingOf, type Extent, type Levels, type Standing } from 'learn-kit/table';
import {
  FACTS_PER_TABLE,
  TIMES,
  mathsGraph,
  rightsToSolid,
  timesFact,
  type MarkCounts,
  type MathsFamily,
  type MathsItem,
  type MathsNode,
  type Piece,
  type RowMark,
  type SolidRule,
} from '../../learn/maths';
import { factKey, markCounts, needOf, newestTable, tableOf, tablesOfFact, type RoundsFamily, type TableFamily } from '../../learn/table-family';

/** The times tables screen's name: the family's own. */
export const TIMES_TABLES_SCREEN_NAME = TIMES.words.name;

// ─── A family's words, from its data ────────────────────────────────────────────────────────────────────────────────────────────────

/** A row of a table as the table writes it: the two numbers of the family's fact with its sign between ('4 × 7' of times, '28 ÷ 4' of divide). */
export function rowLabel(family: TableFamily, table: number, row: number): string {
  const { left, right } = family.fact(table, row);
  return `${left} ${family.sign} ${right}`;
}

/** The row of a table a fact's key is, or undefined when the fact is not a row of that table. */
export function rowOfFact(family: TableFamily, table: number, key: string): number | undefined {
  return family.rows.find((row) => factKey(family, table, row) === key);
}

/** Where a fact is first a row (its smallest table, then its row), or null for a key that names no fact of the family. */
export function firstPlaceOf(family: TableFamily, key: string): { table: number; row: number } | null {
  for (const table of tablesOfFact(family, key)) {
    const row = rowOfFact(family, table, key);
    if (row !== undefined) return { table, row };
  }
  return null;
}

/** A fact as its first table writes it ('4 × 7' for '4x7'), or the key itself for one that names no fact of the family. */
export function factLabel(family: TableFamily, key: string): string {
  const place = firstPlaceOf(family, key);
  return place ? rowLabel(family, place.table, place.row) : key;
}

/** The kind of a family in one lower-case word, the first of its name: 'Times tables' gives the word of 'Your … facts' and 'Choosing a … table'. */
export const familyKind = (family: TableFamily): string => family.words.name.split(' ')[0].toLowerCase();

/** A line with its first letter made small, to sit inside a sentence: 'The 4 … table' becomes 'the 4 … table'. */
export const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** The chips, in order, and the words on each. */
export const CHIPS: readonly Extent[] = EXTENTS;
export const CHIP_LABEL: Readonly<Record<Extent, string>> = { any: 'Any', 'solid+frontier': 'Solid and frontier', solid: 'Solid only' };

/** The rule a table of a family goes solid by: its node's own (tableLevels and the flow read the same), so the words below never carry a number of their own. */
export const familyRule = (family: MathsFamily): SolidRule => (mathsGraph.byId.get(family.nodeId) as MathsNode).solid;

/** The rule a times table goes solid by: the times-tables node's own. */
export const timesTablesRule = (): SolidRule => familyRule(TIMES);

/** How far a table has got, in words and from the rule: 'Solid at 4 of 5 right in Math: 2 so far' (the rights among its last `of` tries, as triesSolid counts them). */
export function needLine(tries: readonly boolean[], rule: SolidRule = timesTablesRule()): string {
  const rights = rightsInWindow(tries, rule);
  return `Solid at ${rule.right} of ${rule.of} right in Math: ${rights} so far`;
}

/** A cell of the strip: a row's mark, or new for a row never answered. */
export type CellState = RowMark | 'new';

/** What the strip of one table shows and says, read from its path, its tries and the rule (docs/times-tables-path.md, The progress picture). */
export interface StripReading {
  /** The state of each row, in the order of the family's rows: 0 to 12 for times. */
  states: CellState[];
  counts: MarkCounts;
  /** The pieces he holds, as the keep has them. */
  held: Piece[];
  /** Solid by the rule: the unmarked rows count as known. */
  solid: boolean;
  /** The steps left to solid: the fewest right answers in a row that would make it so (0 when solid). */
  left: number;
  /** The rule's `right`: how many end marks the strip has. */
  marks: number;
  /** The words under the strip on the list: 'You know 8 of 13. 4 more right in Math.' */
  words: string;
  /** The one label of the strip for a screen reader: the counts, what is held and the steps left. */
  label: string;
}

/** 'N more right in Math': the steps left to solid, from rightsToSolid and so from the rule. */
export const moreRightLine = (left: number): string => `${left} more right in Math`;

const rowsWord = (n: number): string => (n === 1 ? 'row' : 'rows');

/** What he holds, in words: 'You hold rows 0 to 6 and rows 11 to 12.', 'You hold the whole table.' or 'You hold no rows yet.' */
export function heldLine(held: readonly Piece[], rows: number): string {
  if (held.length === 0) return 'You hold no rows yet.';
  if (held.some((piece) => piece[0] <= 0 && piece[1] >= rows - 1)) return 'You hold the whole table.';
  const pieces = held.map(([from, to]) => (from === to ? `row ${from}` : `rows ${from} to ${to}`));
  return `You hold ${pieces.length > 1 ? `${pieces.slice(0, -1).join(', ')} and ${pieces[pieces.length - 1]}` : pieces[0]}.`;
}

/** The strip of a table of a family (times when none is named), from its marks and held pieces (its path, `{}` for a keep from before the path), its tries and the rule. */
export function stripReading(table: number, path: TablePath, tries: readonly boolean[], rule: SolidRule = timesTablesRule(), family: RoundsFamily = TIMES): StripReading {
  const left = rightsToSolid(tries, rule);
  const solid = left === 0;
  const marks = path.rows ?? {};
  const held = path.held ?? [];
  const counts = markCounts(family, { open: true, solid, marks, held });
  const states = family.rows.map((row) => marks[String(row)] ?? (solid ? 'known' : 'new'));
  const label =
    `${family.words.short(table)}: ${counts.known} ${rowsWord(counts.known)} known, ${counts.nearly} nearly, ${counts.missed} to look at, ${counts.fresh} new. ` +
    `${heldLine(held, counts.rows)} ${solid ? 'Solid.' : `${moreRightLine(left)} makes it solid.`}`;
  const words = `You know ${counts.known} of ${counts.rows}.${solid ? '' : ` ${moreRightLine(left)}.`}`;
  return {
    states,
    counts,
    held: held.map((piece) => [piece[0], piece[1]]),
    solid,
    left,
    marks: rule.right,
    words,
    label,
  };
}

/** How a table goes solid, in a sentence, for a list with no solid table to show. */
export function howSolid(rule: SolidRule = timesTablesRule()): string {
  return `A table goes solid when ${rule.right} of its last ${rule.of} answers in Math are right.`;
}

/** What a table waits for when a grown-up alone can open it: ×0 and ×1 have no table before them in the school order. */
export const GROWN_UP_OPENS = 'A grown-up can open it';

/** What a table that is not open waits for: the table before it in the family's order being solid ('Opens when x3 is solid', the table's need), else a grown-up's tick. */
export function opensWhen(table: number, levels: Levels, family: TableFamily = TIMES): string {
  const at = family.order.indexOf(table);
  const before = at > 0 ? family.order[at - 1] : undefined;
  return before !== undefined && levels.get(needOf(family, before)) !== 'solid' ? `Opens when ${needOf(family, before)} is solid` : GROWN_UP_OPENS;
}

/** Where each table of a family stands under an extent: open, not yet, outside (his, but the chip hides it) or locked. Every row of a table shares its need. */
export function standings(levels: Levels, extent: Extent, family: TableFamily = TIMES): Map<number, Standing> {
  return new Map(family.tables.map((table) => [table, standingOf(tableOf(family, table).rows[0].cells[0], levels, extent)]));
}

/** The tables the list shows under a chip: every table but the ones the chip hides; under Solid only just the tables that are solid, locked or not. */
export function tablesShown(standing: ReadonlyMap<number, Standing>, extent: Extent, family: TableFamily = TIMES): number[] {
  return family.tables.filter((table) => (extent === 'solid' ? standing.get(table) === 'open' : standing.get(table) !== 'outside'));
}

/** The tables open for the child: every table of the family that is not "not yet" in his levels. */
export function openTablesIn(levels: Levels, family: TableFamily = TIMES): number[] {
  return family.tables.filter((table) => {
    const level = levels.get(needOf(family, table));
    return level !== undefined && level !== 'notYet';
  });
}

/**
 * The line a fact the playground shows is said as, in the family's words: '4 × 7' is '4 times 7 is 28'. The two numbers are read from the label as the family writes them; the
 * product is the family's own, so a label it cannot read is said as it is, with the product given.
 */
export function say(label: string, product: string, family: TableFamily = TIMES): string {
  const [left, right, more] = label.split(` ${family.sign} `).map(Number);
  return more === undefined && Number.isInteger(left) && Number.isInteger(right) ? family.words.said(left, right) : `${label} is ${product}`;
}

/** The question a row asks: its label as the problem ('4 × 7 = ?'), the answer and the hint of the matching fact. */
export function drillItem(table: number, other: number, family: TableFamily = TIMES): MathsItem {
  const problem = `${rowLabel(family, table, other)} = ?`;
  if (family === TIMES) {
    // timesFact(table, k + 13) writes the fact as the row is labelled; its a goes through all of 0 to 12 as k does
    for (let k = 0; k < FACTS_PER_TABLE; k += 1) {
      const fact = timesFact(table, k + FACTS_PER_TABLE);
      if (fact.problem === problem) return fact;
    }
  }
  return { problem, answer: String(family.fact(table, other).answer), hint: family === TIMES ? 'Skip count by the table, as many jumps as the other number says.' : family.hint(table), table };
}

/** The words on the list's second door into the playground. */
export const PLAYGROUND_LABEL = 'Playground';

/** The fact that door opens on: 2 rows of the newest open table (2 × 5 when ×5 is the newest), or 2 × 3 when no table is open. A chip does not hide an open table from it. */
export function playgroundFact(levels: Levels, family: TableFamily = TIMES): Fact {
  return { rows: 2, cols: newestTable(family, openTablesIn(levels, family)) ?? 3 };
}

// ─── Time me (docs/times-tables-path.md, Part 2, Time me; mw-g2cslw4.72) ──────────────────────────────────────────────────────────

/** The quiet button on a solid table, and the card it opens. */
export const TIME_ME_LABEL = 'Time me';

/** What the ready card says is coming: spoken once. */
export const TIME_ME_RULE = '13 questions. Right first, then fast.';

/**
 * Whether a table offers Time me: it is solid (he has proved it cold in Math), no row of it is marked look again (a row he is mending is not put against the clock), and a
 * grown-up has not switched Time me off. Held here, by where the button is drawn, and not by a warning.
 */
export const timeMeOffered = (solid: boolean, path: TablePath, timing: boolean): boolean => timing && solid && !Object.values(path.rows ?? {}).includes('missed');

/** A round's result as the list and the ready card keep it: how many right, of how many, in how long. */
export interface Best {
  right: number;
  of: number;
  ms: number;
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * A time in whole seconds ('41 seconds'; '1 minute 12 seconds' past 90), with a tenth only when `versus`, the time it is being compared with, would read the same in whole
 * seconds ('39.4 seconds' beside '39 seconds').
 */
export function secondsWords(ms: number, versus?: number): string {
  const whole = Math.round(ms / 1000);
  if (versus !== undefined && versus !== ms && Math.round(versus / 1000) === whole) return `${(ms / 1000).toFixed(1)} seconds`;
  if (whole <= 90) return plural(whole, 'second');
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return rest === 0 ? plural(minutes, 'minute') : `${plural(minutes, 'minute')} ${plural(rest, 'second')}`;
}

/** The best beside Solid on the list: 'best 41 s', or the count before a round with every answer right, 'best 12 of 13'. */
export function bestWords(best: Best): string {
  if (best.right < best.of) return `best ${best.right} of ${best.of}`;
  const whole = Math.round(best.ms / 1000);
  return whole > 90 ? `best ${Math.floor(whole / 60)} min ${whole % 60} s` : `best ${whole} s`;
}

/** His best on the ready card: 'Your best: 13 of 13 in 47 seconds.', or 'Your best: 12 of 13.' before a round with every answer right. */
export const yourBest = (best: Best): string => (best.right < best.of ? `Your best: ${best.right} of ${best.of}.` : `Your best: ${best.right} of ${best.of} in ${secondsWords(best.ms)}.`);

/** What the end of a round says: the headline (and what it counts), and the line after it; the clock put away says its one line. No line says slow or slower. */
export interface TimedWords {
  headline: string;
  more?: string;
}

/** How much faster, in whole seconds ('6'), or in tenths when it is under a second ('0.4'). */
const fasterBy = (ms: number): string => (Math.round(ms / 1000) >= 1 ? String(Math.round(ms / 1000)) : (ms / 1000).toFixed(1));

/**
 * The words of a round that ran to its end, against his best before it (none for a first round): all right and a first time to beat, a new best by so many seconds, close to
 * or further from it; not all right, the count and "Get all 13 first", or one more than his best.
 */
export function roundWords(run: Best, before: Best | undefined): TimedWords {
  if (run.right < run.of) {
    const ahead = before && run.right > before.right ? run.right - before.right : 0;
    if (before && ahead > 0) return { headline: `${run.right} of ${run.of}.`, more: `${ahead === 1 ? 'One' : ahead} more than your best.` };
    return { headline: `${run.right} of ${run.of}.`, more: `Get all ${run.of} first. Then go for time.` };
  }
  const first = !before || before.right < before.of;
  if (first) return { headline: `All ${run.of} right in ${secondsWords(run.ms)}.`, more: 'That is your time to beat.' };
  if (run.ms < before.ms) return { headline: `${secondsWords(run.ms, before.ms)}.`, more: `${fasterBy(before.ms - run.ms)} faster than your best.` };
  const off = Math.round((run.ms - before.ms) / 1000);
  if (off >= 1 && off <= 3) return { headline: `${secondsWords(run.ms)}.`, more: `${off} off your best.` };
  return { headline: `All ${run.of} right in ${secondsWords(run.ms, before.ms)}.`, more: `Your best is ${Math.round(before.ms / 1000)}.` };
}

/** The clock put away at the third miss: kind, with what there is to look at. */
export const clockAway = (missed: number): string => `Let's put the clock away for now. ${missed} to look at.`;

/** The other factor of a fact of a table: the row it is in ('4x7' of the 4 times table is row 7, and '7x4' too; '4x4' is row 4). */
export function otherFactor(table: number, fact: string, family: TableFamily = TIMES): number {
  const row = rowOfFact(family, table, fact);
  if (row !== undefined) return row;
  const [a, b] = fact.split(family.code).map(Number) as [number, number];
  return a === table ? b : a;
}

/** A missed fact as the row Drill lists it, the table first: '4 × 7' for 4x7 and for 7x4 alike. */
export const rowOf = (table: number, fact: string, family: TableFamily = TIMES): string => rowLabel(family, table, otherFactor(table, fact, family));

// ─── Math on my red rows (mw-g2cslw4.106) ──────────────────────────────────────────────────────────────────────────────────────────

/** The rows of a table that are marked look again or nearly (the red ones), lowest first: the facts "Math on my red rows" asks. */
export function redRowsOf(path: TablePath, family: TableFamily = TIMES): number[] {
  return Object.entries(path.rows ?? {})
    .filter(([, mark]) => mark === 'missed' || mark === 'nearly')
    .map(([row]) => Number(row))
    .filter((row) => Number.isInteger(row) && family.rows.includes(row))
    .sort((a, b) => a - b);
}

/** A small seeded generator (mulberry32): the same seed gives the same run of numbers from 0 up to but not including 1. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWith<T>(items: readonly T[], next: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * The order of a round on a table's red rows, as the rows asked: every red row twice, shuffled, never the same row twice running. With a single red row the second asking comes
 * after one asking of a solid row of the same table (a known row when there is one, else any other), so that it is not asked twice running. The seed picks the order; no red
 * row gives an empty round.
 */
export function redRoundOrder(path: TablePath, seed: number, family: TableFamily = TIMES): number[] {
  const red = redRowsOf(path, family);
  if (red.length === 0) return [];
  const next = seededRandom(seed);
  if (red.length === 1) {
    const others = family.rows.filter((row) => row !== red[0]);
    const known = others.filter((row) => path.rows?.[String(row)] === 'known');
    const pool = known.length > 0 ? known : others;
    return [red[0], pool[Math.floor(next() * pool.length)], red[0]];
  }
  const apart = (order: readonly number[]): boolean => order.every((row, i) => i === 0 || row !== order[i - 1]);
  for (let tries = 0; tries < 60; tries += 1) {
    const order = shuffleWith([...red, ...red], next);
    if (apart(order)) return order;
  }
  // two passes over the rows, the second beginning on a row other than the one the first ended on: always apart for two rows or more
  const first = shuffleWith(red, next);
  let second = shuffleWith(red, next);
  if (second[0] === first[first.length - 1]) second = [...second.slice(1), second[0]];
  return [...first, ...second];
}
