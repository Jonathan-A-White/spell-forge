// src/worlds/maths/times-table-fill.tsx — Fill one times table (Kestrel, mw-g2cslw4.5): the 13 rows with their products blank and the 13 products laid out as
// shuffled tiles. He taps a tile and then a row (or a row and then a tile): a right tile stays in its row; a wrong one goes back to the tiles and marks that row Missed
// for the round (mw-g2cslw4.25): it shows its right product and takes no more tries. Show fills the rest for him (those rows are missed too), so a child who is stuck is never
// left stuck. When every row is right or missed the round ends with the count ('9 right, 3 missed') and 'Drill the ones I missed (3)', which runs a Drill of only those rows
// (TableDrill's `only`) again and again until none is missed; a round with nothing missed says 'All done!' (the round is table-round.ts). The run is learn-kit/table's (startFill, placeTile, showTheRest, fillScore). Counting is Drill's
// (design decision 4, option A, still to be confirmed by the Governor): a run's first slip writes one uncounted try for the table (recordTableMiss, maths-flow.ts); a clean Fill never counts.
// The tray (the tiles and Show me) is a bar pinned to the bottom of the Shell's scroll box while tiles remain (mw-g2cslw4.22): it follows the rows in the page, because
// `position: sticky; bottom: 0` pins only what would otherwise sit below the fold, so a tile and its open row are in view together and the end of the list sits above it.
// Right and wrong are marked by colour and a symbol on the row and the tile, not only by the note (mw-g2cslw4.24; table-marks.tsx, shared with Drill): a row placed rightly turns green
// with a tick (a flash, then a light green that stays), a wrong placement marks the row and the tile red with a cross and shakes them, until the next placement.
// After a right placement the next open row is scrolled into view clear of the tray (a scroll margin the height of the tray).
// A tile can also be dragged (mw-g2cslw4.23): pointer events on the tile (touch-action none, so a finger drags it rather than scrolling), the open row under the finger is
// lit while it moves, and a drop on a row runs the same placement as tile-then-row (right fills it, wrong counts as a tap does); a drop on no row returns the tile.
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { cellName, fillOf, fillScore, placeTile, showTheRest, slipWritten, startFill, type Fill } from 'learn-kit/table';
import { timesTable } from '../../learn/maths';
import { recordTableMiss } from './maths-flow';
import type { MathsKeep } from './maths-store';
import { MARK_MOTION, MARK_ROW, MARK_TILE_WRONG, markAttr } from './table-mark-looks';
import { MarkIcon } from './table-marks';
import { missRow, missedInFill, roundEnd } from './table-round';
import { TableDrill } from './times-table-drill';

