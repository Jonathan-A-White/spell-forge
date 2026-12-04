// src/worlds/maths/fact-square-words.ts: the words of the square of his facts (docs/times-tables-path.md, Part 2, How it feeds the progress picture): the line under it, the label a screen
// reader hears, the heading of the facts to look at, and the button that opens it. Pure words over the counts of `levelCounts`; every number is counted, none written here.
import { ALL_FACTS, type FactLevel } from '../../learn/maths';

/** The quiet button on the list, and the heading of the screen it opens. */
export const ALL_MY_FACTS_LABEL = 'All my facts';

/** The heading of the facts to look at under the square. */
export const LOOK_AGAIN_LABEL = 'Look again';

/** How many facts are known (know it, and fast, which is know it as well) and how many are fast. */
const counted = (counts: Readonly<Record<FactLevel, number>>) => ({ known: counts['know-it'] + counts.fast, fast: counts.fast });

/** The line under the square: 'You know 34 of the 91. 21 are fast.' It counts facts, not cells; with none fast the second sentence is left out, and with 0 known it says 0. */
export function squareWords(counts: Readonly<Record<FactLevel, number>>): string {
  const { known, fast } = counted(counts);
  const first = `You know ${known} of the ${ALL_FACTS.length}.`;
  if (fast === 0) return first;
  return `${first} ${fast} ${fast === 1 ? 'is' : 'are'} fast.`;
}

/** The label of the one image: the line, and how many are to look at again. */
export function squareLabel(counts: Readonly<Record<FactLevel, number>>): string {
  const again = counts['look-again'];
  return `Your times facts, 0 to 12 by 0 to 12. ${squareWords(counts)} ${again} to look at again.`;
}
