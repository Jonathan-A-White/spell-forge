// src/worlds/maths/playground/Playground.tsx — The times-table playground (docs/times-tables-playground.md, "The playground"): a modal <dialog> holding
// the fact, the words, the array board, the steppers, Turn it, Hear it and Done. The host mounts it to open it and unmounts it when onClose is called.
// It writes nothing, asks no network and reports no screen: it is a picture he moves, not a place the tutor is told about.
// The arrival on opening is CSS alone: transition delays by row, in a <style> that is there only while the arrival lasts; under less motion
// (the phone's setting or the app's own) the screen starts at rest and carries no delay at all.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { sayWord } from '../../../audio/speech.ts';
import { DURATION, reducedMotion } from '../../../look/motion.ts';
import { lookupFor, lookupLabel, type LookUp } from '../practice-table.ts';
import { say } from '../times-tables-list.ts';
import { ArrayBoard } from './ArrayBoard.tsx';
import { MAX_SIDE, boardPitch, productOf, sameFact, turn, type Fact } from './array-board.ts';
import { factName, factSentence, pictureWords } from './playground-words.ts';

export interface PlaygroundProps {
  /** The fact the picture opens on (a × b is a rows of b). It is the outline the board keeps once he makes another. */
  fact: Fact;
  /** Called once when he asks to leave (Done, Go back, Escape or the phone's Back); the host takes the playground away. */
  onClose: () => void;
  /** Says a line. The one speech engine's when absent, as TimesTables takes it. */
  speak?: (text: string) => Promise<void>;
  /** The words on the primary button at the foot. */
  doneLabel?: string;
  /**
   * A way to look the fact up: "Find it in the x4 table", on the table of the fact the picture shows now (practice-table.ts lookupFor). The host takes him there; no such
   * button when it is absent (Drill and Fill: he is in the table already) or when no table of the picture is open.
   */
  onLookUp?: (place: LookUp) => void;
  /** The tables that are open for him, which the lookup chooses among. */
  openTables?: readonly number[];
  /** The table the fact was asked of, first choice for the lookup while that number is still in the picture. */
  asked?: number;
}

type Arrival = 'before' | 'arriving' | 'done';

/** The longest words a picture with dots in it can have, and the longest of empty rows: fewer letters, but drawn wider in some faces. */
const WIDEST_WORDS = pictureWords({ rows: MAX_SIDE, cols: MAX_SIDE });
const WIDEST_EMPTY_WORDS = pictureWords({ rows: MAX_SIDE, cols: 0 });

/** How wide the longest fact the board can show, '12 × 12 = 144', is in its own type sizes: measured 7.94 in the bold system face, 9.07 in OpenDyslexic. */
const WIDEST_FACT_EM = { plain: 8.2, openDyslexic: 9.3 };
/** How many letters that fact has, each of which also takes the letter spacing of the settings. */
const WIDEST_FACT_LETTERS = 13;

/**
 * The fact line's type: 48 px, or smaller where the longest fact would not be one line between the window's 1rem margins. It hangs on the window and the
 * settings only, never on the fact, so nothing moves or changes size under his finger. The em in it is the column's, whose letter spacing the line has.
 * The box stays 48 px high whatever the type.
 */
function factType(): CSSProperties {
  const face = document.documentElement.style.getPropertyValue('--sf-font-family');
  const widest = face.includes('OpenDyslexic') ? WIDEST_FACT_EM.openDyslexic : WIDEST_FACT_EM.plain;
  return { fontSize: `min(3rem, calc((100vw - 2rem - ${WIDEST_FACT_LETTERS} * var(--sf-letter-spacing, 0em)) / ${widest}))`, lineHeight: '3rem' };
}

const TAP: CSSProperties = { minHeight: 'var(--sf-tap-target-size)', minWidth: 'var(--sf-tap-target-size)' };
const QUIET = 'px-4 rounded-xl border border-sf-border bg-sf-surface text-sf-text font-medium disabled:opacity-40';
const SIDES = Array.from({ length: MAX_SIDE }, (_, i) => i + 1);

/** What is left under 'Done': the phone's bar inset, or its safe area, and never less than 1rem. */
const UNDER_DONE = 'max(1rem, var(--sf-bar-inset, max(env(safe-area-inset-bottom), 48px)))';
const DONE: CSSProperties = { minHeight: 'max(52px, var(--sf-tap-target-size))' };

/** The gap between one row's arrival and the next, so that 12 rows and then the product are in no longer than `second`. */
const ARRIVAL_STEP = Math.floor((DURATION.second - DURATION.quick) / (MAX_SIDE + 1));

