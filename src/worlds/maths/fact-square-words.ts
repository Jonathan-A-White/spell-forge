// src/worlds/maths/fact-square-words.ts: the words of the square of his facts (docs/times-tables-path.md, Part 2, How it feeds the progress picture): the line under it, the label a screen
// reader hears, the heading of the facts to look at, and the button that opens it. Pure words over the counts of `levelCounts`; every number is counted, none written here,
// and the family's (times when none is named) facts, tables and rows are read from its data.
import { TIMES, type FactLevel } from '../../learn/maths';
import { allFacts, type TableFamily } from '../../learn/table-family';
import { familyKind } from './times-tables-list';

/** The quiet button on the list, and the heading of the screen it opens. */
export const ALL_MY_FACTS_LABEL = 'All my facts';

/** The heading of the facts to look at under the square. */
export const LOOK_AGAIN_LABEL = 'Look again';

/** How many facts are known (know it, and fast, which is know it as well) and how many are fast. */
const counted = (counts: Readonly<Record<FactLevel, number>>) => ({ known: counts['know-it'] + counts.fast, fast: counts.fast });

/** The line under the square: 'You know 34 of the 91. 21 are fast.' It counts facts, not cells; with none fast the second sentence is left out, and with 0 known it says 0. */
export function squareWords(counts: Readonly<Record<FactLevel, number>>, family: TableFamily = TIMES): string {
  const { known, fast } = counted(counts);
  const first = `You know ${known} of the ${allFacts(family).length}.`;
  if (fast === 0) return first;
  return `${first} ${fast} ${fast === 1 ? 'is' : 'are'} fast.`;
}

/** The first and the last of some numbers: '0 to 12'. */
const span = (numbers: readonly number[]): string => `${Math.min(...numbers)} to ${Math.max(...numbers)}`;

/** The label of the one image: what it is (its tables by its rows), the line, and how many are to look at again. */
export function squareLabel(counts: Readonly<Record<FactLevel, number>>, family: TableFamily = TIMES): string {
  const again = counts['look-again'];
  return `Your ${familyKind(family)} facts, ${span(family.tables)} by ${span(family.rows)}. ${squareWords(counts, family)} ${again} to look at again.`;
}