export interface TableFillProps {
  table: number;
  /** The child's keep: where a run's first slip is written. */
  keep: MathsKeep;
  /** Shuffles the tiles: Math.random when absent (a test gives its own). */
  random?: () => number;
  /** Leave Fill (the list of tables again). */
  onDone?: () => void;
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

export function TableFill({ table, keep, random = Math.random, onDone }: TableFillProps) {
  const cells = useMemo(() => {
    const grid = timesTable(table);
    return grid.rows.map((row) => ({ place: cellName(grid, row, 0), label: row.label, form: row.cells[0].form }));
  }, [table]);
  const [fill, setFill] = useState<Fill>(() => startFill(cells, random));
  const [tile, setTile] = useState<number | null>(null);
  const [row, setRow] = useState<string | null>(null);
  const [slipped, setSlipped] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The rows the child placed rightly (a row Show me fills is not one of them), and the one just placed, which flashes. */
  const [rights, setRights] = useState<ReadonlySet<string>>(new Set());
  const [fresh, setFresh] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Wrong | null>(null);
  /** The places of the rows a Drill of the missed ones asks: set when he taps 'Drill the ones I missed'. */
  const [drillRows, setDrillRows] = useState<readonly string[] | null>(null);
  const wrongs = useRef(0);
  const dragRef = useRef<Drag | null>(null);
  /** Set when a press ended as a drag, so the click that follows it is not also taken as a tap. */
  const dragged = useRef(false);
  const rowsRef = useRef<HTMLUListElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  /** The row just filled rightly, while the next open one is still to be scrolled to. */
  const filledAt = useRef<string | null>(null);

  const score = fillScore(fill);
  const missed = missedInFill(fill);
  const end = roundEnd(cells.length, missed.length);

  const place = (tileId: number, at: string) => {
    const placed = placeTile(fill, tileId, at);
    if (!placed.changed) return;
    let next = placed.fill;
    if (!placed.right) {
      next = missRow(next, at); // the row is closed for the round: it shows its product and takes no second tile
      if (!fill.slipWritten) {
        next = slipWritten(next);
        void recordTableMiss(keep, table);
      }
    }
    filledAt.current = placed.right ? at : null;
    if (placed.right) {
      setRights((was) => new Set(was).add(at));
      setFresh(at);
      setWrong(null);
    } else {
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
    if (fillOf(fill, at) !== 'empty') return;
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
    // the rows keep the tray's height clear below them, so the row lands above the tray, not under it
    next.style.scrollMarginBottom = `${trayRef.current?.offsetHeight ?? 0}px`;
    next.scrollIntoView?.({ block: 'nearest' });
  }, [fill, cells]);

  const restart = () => {
    setFill(startFill(cells, random));
    setTile(null);
    setRow(null);
    setSlipped(false);
    setRights(new Set());
    setFresh(null);
    setWrong(null);
    setDrillRows(null);
  };

  const show = () => {
    let next = showTheRest(fill);
    if (!fill.slipWritten && next.slips > fill.slips) {
      next = slipWritten(next);
      void recordTableMiss(keep, table);
    }
    setFill(next);
    setTile(null);
    setRow(null);
    setFresh(null);
    setWrong(null);
  };

  const missLabel = cells.find((c) => c.place === wrong?.row)?.label ?? 'That row';
  // The note sits in the tray while there is one (where he is looking), else above the rows
  const note = slipped && (
    <p role="status" data-testid="fill-note" className="text-sf-text text-lg">
      <MarkIcon mark="wrong" /> Not that one. {missLabel} is missed for this round, so it is closed. The tile goes back with the others.
    </p>
  );

  if (drillRows !== null) return <TableDrill table={table} keep={keep} only={drillRows} onDone={onDone} />;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sf-muted text-sm">Tap a product, then the row it belongs in, or drag it there.</p>

      {score.done && note}

      {score.done && (
        <div className="flex flex-col gap-2 p-3 rounded-xl bg-sf-surface border border-sf-border">
          <p role="status" data-testid="fill-done" className="text-sf-heading text-xl font-bold">
            <span data-testid="fill-round-end">{end.line}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {end.again !== null && (
              <button type="button" onClick={() => setDrillRows(missed)} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
                {end.again}
              </button>
            )}
            <button type="button" onClick={restart} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
              Start again
            </button>
            {onDone && (
              <button type="button" onClick={onDone} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                Done
              </button>
            )}
          </div>
        </div>
      )}

      <ul ref={rowsRef} aria-label={`Fill the ${table} times table`} className="flex flex-col gap-2">
        {cells.map(({ place: at, label, form }) => {
          const filled = fillOf(fill, at) === 'filled';
          // a filled row is right when he placed it, and missed otherwise (a wrong tile closed it, or Show me filled it)
          const state = !filled ? 'empty' : rights.has(at) ? 'filled' : 'missed';
          const mark = state === 'filled' ? 'right' : state === 'missed' ? 'wrong' : undefined;
          const lit = row === at || (drag?.moving && drag.over === at);
          return (
            <li key={at} data-testid={`row-${label}`} data-state={state} data-place={at} data-over={drag?.moving && drag.over === at ? 'true' : undefined} {...markAttr(mark)}>
              <button
                key={mark === 'wrong' ? `wrong-${wrong?.n}` : 'row'}
                type="button"
                disabled={state !== 'empty'}
                aria-pressed={row === at}
                onClick={() => tapRow(at)}
                style={TAP}
                className={`w-full flex items-center justify-between gap-3 px-4 rounded-xl border text-sf-text active:scale-[0.99] transition-transform ${
                  lit ? 'bg-sf-surface border-sf-primary border-2' : mark ? MARK_ROW[mark] : 'bg-sf-surface border-sf-border'
                } ${mark && !lit && (mark === 'wrong' ? wrong?.row === at : fresh === at) ? MARK_MOTION[mark] : ''}`}
              >
                <span className="text-lg font-bold">{label}</span>
                <span className={`text-lg ${mark === 'right' ? 'font-bold' : ''}`}>
                  {mark === 'right' && <MarkIcon mark="right" label="Right: " />}
                  {mark === 'wrong' && <MarkIcon mark="wrong" label="Missed: " />}
                  {state === 'empty' ? ' = ?' : ` = ${form}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {!score.done && (
        <div
          ref={trayRef}
          data-testid="fill-tray"
          className="sticky bottom-0 z-10 flex flex-col gap-2 py-2 bg-sf-surface border-t border-sf-border"
        >
          {note}
          <ul aria-label="Tiles" className="flex flex-wrap gap-2">
            {fill.tiles.map((t) => (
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
