// src/worlds/maths/times-tables-list.ts — What the Times tables screen reads off the levels, as pure code (no React): the screen's name, the chips' words, where each
// table stands under a chip, which tables a chip lists, and what a table that is not open waits for. TimesTables.tsx draws it.

import { rightsInWindow } from '../../learn/solid-rule';
import type { TablePath } from './maths-store';
import type { Fact } from './playground/array-board.ts';
import { EXTENTS, standingOf, type Extent, type Levels, type Standing } from 'learn-kit/table';
import {
  ALL_TABLES,
  FACTS_PER_TABLE,
  SCHOOL_ORDER,
  TIMES_TABLES,
  markCounts,
  mathsGraph,
  newestTable,
  rightsToSolid,
  tableNeed,
  timesFact,
  timesTable,
  type MarkCounts,
  type MathsItem,
  type MathsNode,
  type Piece,
  type RowMark,
  type SolidRule,
} from '../../learn/maths';

export const TIMES_TABLES_SCREEN_NAME = 'Times tables';

/** The chips, in order, and the words on each. */
export const CHIPS: readonly Extent[] = EXTENTS;
export const CHIP_LABEL: Readonly<Record<Extent, string>> = { any: 'Any', 'solid+frontier': 'Solid and frontier', solid: 'Solid only' };

/** The rule a table goes solid by: the times-tables node's own (tableLevels and the flow read the same), so the words below never carry a number of their own. */
export const timesTablesRule = (): SolidRule => (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;

/** How far a table has got, in words and from the rule: 'Solid at 4 of 5 right in Math: 2 so far' (the rights among its last `of` tries, as triesSolid counts them). */
export function needLine(tries: readonly boolean[], rule: SolidRule = timesTablesRule()): string {
  const rights = rightsInWindow(tries, rule);
  return `Solid at ${rule.right} of ${rule.of} right in Math: ${rights} so far`;
}

/** A cell of the strip: a row's mark, or new for a row never answered. */
export type CellState = RowMark | 'new';

/** What the strip of one table shows and says, read from its path, its tries and the rule (docs/times-tables-path.md, The progress picture). */
export interface StripReading {
  /** The state of each row, by row: 0 to 12. */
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

/** The strip of a table, from its marks and held pieces (its path, `{}` for a keep from before the path), its tries and the rule. */
export function stripReading(table: number, path: TablePath, tries: readonly boolean[], rule: SolidRule = timesTablesRule()): StripReading {
  const left = rightsToSolid(tries, rule);
  const solid = left === 0;
  const marks = path.rows ?? {};
  const held = path.held ?? [];
  const counts = markCounts({ open: true, solid, marks, held });
  const states = Array.from({ length: counts.rows }, (_, row) => marks[String(row)] ?? (solid ? 'known' : 'new'));
  const label =
    `×${table}: ${counts.known} ${rowsWord(counts.known)} known, ${counts.nearly} nearly, ${counts.missed} to look at, ${counts.fresh} new. ` +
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

/** What a table that is not open waits for: the table before it in the school order being solid, else a grown-up's tick. */
export function opensWhen(table: number, levels: Levels): string {
  const at = SCHOOL_ORDER.indexOf(table);
  const before = at > 0 ? SCHOOL_ORDER[at - 1] : undefined;
  return before !== undefined && levels.get(tableNeed(before)) !== 'solid' ? `Opens when x${before} is solid` : GROWN_UP_OPENS;
}

/** Where each table stands under an extent: open, not yet, outside (his, but the chip hides it) or locked. All 13 facts of a table share its need. */
export function standings(levels: Levels, extent: Extent): Map<number, Standing> {
  return new Map(ALL_TABLES.map((table) => [table, standingOf(timesTable(table).rows[0].cells[0], levels, extent)]));
}

/** The tables the list shows under a chip: every table but the ones the chip hides; under Solid only just the tables that are solid, locked or not. */
export function tablesShown(standing: ReadonlyMap<number, Standing>, extent: Extent): number[] {
  return ALL_TABLES.filter((table) => (extent === 'solid' ? standing.get(table) === 'open' : standing.get(table) !== 'outside'));
}

/** The line a fact is said as: '4 × 7' and '28' are '4 times 7 is 28'. */
export const say = (label: string, product: string): string => `${label.replace(' × ', ' times ')} is ${product}`;

/** The question a row asks: its label as the problem ('4 × 7 = ?'), the answer and the hint of the matching fact. */
export function drillItem(table: number, other: number): MathsItem {
  // timesFact(table, k + 13) writes the fact as `${table} × ${a} = ?`, the way the row is labelled; its a goes through all of 0 to 12 as k does
  for (let k = 0; k < FACTS_PER_TABLE; k += 1) {
    const fact = timesFact(table, k + FACTS_PER_TABLE);
    if (fact.problem === `${table} × ${other} = ?`) return fact;
  }
  return { problem: `${table} × ${other} = ?`, answer: String(table * other), hint: 'Skip count by the table, as many jumps as the other number says.', table };
}

/** The words on the list's second door into the playground. */
export const PLAYGROUND_LABEL = 'Playground';

/** The fact that door opens on: 2 rows of the newest open table (2 × 5 when ×5 is the newest), or 2 × 3 when no table is open. A chip does not hide an open table from it. */
export function playgroundFact(levels: Levels): Fact {
  const open = ALL_TABLES.filter((table) => {
    const level = levels.get(tableNeed(table));
    return level !== undefined && level !== 'notYet';
  });
  return { rows: 2, cols: newestTable(open) ?? 3 };
}
