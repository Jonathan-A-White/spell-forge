// src/worlds/maths/playground — The times-table playground (docs/times-tables-playground.md): the array board's rules (array-board.ts), its words
// (playground-words.ts) and its picture and drag (ArrayBoard.tsx). Nothing in the app shows it yet.

export { ArrayBoard } from './ArrayBoard.tsx';
export type { ArrayBoardProps } from './ArrayBoard.tsx';
export {
  GIVE_PX,
  LAYOUT,
  MAX_SIDE,
  MIN_PITCH,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  boardPitch,
  factFrom,
  gutterCounts,
  pegCenter,
  pointToFact,
  productOf,
  sameFact,
  turn,
} from './array-board.ts';
export type { Fact, Point } from './array-board.ts';
export { factName, factSentence, imageLabel, pictureWords } from './playground-words.ts';
