// src/worlds/maths/playground — The times-table playground (docs/times-tables-playground.md): the array board's rules (array-board.ts), its words
// (playground-words.ts), its picture and drag (ArrayBoard.tsx) the dialog that holds them (Playground.tsx) and the button that opens it (VisualizeIt.tsx). Math opens it after a wrong times fact.

export { ArrayBoard } from './ArrayBoard.tsx';
export type { ArrayBoardProps } from './ArrayBoard.tsx';
export { Playground } from './Playground.tsx';
export type { PlaygroundProps } from './Playground.tsx';
export { VISUALIZE_LABEL, VisualizeIt } from './VisualizeIt.tsx';
export type { VisualizeItProps } from './VisualizeIt.tsx';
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
