// src/worlds/maths/times-table-fill.tsx — Fill one times table (Kestrel, mw-g2cslw4.5): the 13 rows with their products blank and the 13 products laid out as
// shuffled tiles. He taps a tile and then a row (or a row and then a tile): a right tile stays in its row, a wrong one goes back to the tiles and the row is Missed for the round
// (mw-g2cslw4.25): its right product is shown, the row is closed to a second try, and it waits for 'Drill the ones I missed'. Show fills the rest for him, so a child who is stuck
// is never left stuck, and those rows are missed too (he did not place them). The round (table-round.ts) is done when every row is right or missed: it ends with its count, 'All done!'
// when nothing was missed, and else 'Drill the ones I missed (N)', which opens a Drill of only those rows (TableDrill's `only`), round after round until none is missed.
// The tiles are learn-kit/table's (startFill, placeTile, showTheRest). Counting is Drill's
// (design decision 4, option A, still to be confirmed by the Governor): a run's first slip writes one uncounted try for the table (recordFamilyMiss, table-round.ts); a clean Fill never counts.
// The tray (the tiles and Show me) is a bar pinned to the bottom of the Shell's scroll box while tiles remain (mw-g2cslw4.22): it follows the rows in the page, because
// `position: sticky; bottom: 0` pins only what would otherwise sit below the fold, so a tile and its open row are in view together and the end of the list sits above it.
// Right and wrong are marked by colour and a symbol on the row and the tile, not only by the note (mw-g2cslw4.24; table-marks.tsx, shared with Drill): a row placed rightly turns green
// with a tick (a flash, then a light green that stays), a wrong placement marks the row and the tile red with a cross and shakes them, until the next placement.
// A filled row is aria-disabled, not disabled, so a tap on it says in the status line that it is filled already (mw-g2cslw4.64).
// After a right placement the next open row is scrolled into view clear of the tray (a scroll margin the height of the tray).
// A tile can also be dragged (mw-g2cslw4.23): pointer events on the tile (touch-action none, so a finger drags it rather than scrolling), the open row under the finger is
// lit while it moves, and a drop on a row runs the same placement as tile-then-row (right fills it, wrong counts as a tap does); a drop on no row returns the tile.
// It takes a family (docs/kestrel-home.md, section 5, FamilyFill; times when none is given): its rows are the family's as it writes them, its tiles the family's answers, and its first slip is one
// uncounted try under the family's own part of the keep.
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { cellName, fillOf, placeTile, showTheRest, slipWritten, startFill, type Fill } from 'learn-kit/table';
import { TIMES, type MathsFamily } from '../../learn/maths';
import { tableOf } from '../../learn/table-family';
import type { FactStore } from './fact-store';
import { endSitting, heldNow, noteAnswered, type MathsEarn, type SittingStore } from './maths-earnings';
import { useSittingKept } from './kept-sitting';
import type { MathsKeep } from './maths-store';
import { MARK_MOTION, MARK_ROW, MARK_TILE_WRONG, markAttr } from './table-mark-looks';
import { MarkIcon } from './table-marks';
import { missRow, missedPlaces, recordFamilyMiss, rightRow, roundScore, settled, startRound } from './table-round';
import { RoundEnd } from './table-round-end';
import { useHoldPacks } from '../../features/rewards/hatch-hold';
import { useSittingPaid } from './use-sitting-paid';
import { TableDrill } from './times-table-drill';
import { lowerFirst } from './times-tables-list';
import { VisualizeIt, factFrom } from './playground';

