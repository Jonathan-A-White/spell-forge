// src/worlds/maths/times-tables-list.ts — What the Times tables screen reads off the levels, as pure code (no React): the screen's name, the chips' words, where each
// table stands under a chip, which tables a chip lists, and what a table that is not open waits for. TimesTables.tsx draws it.

import { rightsInWindow } from '../../learn/solid-rule';
import { EXTENTS, standingOf, type Extent, type Levels, type Standing } from 'learn-kit/table';
import {
  ALL_TABLES,
  FACTS_PER_TABLE,
  SCHOOL_ORDER,
  TIMES_TABLES,
  mathsGraph,
  tableNeed,
  timesFact,
  timesTable,
  type MathsItem,
  type MathsNode,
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
