// src/worlds/maths/playground/playground-words.ts — Every shown word of the array board, as pure functions (docs/times-tables-playground.md, "What changes as
// he moves"): short, true, about what is there, no exclamation mark, American spelling. In the SHOWN list of tests/unit/american-math.test.tsx.

import { productOf, type Fact } from './array-board.ts';

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);

/** The fact's name as it is written on the board's outline: '2 × 4'. */
export const factName = (fact: Fact): string => `${fact.rows} × ${fact.cols}`;

/** The fact with its product, the large line of the screen: '2 × 4 = 8'. */
export const factSentence = (fact: Fact): string => `${factName(fact)} = ${productOf(fact)}`;

/**
 * The words under the fact that say the picture: '3 rows of 4', '1 row of 4', '3 rows of 1', '4 rows of 4. A square.', 'No rows. No dots.',
 * '3 empty rows. No dots.', and, just after Turn it and until he next moves the picture, 'Turned. Still 12.'
 * None has more letters than the sentence of 12 × 12. The line keeps the height of that one and of 12 empty rows (Playground.tsx, data-widest), so a
 * sentence drawn taller than both would move the board.
 */
export function pictureWords(fact: Fact, options: { turned?: boolean } = {}): string {
  if (options.turned) return `Turned. Still ${productOf(fact)}.`;
  if (fact.rows === 0) return 'No rows. No dots.';
  if (fact.cols === 0) return `${fact.rows} empty ${plural(fact.rows, 'row', 'rows')}. No dots.`;
  const rows = `${fact.rows} ${plural(fact.rows, 'row', 'rows')} of ${fact.cols}`;
  return fact.rows === fact.cols ? `${rows}. A square.` : rows;
}

/** The label of the board as an image, for a screen reader: '2 rows of 4 dots, 8 in all'. */
export function imageLabel(fact: Fact): string {
  if (fact.rows === 0) return 'No rows, no dots';
  if (fact.cols === 0) return `${fact.rows} empty ${plural(fact.rows, 'row', 'rows')}, no dots`;
  return `${fact.rows} ${plural(fact.rows, 'row', 'rows')} of ${fact.cols} ${plural(fact.cols, 'dot', 'dots')}, ${productOf(fact)} in all`;
}