export interface TableFillProps {
  /** The table family the table is of: its rows, its answers as the tiles, and where its progress is kept. Times when absent. */
  family?: MathsFamily;
  table: number;
  /** The child's keep: where a run's first slip is written. */
  keep: MathsKeep;
  /** Shuffles the tiles: Math.random when absent (a test gives its own). */
  random?: () => number;
  /** Where each fact's record is kept: Fill writes none (choosing a tile is not recall), but the Drill of its missed rows does. */
  facts?: FactStore;
  /** Says what happened to the rewards: Fill's answers earn nothing (a tile chosen is not recalled), a round that ends is one sitting. No earning when absent. */
  earn?: MathsEarn;
  /** Where the round's sitting, and that of the Drill of its missed rows, is kept while the page is hidden. Not kept when absent. */
  sittings?: SittingStore;
  /** Leave Fill (the list of tables again). */
  onDone?: () => void;
  /** Told when Fill opens (true) or leaves (false) the Drill of the missed rows, so the screen's report to the tutor says Drilling, not Filling. */
  onDrilling?: (drilling: boolean) => void;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
/** How far a finger moves before a press on a tile is a drag and not a tap. */
const DRAG_FROM_PX = 8;
const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform disabled:opacity-50';

/** The open row under a point of the page: the place of the row, or null. The dragged tile itself is skipped by looking at everything under the point. */
function openRowAt(x: number, y: number): string | null {
  const stack = document.elementsFromPoint?.(x, y) ?? [];
  for (const element of stack) {
    const item = element.closest<HTMLElement>('li[data-place]');
    if (item) return item.dataset.state === 'empty' ? (item.dataset.place ?? null) : null;
  }
  return null;
}

/** The row and the tile of the last wrong placement, and how many wrong ones there have been (a new one shakes again). */
interface Wrong {
  row: string;
  tile: number;
  n: number;
}

interface Drag {
  tileId: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  /** Past the threshold: a drag, not a tap. */
  moving: boolean;
  over: string | null;
}

export function TableFill({ family = TIMES, table, keep, random = Math.random, facts, earn: earnGiven, sittings, onDone, onDrilling }: TableFillProps) {
  // what the round pays is summed for the line at its end
  const { earn, paid } = useSittingPaid(earnGiven);
  const cells = useMemo(() => {
    const grid = tableOf(family, table);
    return grid.rows.map((row) => ({ place: cellName(grid, row, 0), label: row.label, form: row.cells[0].form }));
  }, [family, table]);
  const [fill, setFill] = useState<Fill>(() => startFill(cells, random));
  const [tile, setTile] = useState<number | null>(null);
  const [row, setRow] = useState<string | null>(null);
  const [slipped, setSlipped] = useState(false);
  /** The label of a settled row he tapped, and whether it was missed: the status line says why it is closed, so a refused tap is never silent. */
  const [closedRow, setClosedRow] = useState<{ label: string; missed: boolean } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The round: the rows the child placed rightly (a row Show me fills is not one of them) and the rows missed, which take no second try. */
  const [round, setRound] = useState(() => startRound(cells.map((c) => c.place)));
  /** The tiles of missed rows, taken off the tray: the product is on the row now, and no open row takes them. */
  const [retired, setRetired] = useState<ReadonlySet<number>>(new Set());
  /** The rows to drill once the round is over: set when he taps 'Drill the ones I missed'. */
  const [drilling, setDrilling] = useState<string[] | null>(null);
  useEffect(() => {
    onDrilling?.(drilling !== null);
  }, [drilling, onDrilling]);
  /** The row just placed rightly, which flashes. */
  const [fresh, setFresh] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Wrong | null>(null);
  const wrongs = useRef(0);
  const dragRef = useRef<Drag | null>(null);
  /** Set when a press ended as a drag, so the click that follows it is not also taken as a tap. */
  const dragged = useRef(false);
  const rowsRef = useRef<HTMLUListElement>(null);
  /** The row just filled rightly, while the next open one is still to be scrolled to. */
  const filledAt = useRef<string | null>(null);

  const score = roundScore(round);
  useHoldPacks(!score.done);
  // the round is over: one sitting, of the rows he answered, which of them were placed rightly by him
  const held = useRef(heldNow());
  useSittingKept(held, sittings);
  useEffect(() => {
    if (!score.done) return;
    endSitting(held.current, earn);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each round that is over
  }, [score.done]);
  const tray = fill.tiles.filter((t) => !retired.has(t.id));

  const place = (tileId: number, at: string) => {
    if (settled(round, at)) return; // a missed row takes no second try
    const placed = placeTile(fill, tileId, at);
    if (!placed.changed) return;
    noteAnswered(held.current, placed.right); // the row is answered, rightly or not; the sitting begins at his first
    let next = placed.fill;
    if (!placed.right && !fill.slipWritten) {
      next = slipWritten(next);
      void recordFamilyMiss(keep, table, family);
    }
    filledAt.current = placed.right ? at : null;
    setClosedRow(null);
    if (placed.right) {
      setRound(rightRow(round, at));
      setFresh(at);
      setWrong(null);
    } else {
      setRound(missRow(round, at));
      // the right tile of the missed row leaves the tray: its product is on the row
      const form = cells.find((c) => c.place === at)?.form;
      const spare = next.tiles.find((t) => t.form === form && t.id !== tileId && !retired.has(t.id));
      if (spare) setRetired((was) => new Set(was).add(spare.id));
      wrongs.current += 1;
      setWrong({ row: at, tile: tileId, n: wrongs.current });
      setFresh(null);
    }
    setFill(next);
    setSlipped(!placed.right);
    setTile(null);
    setRow(null);
  };

  const setDragState = (next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  const dragDown = (event: ReactPointerEvent<HTMLButtonElement>, tileId: number) => {
    if (event.button > 0) return;
    dragged.current = false;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // a pointer that is already gone: the drag simply does not follow it
    }
    setDragState({ tileId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, moving: false, over: null });
  };

  const dragMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (d === null) return;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    const moving = d.moving || Math.hypot(dx, dy) >= DRAG_FROM_PX;
    if (!moving) return;
    setDragState({ ...d, dx, dy, moving, over: openRowAt(event.clientX, event.clientY) });
  };

