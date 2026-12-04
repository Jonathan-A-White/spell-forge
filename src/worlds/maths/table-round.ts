// src/worlds/maths/table-round.ts — the round of a times table's Fill and Drill (Kestrel, mw-g2cslw4.25), pure, no React. A row he gets wrong is Missed for the round and
// takes no second try; when every row is right or missed the round ends with a count, and "Drill the ones I missed" runs a Drill of only the missed rows, again and again
// until none is missed. The runs themselves are learn-kit/table's (Fill, Drill); this adds what that package has no word for: a wrong placement closing a row, and a Drill
// that starts from a list of rows. A Fill row that is in `shown` and was not placed by him is a missed one (Show me puts the rest there too: a row he did not place is one he missed).
import { scoreOf, startRun, type Drill, type Fill } from 'learn-kit/table';

/** A wrong placement closes the row: it shows its own product, its own tile leaves the tray (no tile is left that could only be wrong), and it takes no more tries. The wrong tile stays on the tray. */
export function missRow(fill: Fill, place: string): Fill {
  if (!fill.forms.has(place) || fill.placed.has(place) || fill.shown.has(place)) return fill;
  // startFill gives each tile the index of its cell as its id, so the tile that belongs to a row is found by it, even where two products are alike
  const own = fill.asking.indexOf(place);
  return { ...fill, tiles: fill.tiles.filter((tile) => tile.id !== own), shown: new Set([...fill.shown, place]) };
}

/** The rows of a Fill round he did not place rightly (missed by a wrong tile, or filled by Show me), in the table's order. */
export const missedInFill = (fill: Fill): string[] => fill.asking.filter((place) => fill.shown.has(place));

/** A Drill of only `missed` rows (as asked); the other rows of the table stay shown. */
export function missedRun(places: readonly string[], missed: readonly string[]): Drill {
  return startRun(
    places.filter((place) => missed.includes(place)),
    new Set(places.filter((place) => !missed.includes(place))),
  );
}

/** The rows a Drill round left missed, in the table's order. */
export const missedInRun = (drill: Drill): string[] => scoreOf(drill).missed;

export interface RoundEnd {
  right: number;
  missed: number;
  /** Nothing missed: the round is over for good. */
  allDone: boolean;
  /** 'All done!', or '9 right, 3 missed'. */
  line: string;
  /** The button that asks only the missed rows, or null when none is missed. */
  again: string | null;
}

/** What a round's end says, of a table of `rows` rows with `missed` of them missed. */
export function roundEnd(rows: number, missed: number): RoundEnd {
  const right = rows - missed;
  const allDone = missed === 0;
  return {
    right,
    missed,
    allDone,
    line: allDone ? 'All done!' : `${right} right, ${missed} missed`,
    again: allDone ? null : `Drill the ones I missed (${missed})`,
  };
}