/** The arrival's whole CSS: the screen rises, then each row of dots, its band and its count arrive one after the other, then the product. */
function arrivalCss(): string {
  const rows = SIDES.map((n) => {
    const where = ['[data-row="N"]', '[data-band="N"]', '[data-gutter="N"]'].map((part) => `dialog[data-arrival="arriving"] ${part.replace('N', String(n))}`);
    return `${where.join(', ')} { transition-delay: ${n * ARRIVAL_STEP}ms; }`;
  });
  const fade = `[data-arrival] [data-gutter], [data-arrival] [data-product] { transition-property: opacity; transition-duration: ${DURATION.quick}ms; }`;
  const product = `dialog[data-arrival="arriving"] [data-product] { transition-delay: ${(MAX_SIDE + 1) * ARRIVAL_STEP}ms; }`;
  const rise = `dialog[data-arrival] { transition-property: opacity, transform; transition-duration: ${DURATION.base}ms; }`;
  const unseen = 'dialog[data-arrival="before"] { opacity: 0; transform: translateY(1.5rem); }';
  const hidden =
    '[data-arrival="before"] [data-peg][data-lit="true"], [data-arrival="before"] [data-band][data-on="true"], [data-arrival="before"] [data-gutter][data-on="true"], [data-arrival="before"] [data-product] { opacity: 0 !important; }';
  return [rise, fade, unseen, hidden, ...rows, product].join('\n');
}