  const dragUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (d === null) return;
    setDragState(null);
    if (!d.moving) return; // a tap: its click selects the tile as before
    dragged.current = true;
    window.setTimeout(() => (dragged.current = false), 100); // the click, if one follows, comes at once
    const at = openRowAt(event.clientX, event.clientY);
    if (at !== null) place(d.tileId, at);
  };

  const dragCancel = () => {
    if (dragRef.current?.moving) dragged.current = true;
    setDragState(null);
  };

  const tapTile = (tileId: number) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (row !== null) place(tileId, row);
    else setTile(tile === tileId ? null : tileId);
  };

  const tapRow = (at: string) => {
    if (settled(round, at) || fillOf(fill, at) !== 'empty') {
      // a filled or missed row stays closed, and says so in words
      setClosedRow({ label: cells.find((c) => c.place === at)?.label ?? at, missed: round.missed.has(at) });
      setSlipped(false);
      return;
    }
    setClosedRow(null);
    if (tile !== null) place(tile, at);
    else setRow(row === at ? null : at);
  };

  useEffect(() => {
    const filled = filledAt.current;
    filledAt.current = null;
    const list = rowsRef.current;
    if (filled === null || list === null) return;
    const open = Array.from(list.querySelectorAll<HTMLElement>('li[data-state="empty"]'));
    const next = open.find((item) => cells.findIndex((c) => c.place === item.dataset.place) > cells.findIndex((c) => c.place === filled)) ?? open[0];
    if (!next) return;
    // the rows scroll in a box of their own that ends where the tray begins, so the row lands above the tray
    next.scrollIntoView?.({ block: 'nearest' });
  }, [fill, cells]);

  const restart = () => {
    setFill(startFill(cells, random));
    setRound(startRound(cells.map((c) => c.place)));
    setRetired(new Set());
    setTile(null);
    setRow(null);
    setSlipped(false);
    setClosedRow(null);
    setFresh(null);
    setWrong(null);
  };

  const show = () => {
    let next = showTheRest(fill);
    if (!fill.slipWritten && next.slips > fill.slips) {
      next = slipWritten(next);
      void recordFamilyMiss(keep, table, family);
    }
    setFill(next);
    // the rows left were shown, not placed: they are missed
    for (const c of cells) if (!settled(round, c.place)) noteAnswered(held.current, false);
    setRound(cells.reduce((r, c) => missRow(r, c.place), round));
    setTile(null);
    setRow(null);
    setFresh(null);
    setWrong(null);
    setClosedRow(null);
  };

  // "Visualize it" opens the fact of the row just missed (4 × 7 is 4 rows of 7); the picture draws the product, so the note does not
  const look = slipped && wrong && family.picture === 'array' ? factFrom(`${cells.find((c) => c.place === wrong.row)?.label} = ?`) : null;
  // The note sits in the tray while there is one (where he is looking), else above the rows
  const note = slipped ? (
    <>
      <p role="status" data-testid="fill-note" className="text-sf-text text-lg">
        <MarkIcon mark="wrong" /> Not that one. {wrong ? `${cells.find((c) => c.place === wrong.row)?.label} is missed, so it is closed.` : ''} The tile goes back, so try another row.
      </p>
      {look && (
        <div className="flex">
          <VisualizeIt fact={look} className={`${BUTTON} grow`} />
        </div>
      )}
    </>
  ) : (
    closedRow !== null && (
      <p role="status" data-testid="fill-note" className="text-sf-text text-lg">
        {closedRow.label} {closedRow.missed ? 'is missed, so it is closed. It comes back in "Drill the ones I missed".' : 'is filled already.'}
      </p>
    )
  );

  // 'Drill the ones I missed': the rows of the round that were missed, asked alone; Drill itself carries on round after round until none is missed
  if (drilling !== null) {
    return (
      <div data-testid="fill-missed-drill" className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <TableDrill family={family} table={table} keep={keep} only={drilling} facts={facts} earn={earnGiven} sittings={sittings} onDone={onDone} />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-3">
      {/* The rows scroll in a box of their own and the tray is the row below it, so the tray holds the same place from the top of the scroll to its end (mw-g2cslw4.62) */}
      <div data-testid="fill-rows" className="flex flex-col flex-1 min-h-[10rem] gap-3 overflow-y-auto overscroll-contain">
        <p className="text-sf-muted text-sm">Tap a product, then the row it belongs in, or drag it there.</p>

        {score.done && note}

        {score.done && (
          <RoundEnd right={score.right} missed={score.missed.length} countTestId="fill-done" paid={paid} onDrillMissed={() => setDrilling(missedPlaces(round))}>
            <button type="button" onClick={restart} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
              Start again
            </button>
            {onDone && (
              <button type="button" onClick={onDone} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                Done
              </button>
            )}
          </RoundEnd>
        )}

        <ul ref={rowsRef} aria-label={`Fill ${lowerFirst(family.words.table(table))}`} className="flex flex-col gap-2">
          {cells.map(({ place: at, label, form }) => {
            const missed = round.missed.has(at);
            const state = missed ? 'missed' : fillOf(fill, at) === 'filled' ? 'filled' : 'empty';
            const mark = round.right.has(at) ? 'right' : missed ? 'wrong' : undefined;
            const motion = mark === 'wrong' ? wrong?.row === at : fresh === at;
            const lit = row === at || (drag?.moving && drag.over === at);
            return (
              <li key={at} data-testid={`row-${label}`} data-state={state} data-place={at} data-over={drag?.moving && drag.over === at ? 'true' : undefined} {...markAttr(mark)}>
                <button
                  key={mark === 'wrong' ? `wrong-${wrong?.n}` : 'row'}
                  type="button"
                  aria-disabled={state !== 'empty' ? 'true' : undefined}
                  aria-pressed={row === at}
                  onClick={() => tapRow(at)}
                  style={TAP}
                  className={`w-full flex items-center justify-between gap-3 px-4 rounded-xl border text-sf-text active:scale-[0.99] transition-transform ${
                    lit ? 'bg-sf-surface border-sf-primary border-2' : mark ? MARK_ROW[mark] : 'bg-sf-surface border-sf-border'
                  } ${mark && !lit && motion ? MARK_MOTION[mark] : ''}`}
                >
                  <span className="text-lg font-bold">{label}</span>
                  <span className={`text-lg ${mark === 'right' ? 'font-bold' : ''}`}>
                    {mark === 'right' && <MarkIcon mark="right" label="Right: " />}
                    {mark === 'wrong' && (
                      <>
                        <MarkIcon mark="wrong" label="" /> Missed
                      </>
                    )}
                    {state === 'empty' ? ' = ?' : ` = ${form}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {!score.done && (
        <div data-testid="fill-tray" className="shrink-0 flex flex-col gap-2 py-2 bg-sf-surface border-t border-sf-border">
          {note}
          <ul aria-label="Tiles" className="flex flex-wrap gap-2">
            {tray.map((t) => (
              <li key={t.id}>
                <button
                  key={wrong?.tile === t.id ? `wrong-${wrong.n}` : 'tile'}
                  type="button"
                  {...markAttr(wrong?.tile === t.id ? 'wrong' : undefined)}
                  aria-pressed={tile === t.id}
                  onClick={() => tapTile(t.id)}
                  onPointerDown={(event) => dragDown(event, t.id)}
                  onPointerMove={dragMove}
                  onPointerUp={dragUp}
                  onPointerCancel={dragCancel}
                  data-dragging={drag?.moving && drag.tileId === t.id ? 'true' : undefined}
                  style={{
                    ...TAP,
                    minWidth: 'var(--sf-tap-target-size)',
                    touchAction: 'none',
                    ...(drag?.moving && drag.tileId === t.id
                      ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, position: 'relative', zIndex: 20, transition: 'none' }
                      : {}),
                  }}
                  className={`relative px-3 sf-control border text-sf-heading text-xl font-bold active:scale-[0.97] transition-transform ${
                    tile === t.id || (drag?.moving && drag.tileId === t.id)
                      ? 'bg-sf-primary text-sf-primary-text border-sf-primary'
                      : wrong?.tile === t.id
                        ? `${MARK_TILE_WRONG} ${MARK_MOTION.wrong}`
                        : 'bg-sf-surface border-sf-border'
                  }`}
                >
                  {t.form}
                  {wrong?.tile === t.id && <MarkIcon mark="wrong" badge />}
                </button>
              </li>
            ))}
          </ul>
          <div>
            <button type="button" onClick={show} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
              Show me
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
