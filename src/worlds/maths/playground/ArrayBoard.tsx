// src/worlds/maths/playground/ArrayBoard.tsx — The array board (docs/times-tables-playground.md, "Moving it"): 144 pegs drawn once and lit by an attribute, a
// pale band under each lit row, the two rulers, the gutter's counts, the grip at the corner, the outline of where he started and the lines after 5 and 10.
// Any touch on the board moves the corner there; the picture is only ever a whole fact. Nothing is made or removed while he drags, no loop runs, and the
// motion is CSS transitions on the named durations (index.css shortens them under less motion).

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { hapticTap } from '../../../core/haptics.ts';
import { DURATION } from '../../../look/motion.ts';
import { LAYOUT, MAX_SIDE, VIEW_HEIGHT, VIEW_WIDTH, gutterCounts, pointToFact, sameFact, type Fact } from './array-board.ts';
import { factName, imageLabel } from './playground-words.ts';

export interface ArrayBoardProps {
  /** The fact the picture shows now. */
  fact: Fact;
  /** The fact the picture was given: it stays on the board as an outline once the picture is another. */
  start: Fact;
  /** Called with a new whole fact, once for each snap, never for a move that stays on the same peg. */
  onChange: (fact: Fact) => void;
  /** Pixels between pegs (boardPitch gives it for a window). */
  pitch?: number;
}

const NUMBERS = Array.from({ length: MAX_SIDE + 1 }, (_, n) => n);
const PEGS = Array.from({ length: MAX_SIDE * MAX_SIDE }, (_, i) => ({ row: Math.floor(i / MAX_SIDE) + 1, col: (i % MAX_SIDE) + 1 }));
const ROW_NUMBERS = NUMBERS.slice(1);

/** What each arrow key does to the fact: a row more or fewer, a peg more or fewer in each row. */
const KEY_STEPS: Record<string, Fact> = {
  ArrowDown: { rows: 1, cols: 0 },
  ArrowUp: { rows: -1, cols: 0 },
  ArrowRight: { rows: 0, cols: 1 },
  ArrowLeft: { rows: 0, cols: -1 },
};

const GRIP_R = 0.3;
const GRIP_HELD_R = 0.42;

const colorOf = (name: string): string => `var(--sf-color-${name})`;
/** Where a ruler's number n stands along its ruler, in units: 0 sits in the corner cell, n at the middle of the nth peg. */
const along = (n: number, edge: number): number => (n === 0 ? edge / 2 : edge + n - 0.5);

/**
 * Text is laid out at a whole-pixel size and scaled down into the board's units. A font size of 0.5 straight in the viewBox's units makes the browser measure
 * the text at half a pixel (its advances rounded), so a centred or right-hand anchor was worked out from the wrong width: the top ruler stood left of its
 * column and the digits at the edges were cut. placed() scales the TEXT_PX-pixel text to the size in units (half a peg by default).
 */
const TEXT_PX = 16;
const placed = (x: number, y: number, size = 0.5): string => `translate(${x} ${y}) scale(${size / TEXT_PX})`;

const quick: CSSProperties = { transitionProperty: 'fill, stroke, opacity', transitionDuration: `${DURATION.quick}ms` };
const instant: CSSProperties = { transitionProperty: 'transform', transitionDuration: `${DURATION.instant}ms` };

