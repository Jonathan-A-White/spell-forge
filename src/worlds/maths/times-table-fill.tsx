// src/worlds/maths/times-table-fill.tsx — Fill one times table (Kestrel, mw-g2cslw4.5): the 13 rows with their products blank and the 13 products laid out as
// shuffled tiles. He taps a tile and then a row (or a row and then a tile): a right tile stays in its row, a wrong one goes back to the tiles. Show fills the
// rest for him, so a child who is stuck is never left stuck. The run is learn-kit/table's (startFill, placeTile, showTheRest, fillScore). Counting is Drill's
// (design decision 4, option A, still to be confirmed by the Governor): a run's first slip writes one uncounted try for the table (recordTableMiss, maths-flow.ts); a clean Fill never counts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { cellName, fillOf, fillScore, placeTile, showTheRest, slipWritten, startFill, type Fill } from 'learn-kit/table';
import { timesTable } from '../../learn/maths';
import { recordTableMiss } from './maths-flow';
import type { MathsKeep } from './maths-store';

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
const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform disabled:opacity-50';

export function TableFill({ table, keep, random = Math.random, onDone }: TableFillProps) {
  const cells = useMemo(() => {
    const grid = timesTable(table);
    return grid.rows.map((row) => ({ place: cellName(grid, row, 0), label: row.label, form: row.cells[0].form }));
  }, [table]);
  const [fill, setFill] = useState<Fill>(() => startFill(cells, random));
  const [tile, setTile] = useState<number | null>(null);
  const [row, setRow] = useState<string | null>(null);
  const [slipped, setSlipped] = useState(false);

  const score = fillScore(fill);

  // The tray is pinned over the bottom of the scroll box, so after a placement the next open row is brought in above it (never under it).
  const trayRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const placedCount = fill.tiles.length;
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const next = listRef.current?.querySelector<HTMLElement>('[data-state="empty"]');
    if (!next || typeof next.scrollIntoView !== 'function') return;
    next.style.scrollMarginBottom = `${trayRef.current?.offsetHeight ?? 0}px`;
    next.scrollIntoView({ block: 'nearest' });
  }, [placedCount]);

  const place = (tileId: number, at: string) => {
    const placed = placeTile(fill, tileId, at);
    if (!placed.changed) return;
    let next = placed.fill;
    if (!placed.right && !fill.slipWritten) {
      next = slipWritten(next);
      void recordTableMiss(keep, table);
    }
    setFill(next);
    setSlipped(!placed.right);
    setTile(null);
    setRow(null);
  };

  const tapTile = (tileId: number) => {
    if (row !== null) place(tileId, row);
    else setTile(tile === tileId ? null : tileId);
  };

  const tapRow = (at: string) => {
    if (fillOf(fill, at) !== 'empty') return;
    if (tile !== null) place(tile, at);
    else setRow(row === at ? null : at);
  };

  const restart = () => {
    setFill(startFill(cells, random));
    setTile(null);
    setRow(null);
    setSlipped(false);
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
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sf-muted text-sm">Tap a product, then the row it belongs in.</p>

      <ul ref={listRef} aria-label={`Fill the ${table} times table`} className="flex flex-col gap-2">
        {cells.map(({ place: at, label, form }) => {
          const state = fillOf(fill, at) === 'filled' ? 'filled' : 'empty';
          return (
            <li key={at} data-testid={`row-${label}`} data-state={state}>
              <button
                type="button"
                disabled={state === 'filled'}
                aria-pressed={row === at}
                onClick={() => tapRow(at)}
                style={TAP}
                className={`w-full flex items-center justify-between gap-3 px-4 rounded-xl border text-sf-text active:scale-[0.99] transition-transform ${
                  row === at ? 'bg-sf-surface border-sf-primary border-2' : 'bg-sf-surface border-sf-border'
                }`}
              >
                <span className="text-lg font-bold">{label}</span>
                <span className="text-lg">{state === 'filled' ? `= ${form}` : '= ?'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {/* The tray comes after the rows in the page and is sticky to the bottom of the scroll box: it stays in view while the rows scroll, and at the end of
          the scroll it sits in its own place below the last row, so no row is ever hidden under it. */}
      <div
        ref={trayRef}
        data-testid="fill-tray"
        className="sticky bottom-0 z-10 -mx-4 px-4 py-2 flex flex-col gap-2 bg-sf-bg border-t border-sf-border"
      >
        {slipped && (
          <p role="status" data-testid="fill-note" className="text-sf-text text-lg">
            Not that one. It goes back with the others, so try another.
          </p>
        )}

        {score.done ? (
          <div className="flex flex-col gap-2 p-3 rounded-xl bg-sf-surface border border-sf-border">
            <p role="status" data-testid="fill-done" className="text-sf-heading text-xl font-bold">
              Every row is filled.
            </p>
            <div className="flex flex-wrap gap-2">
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
        ) : (
          <>
            <ul aria-label="Tiles" className="flex flex-wrap gap-2">
              {fill.tiles.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-pressed={tile === t.id}
                    onClick={() => tapTile(t.id)}
                    style={{ ...TAP, minWidth: 'var(--sf-tap-target-size)' }}
                    className={`px-3 sf-control border text-sf-heading text-xl font-bold active:scale-[0.97] transition-transform ${
                      tile === t.id ? 'bg-sf-primary text-sf-primary-text border-sf-primary' : 'bg-sf-surface border-sf-border'
                    }`}
                  >
                    {t.form}
                  </button>
                </li>
              ))}
            </ul>
            <div>
              <button type="button" onClick={show} style={TAP} className={`${BUTTON} bg-sf-surface border border-sf-border text-sf-text`}>
                Show me
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
