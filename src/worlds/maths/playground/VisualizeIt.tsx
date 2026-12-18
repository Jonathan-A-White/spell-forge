// src/worlds/maths/playground/VisualizeIt.tsx — "Visualize it" (docs/times-tables-playground.md, "The button"): the quiet button, with a picture of six dots
// before its words, and the playground it opens on a fact. A host places one line, <VisualizeIt fact={...} />, and keeps no state of its own (Math adds the way to look the fact up in its table). The
// playground is drawn into the page's body, not where the button sits: a host's own form would otherwise take the playground's buttons for its own,
// and a tap on Done would send the host's answer. Closing it puts the focus back on the button. It writes nothing and asks nothing.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Playground } from './Playground.tsx';
import type { LookUp } from '../practice-table.ts';
import type { Fact } from './array-board.ts';

/** The words on the button (his own; "See it" is the shorter choice if the word proves hard for him). */
export const VISUALIZE_LABEL = 'Visualize it';

export interface VisualizeItProps {
  /** The fact the picture opens on, as it was asked: 2 × 4 is 2 rows of 4. */
  fact: Fact;
  /** Told each time the playground is opened: a look is help, and Drill counts no right after one as from memory. */
  onOpen?: () => void;
  /** The host's classes for the button's size and place (a growing share of a wrapping row); the quiet surface style is this component's. */
  className?: string;
  /** The way to look the fact up in its table (Math passes it; Drill and Fill do not): the playground closes itself after calling it. */
  onLookUp?: (place: LookUp) => void;
  /** The tables open for him, and the one the fact was asked of: what the lookup chooses among (Playground.tsx). */
  openTables?: readonly number[];
  asked?: number;
}

/** Two rows of three dots, drawn for the eye alone: the words name the button for a screen reader. */
function SixDots() {
  return (
    <svg viewBox="0 0 22 14" width="22" height="14" aria-hidden="true" focusable="false" data-visualize-dots>
      {[3, 11].flatMap((y) => [3, 11, 19].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="currentColor" />))}
    </svg>
  );
}

export function VisualizeIt({ fact, className = '', onOpen, onLookUp, openTables, asked }: VisualizeItProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // the playground has shut itself before it was taken out; the focus is put back where he came from
  useEffect(() => {
    if (wasOpen.current && !open) button.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
        style={{ minHeight: 'var(--sf-tap-target-size)' }}
        className={`inline-flex items-center justify-center gap-2 border border-sf-border bg-sf-surface px-5 font-bold text-sf-text ${className}`}
      >
        <SixDots />
        {VISUALIZE_LABEL}
      </button>
      {open && createPortal(
          <Playground
            fact={fact}
            onClose={() => setOpen(false)}
            asked={asked}
            openTables={openTables}
            onLookUp={
              onLookUp &&
              ((place) => {
                onLookUp(place);
                setOpen(false);
              })
            }
          />,
          document.body,
        )}
    </>
  );
}