export function ArrayBoard({ fact, start, onChange, pitch = 24 }: ArrayBoardProps) {
  const gradient = `array-board-dot-${useId().replace(/\W/g, '')}`;
  const shown = useRef<Fact>(fact);
  const finger = useRef<number | null>(null);
  const [held, setHeld] = useState(false);
  // the fact the finger has made so far: it starts each drag as what the parent shows, and is the last snap however slowly the parent follows

  const counts = gutterCounts(fact);
  const moved = !sameFact(fact, start);

  const read = (event: ReactPointerEvent<SVGSVGElement>, give?: number): Fact => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = rect.width > 0 ? rect.width / VIEW_WIDTH : pitch;
    return pointToFact({ x: event.clientX - rect.left, y: event.clientY - rect.top }, px, shown.current, give);
  };

  const snap = (next: Fact) => {
    if (sameFact(next, shown.current)) return;
    shown.current = next;
    hapticTap();
    onChange(next);
  };

  const end = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    setHeld(false);
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // a pointer that is already gone has nothing to release
    }
  };

  const lifted = (event: ReactPointerEvent<SVGSVGElement>) => {
    // the first finger down holds the corner until it lifts; any other is ignored
    if (finger.current !== null) return;
    finger.current = event.pointerId;
    shown.current = fact;
    setHeld(true);
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // a pointer that cannot be captured still drags where the phone sends its moves
    }
    snap(read(event, 0));
  };

  const dragged = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (finger.current !== event.pointerId) return;
    snap(read(event));
  };

  // The keyboard route: Up and Down unlight and light a row, Left and Right take away and add a peg to each row (the label then names the rows lit).
  const keyed = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    const step = KEY_STEPS[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const next = { rows: Math.min(MAX_SIDE, Math.max(0, fact.rows + step.rows)), cols: Math.min(MAX_SIDE, Math.max(0, fact.cols + step.cols)) };
    shown.current = fact;
    snap(next);
  };

  return (
    <svg
      role="img"
      aria-label={imageLabel(fact)}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
      tabIndex={0}
      onKeyDown={keyed}
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      width={VIEW_WIDTH * pitch}
      height={VIEW_HEIGHT * pitch}
      data-held={held}
      style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', maxWidth: '100%', height: 'auto', display: 'block' }}
      onPointerDown={lifted}
      onPointerMove={dragged}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(event) => event.preventDefault()}
    >
      <defs>
        <radialGradient id={gradient} cx="38%" cy="34%" r="70%">
          <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${colorOf('primary')} 65%, white)` }} />
          <stop offset="1" style={{ stopColor: colorOf('primary') }} />
        </radialGradient>
      </defs>

      {/* the group of each lit row; with no rows the first one is a dashed, empty row where a first would go */}
      {ROW_NUMBERS.map((row) => (
        <rect
          key={row}
          data-band={row}
          data-on={row <= fact.rows}
          data-empty={fact.cols === 0}
          visibility={row <= fact.rows ? 'visible' : 'hidden'}
          x={LAYOUT.left}
          y={LAYOUT.top + row - 1 + 0.08}
          width={Math.max(fact.cols, 1)}
          height={0.84}
          rx={0.42}
          strokeDasharray={fact.cols === 0 ? '0.15 0.15' : undefined}
          strokeWidth={0.05}
          style={{ ...quick, fill: fact.cols === 0 ? 'none' : colorOf('surface-active'), stroke: fact.cols === 0 ? colorOf('border-strong') : 'none', opacity: 0.55 }}
        />
      ))}
      <rect
        data-ghost
        data-on={fact.rows === 0 && fact.cols > 0}
        visibility={fact.rows === 0 && fact.cols > 0 ? 'visible' : 'hidden'}
        x={LAYOUT.left}
        y={LAYOUT.top + 0.08}
        width={Math.max(fact.cols, 1)}
        height={0.84}
        rx={0.42}
        strokeDasharray="0.15 0.15"
        strokeWidth={0.05}
        style={{ fill: 'none', stroke: colorOf('border-strong') }}
      />

      {/* the faint lines after the fifth and the tenth peg, both ways: 7 is seen as 5 and 2 */}
      {[5, 10].map((n) => (
        <line key={`v${n}`} data-five-line="col" x1={LAYOUT.left + n} x2={LAYOUT.left + n} y1={LAYOUT.top} y2={LAYOUT.top + MAX_SIDE} strokeWidth={0.04} style={{ stroke: colorOf('border') }} />
      ))}
      {[5, 10].map((n) => (
        <line key={`h${n}`} data-five-line="row" y1={LAYOUT.top + n} y2={LAYOUT.top + n} x1={LAYOUT.left} x2={LAYOUT.left + MAX_SIDE} strokeWidth={0.04} style={{ stroke: colorOf('border') }} />
      ))}

      {/* where he started, once the picture is another fact */}
      <rect
        data-outline
        data-on={moved}
        visibility={moved ? 'visible' : 'hidden'}
        x={LAYOUT.left}
        y={LAYOUT.top}
        width={start.cols}
        height={start.rows}
        rx={0.2}
        strokeDasharray="0.2 0.15"
        strokeWidth={0.06}
        style={{ fill: 'none', stroke: colorOf('text-muted') }}
      />

      {/* the 144 pegs, drawn once: a ring, or a dot when lit */}
      {PEGS.map(({ row, col }) => {
        const on = row <= fact.rows && col <= fact.cols;
        return (
          <circle
            key={`${row}-${col}`}
            data-peg
            data-row={row}
            data-col={col}
            data-lit={on}
            cx={LAYOUT.left + col - 0.5}
            cy={LAYOUT.top + row - 0.5}
            r={on ? 0.36 : 0.2}
            strokeWidth={0.04}
            style={{ ...quick, fill: on ? `url(#${gradient})` : 'none', stroke: on ? 'none' : colorOf('border-strong') }}
          />
        );
      })}

      {/* the name of where he started, drawn after the pegs so that no peg covers it, with a halo of the board's own colour to be read over a lit one */}
      <text
        data-outline-name
        visibility={moved ? 'visible' : 'hidden'}
        transform={placed(LAYOUT.left + Math.max(start.cols, 1) - 0.15, LAYOUT.top + Math.max(start.rows, 1) - 0.2, 0.42)}
        textAnchor="end"
        fontSize={TEXT_PX}
        strokeWidth={5}
        strokeLinejoin="round"
        paintOrder="stroke"
        style={{ fill: colorOf('text-secondary'), stroke: colorOf('surface') }}
      >
        {factName(start)}
      </text>

      {/* the rulers: how many in a row along the top, how many rows down the left; the present number is bold in its colour */}
      {NUMBERS.map((n) => (
        <text
          key={`top${n}`}
          data-ruler="top"
          data-on={n === fact.cols}
          transform={placed(along(n, LAYOUT.left), LAYOUT.top / 2)}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={TEXT_PX}
          fontWeight={n === fact.cols ? 800 : 400}
          style={{ fill: n === fact.cols ? colorOf('primary') : colorOf('text-muted') }}
        >
          {n}
        </text>
      ))}
      {NUMBERS.map((n) => (
        <text
          key={`left${n}`}
          data-ruler="left"
          data-on={n === fact.rows}
          transform={placed(LAYOUT.left / 2, along(n, LAYOUT.top))}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={TEXT_PX}
          fontWeight={n === fact.rows ? 800 : 400}
          style={{ fill: n === fact.rows ? colorOf('secondary') : colorOf('text-muted') }}
        >
          {n}
        </text>
      ))}

      {/* the gutter: the count so far at each lit row; the last one is the product */}
      {ROW_NUMBERS.map((row) => {
        const on = row <= fact.rows;
        const last = row === fact.rows;
        return (
          <text
            key={`gutter${row}`}
            data-gutter={row}
            data-on={on}
            visibility={on ? 'visible' : 'hidden'}
            transform={placed(LAYOUT.left + MAX_SIDE + 0.3, LAYOUT.top + row - 0.5)}
            dominantBaseline="central"
            fontSize={TEXT_PX}
            fontWeight={last ? 800 : 400}
            style={{ fill: last ? colorOf('text-heading') : colorOf('text-secondary') }}
          >
            {counts[row - 1] ?? 0}
          </text>
        );
      })}

      {/* the grip: only a sign of where to pull, the whole board takes the touch */}
      <g data-grip style={{ ...instant, transform: `translate(${LAYOUT.left + fact.cols}px, ${LAYOUT.top + fact.rows}px)` }}>
        <circle r={held ? GRIP_HELD_R : GRIP_R} strokeWidth={0.06} style={{ fill: colorOf('surface'), stroke: colorOf('secondary') }} />
      </g>
    </svg>
  );
}