export function Playground({ fact: given, onClose, speak, doneLabel = 'Done', onLookUp, openTables = [], asked: askedTable }: PlaygroundProps) {
  const [fact, setFact] = useState<Fact>(given);
  const [resting, setResting] = useState<Fact>(given);
  const [turned, setTurned] = useState(false);
  const [pitch, setPitch] = useState(() => boardPitch(window.innerWidth, window.innerHeight));
  const [arrival, setArrival] = useState<Arrival>(() => (reducedMotion() ? 'done' : 'before'));
  const dialog = useRef<HTMLDialogElement>(null);
  const asked = useRef(false);
  const leaving = useRef(false);

  // the modal opens with the page underneath inert, and is shut again before it is taken out, so the focus goes back to what opened it
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return undefined;
    asked.current = false;
    leaving.current = false;
    if (!el.open) {
      if (typeof el.showModal === 'function') el.showModal();
      else el.setAttribute('open', '');
    }
    return () => {
      leaving.current = true;
      if (el.open) el.close();
    };
  }, []);

  // the rows arrive: the screen is drawn unseen, read once so the browser has that style, then let through, each row after the one above, and at
  // rest after a second at most
  useEffect(() => {
    if (arrival === 'done') return undefined;
    const timer = setTimeout(
      () => {
        void dialog.current?.offsetWidth;
        setArrival(arrival === 'before' ? 'arriving' : 'done');
      },
      arrival === 'before' ? 0 : DURATION.second,
    );
    return () => clearTimeout(timer);
  }, [arrival]);

  useEffect(() => {
    const onResize = () => setPitch(boardPitch(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const close = () => {
    if (asked.current || leaving.current) return;
    asked.current = true;
    onClose();
  };

  const sayIt = speak ?? ((text: string) => sayWord(text, 'en'));
  const hear = () => {
    void Promise.resolve(sayIt(say(factName(fact), String(productOf(fact))))).catch(() => undefined);
  };

  /** The picture is another fact by a stepper: it is at rest at once. */
  const set = (next: Fact) => {
    setFact(next);
    setResting(next);
    setTurned(false);
  };
  const stepRows = (by: number) => set({ ...fact, rows: fact.rows + by });
  const stepCols = (by: number) => set({ ...fact, cols: fact.cols + by });

  const lookup = onLookUp ? lookupFor(fact, openTables, askedTable) : null;
  const words = pictureWords(fact, { turned });
  const restingWords = pictureWords(resting, { turned: turned && sameFact(resting, fact) });

  return (
    <dialog
      ref={dialog}
      role="dialog"
      aria-label={`Playground: ${factName(given)}`}
      data-playground
      data-arrival={arrival}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-sf-bg p-0 text-sf-text"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClose={close}
      onPointerDownCapture={() => setArrival('done')}
      // a control the focus moves to is scrolled clear of 'Done', not left behind it
      style={{ scrollPaddingBottom: `calc(${DONE.minHeight} + ${UNDER_DONE})` }}
    >
      {arrival !== 'done' && <style>{arrivalCss()}</style>}
      <div
        className="mx-auto flex min-h-full max-w-lg flex-col gap-3 px-4 [@media(max-height:800px)]:gap-2"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 1rem)' }}
      >
        <div className="flex items-center gap-2">
          <button onClick={close} className="sf-tap-both -ml-3 rounded-lg px-3 text-sf-muted hover:text-sf-secondary" aria-label="Go back">
            &larr;
          </button>
          <h1 className="flex-1 text-xl font-bold text-sf-heading">Playground</h1>
          <button onClick={hear} style={TAP} className="rounded-lg px-3 text-sf-secondary" aria-label="Hear it">
            &#9834;
          </button>
        </div>

        <button onClick={hear} data-testid="playground-fact" className="text-center font-bold whitespace-nowrap" style={{ background: 'none', border: 0, ...factType() }}>
          <span style={{ color: 'var(--sf-color-secondary)' }}>{fact.rows}</span>
          {' × '}
          <span style={{ color: 'var(--sf-color-primary)' }}>{fact.cols}</span>
          {' = '}
          <span data-product style={{ color: 'var(--sf-color-text-heading)' }}>
            {productOf(fact)}
          </span>
        </button>
        {/* as high as the taller of the two widest sentences, unseen in the same place, so that large or wide letters that wrap one do not move the board */}
        <p
          data-widest={WIDEST_WORDS}
          data-widest-empty={WIDEST_EMPTY_WORDS}
          className="grid text-center text-lg text-sf-text before:invisible before:content-[attr(data-widest)] before:[grid-area:1/1] after:invisible after:content-[attr(data-widest-empty)] after:[grid-area:1/1]"
        >
          <span data-testid="playground-words" className="[grid-area:1/1]">
            {words}
          </span>
        </p>
        <p role="status" className="sr-only">
          {factSentence(resting)}. {restingWords}
        </p>

        <div className="flex justify-center" onPointerUp={() => setResting(fact)} onPointerCancel={() => setResting(fact)}>
          <ArrayBoard
            fact={fact}
            start={given}
            pitch={pitch}
            onChange={(next) => {
              setFact(next);
              setTurned(false);
            }}
          />
        </div>

        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
          <Stepper name="Rows" value={fact.rows} more="One more row" fewer="One row fewer" onMore={() => stepRows(1)} onFewer={() => stepRows(-1)} />
          <Stepper name="In a row" value={fact.cols} more="One more in each row" fewer="One fewer in each row" onMore={() => stepCols(1)} onFewer={() => stepCols(-1)} />
        </div>

        {/* one row, never two: the lookup's words wrap inside their button on a narrow window, so the row stays one button high and the screen fits */}
        <div className="flex justify-center gap-2">
          <button
            style={TAP}
            className={`${QUIET} shrink-0`}
            onClick={() => {
              setFact(turn(fact));
              setResting(turn(fact));
              setTurned(true);
            }}
          >
            Turn it
          </button>
          {onLookUp && lookup && (
            <button style={TAP} className={`${QUIET} min-w-0 leading-tight`} onClick={() => onLookUp(lookup)}>
              {lookupLabel(lookup.table)}
            </button>
          )}
        </div>

        {/* 'Done' is always in the window: where large letters and targets make the screen taller than the phone, the rest scrolls behind it. Its ground
            is the page's and reaches the window's edge, so nothing shows under it. */}
        <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col bg-sf-bg px-4" style={{ paddingBottom: UNDER_DONE }}>
          <button onClick={close} style={DONE} className="rounded-xl bg-sf-primary px-4 font-bold text-sf-primary-text">
            {doneLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

interface StepperProps {
  name: string;
  value: number;
  more: string;
  fewer: string;
  onMore: () => void;
  onFewer: () => void;
}

/** One number with a minus and a plus under its name (so that both steppers share a row at 360 wide): everything a drag does, for a child who cannot drag. Stops at 0 and at 12. */
function Stepper({ name, value, more, fewer, onMore, onFewer }: StepperProps) {
  return (
    <div role="group" aria-label={name} className="flex flex-col items-center gap-0.5">
      <span className="text-sm text-sf-muted">{name}</span>
      <div className="flex items-center gap-2">
        <button style={TAP} className={QUIET} aria-label={fewer} disabled={value <= 0} onClick={onFewer}>
          &minus;
        </button>
        <span data-testid="stepper-value" className="min-w-[2ch] text-center text-lg font-bold text-sf-heading">
          {value}
        </span>
        <button style={TAP} className={QUIET} aria-label={more} disabled={value >= MAX_SIDE} onClick={onMore}>
          +
        </button>
      </div>
    </div>
  );
}
