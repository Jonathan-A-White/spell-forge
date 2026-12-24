// src/worlds/maths/learn-do-card.tsx — The Do card (docs/make-it-stick.md, "The screens", 3 and 4, and decision 10; mw-r3lxnc9.10): one fact and a pad of ten digits, tapped only. In `ask` the
// answer is hidden and the phone checks: a right one has a tick and its line, and the card moves on when the line is over (never
// sooner than a second) or at a tap; a miss, or "Show me" on an empty box, only says so to whoever draws it. In `mend` the fact is in sight and he taps it in; a wrong digit clears the box. It writes
// nothing and pays nothing. Its words are learn-do-words.ts's.
import { useEffect, useRef, useState } from 'react';
import type { RoundsFamily } from '../../learn/table-family';
import { DURATION } from '../../look/motion';
import { SayAgainButton } from '../../features/tutor/pictures';
import { swallowTaps } from '../../shell/tap-guard';
import { ANSWER_LABEL, CHECK_LABEL, PAD_LABEL, SHOW_ME_LABEL, TAP_IT_IN, UNDO_LABEL, askLine, mendFact, mendSaid, yesLine } from './learn-do-words.ts';

export interface LearnDoCardProps {
  family: RoundsFamily;
  table: number;
  row: number;
  mode: 'ask' | 'mend';
  /** A fact he already knows: after a right answer only "Yes." is said. */
  known: boolean;
  /** Drawn and said after a right answer, in place of the card's own line ('Still there!'). */
  yes?: string;
  /** Says a line out loud, and resolves when it is over. */
  speak: (text: string) => Promise<void>;
  /** Called once: true for the right answer, false (only in `ask`) for a miss or "Show me". */
  onDone: (right: boolean) => void;
  /** Called as a right answer in `ask` is checked, before the card moves on: whoever takes the card away before `onDone` reports the answer itself. */
  onRight?: () => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
/** More digits than any answer has, and the same for every fact, so that the box's length says nothing. */
const MOST_DIGITS = 4;

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const TILE = { minHeight: 'var(--sf-tap-target-size)', minWidth: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'sf-control font-bold bg-sf-surface border border-sf-border text-sf-text active:scale-[0.97] transition-transform disabled:opacity-50';
/** The fact stays on one line beside the speaker, however long: this much of the window's width in vw, shared among its letters. */
const LINE_VW = 95;

/** Five tiles to a row where they fit, fewer where a large tap target does not let them. */
const PAD_COLUMNS = { gridTemplateColumns: 'repeat(auto-fit, minmax(max(var(--sf-tap-target-size), calc(20% - 0.5rem)), 1fr))' } as const;

/** One card of one fact. Another fact, or the other mode, in the same place is a new card, with an empty box. */
export function LearnDoCard(props: LearnDoCardProps) {
  return <DoCard key={`${props.family.id}/${props.table}/${props.row}/${props.mode}`} {...props} />;
}

function DoCard({ family, table, row, mode, known, yes: ownYes, speak, onDone, onRight }: LearnDoCardProps) {
  const [value, setValue] = useState('');
  const [right, setRight] = useState(false);
  const over = useRef(false);
  const gone = useRef(false);
  const calls = useRef({ say: speak, done: onDone });
  const answer = String(family.fact(table, row).answer);
  const asking = mode === 'ask';
  const line = asking ? askLine(family, table, row) : { shown: mendFact(family, table, row), said: mendSaid(family, table, row) };
  const yes = ownYes ?? yesLine(family, table, row, known);
  const first = useRef(line.said);

  useEffect(() => {
    calls.current = { say: speak, done: onDone };
  }, [speak, onDone]);

  // the card says itself once as it comes; a card taken away never moves on
  useEffect(() => {
    gone.current = false;
    void calls.current.say(first.current);
    return () => {
      gone.current = true;
    };
  }, []);

  const finish = (result: boolean) => {
    if (over.current || gone.current) return;
    over.current = true;
    // the second tap of a double tap must not reach what comes next (tap-guard.ts)
    swallowTaps();
    calls.current.done(result);
  };

  const digit = (tile: string) => {
    // once it is right every tap, this one too, moves on (the card's own onClick)
    if (right || over.current) return;
    if (asking) {
      setValue((v) => (v.length < MOST_DIGITS ? v + tile : v));
      return;
    }
    const next = value + tile;
    setValue(answer.startsWith(next) ? next : '');
    if (next === answer) finish(true);
  };

  const undo = () => {
    if (!right && !over.current) setValue((v) => v.slice(0, -1));
  };

  const check = () => {
    if (right || over.current) return;
    // in the mend the right answer has already moved on, so what is in the box is not it
    if (!asking) return setValue('');
    if (value !== answer) return finish(false);
    // the second tap of a double tap must not be the one that moves on
    swallowTaps();
    setRight(true);
    onRight?.();
    // a phone with no speech, or with sound off, ends the line at once: the tick is still seen
    const seen = new Promise<void>((resolve) => setTimeout(resolve, DURATION.second));
    const heard = calls.current.say(yes).catch(() => undefined);
    void Promise.all([heard, seen]).then(() => finish(true));
  };

  return (
    <div data-testid="do-card" onClick={right ? () => finish(true) : undefined} className="flex flex-col gap-3">
      <div className="w-full flex flex-col items-center gap-2 p-3 sf-card bg-sf-surface border-2 border-sf-border text-sf-heading">
        <div className="w-full flex items-center justify-center gap-3">
          <p style={{ fontSize: `min(${(LINE_VW / line.shown.length).toFixed(1)}vw, 2.25rem)` }} className="font-bold whitespace-nowrap">
            {line.shown}
          </p>
          <SayAgainButton
            onClick={() => {
              if (!right) void calls.current.say(line.said);
            }}
            className={`${BUTTON} shrink-0 flex items-center justify-center`}
            style={TILE}
          />
        </div>
        {asking && (
          // two lines' room from the start, so that the pad does not move under his finger
          <p role="status" className="min-h-14 flex items-center justify-center gap-2 text-xl font-bold text-center">
            {right && (
              <>
                <svg data-testid="do-tick" aria-hidden="true" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="3" className="shrink-0">
                  <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" className="animate-sf-success-check" />
                </svg>
                <span>{yes}</span>
              </>
            )}
          </p>
        )}
      </div>
      {!asking && <p className="text-xl font-bold text-center text-sf-heading">{TAP_IT_IN}</p>}
      <output aria-label={ANSWER_LABEL} style={TAP} className="self-center min-w-32 px-3 flex items-center justify-center sf-control border-2 border-sf-border bg-sf-input-bg text-3xl font-bold text-sf-heading">
        {value}
      </output>
      <div role="group" aria-label={PAD_LABEL} className="flex flex-col gap-2">
        <div className="grid gap-2" style={PAD_COLUMNS}>
          {DIGITS.map((tile) => (
            <button key={tile} type="button" onClick={() => digit(tile)} style={TILE} className={`${BUTTON} text-2xl`}>
              {tile}
            </button>
          ))}
        </div>
        <div className="flex justify-between gap-2">
          <button type="button" disabled={value === ''} onClick={undo} style={TAP} className={`${BUTTON} px-5`}>
            {UNDO_LABEL}
          </button>
          <button type="button" onClick={check} style={TAP} className={`${BUTTON} px-5`}>
            {asking && value === '' ? SHOW_ME_LABEL : CHECK_LABEL}
          </button>
        </div>
      </div>
    </div>
  );
}
