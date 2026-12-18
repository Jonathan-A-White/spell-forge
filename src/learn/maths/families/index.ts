// src/learn/maths/families — The table families of Math (docs/kestrel-home.md, What a table family is): each a TableFamily bound to its place in Math,
// its graph node and the view that shows it. A new family is a data file here and one entry in MATHS_FAMILIES.

import type { RoundsFamily } from '../../table-family/index.ts';
import { TIMES } from './times.ts';

export interface MathsFamily extends RoundsFamily {
  /** The graph node whose rule a table goes solid by, and which is solid when every table of `order` is. */
  readonly nodeId: string;
  /** The id of the screen that shows it, a line of VIEWS in src/shell/worlds.ts. A plain string: src/learn imports nothing of the shell, and a test holds that it is a view. */
  readonly view: string;
}

export { TIMES };

/** Every family of Math, in the order the Math door lists them. */
export const MATHS_FAMILIES: readonly MathsFamily[] = [TIMES];
