// src/worlds/maths/learn-cards.tsx — Learn's cards (docs/times-tables-path.md, "2. Learn"; mw-r3lxnc9.1): one big card on the screen at a time. It is shown with its answer and said by itself,
// then asked with the answer hidden ("My turn"), then turned over ("Flip", or a tap on the card) and marked by himself ("I got it", "Not yet"). Hidden is not drawn: the answer is nowhere in the
// page until the flip. After the last flip the phone asks each on the number pad, and a miss or a "Not yet" is shown and tapped in (learn-do-card.tsx; mw-r3lxnc9.11). The rules and the words are
// learn-cards.ts's; the run is held by whoever draws this, so a look at the whole table loses nothing. It writes nothing and pays nothing.
// It takes any family: the words said are the family's, and the picture (gold coins, on the array board's own pegs) is drawn for a family whose picture is the array.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { RoundsFamily } from '../../learn/table-family';
import { DURATION, EASING, reducedMotion } from '../../look/motion';
import { swallowTaps } from '../../shell/tap-guard';
import {
  DONE_LABEL,
  FLIP_LABEL,
  GOT_IT_LABEL,
  MY_TURN_LABEL,
  NOT_YET_LABEL,
  NOW_YOU_LABEL,
  SAY_IT_LABEL,
  SAY_IT_SAID,
  TRY_LABEL,
  WHOLE_TABLE_LABEL,
  askedFact,
  cardsOver,
  moreLabel,
  tapCard,
  wholeFact,
  workedOn,
  type CardRun,
  type CardTap,
} from './learn-cards.ts';
import { LearnDoCard } from './learn-do-card.tsx';
import { LAYOUT, pegCenter, type Fact } from './playground';

export interface LearnCardsProps {
  family: RoundsFamily;
  table: number;
  /** Where he is in the cards (learn-cards.ts, startCards), and the call that moves it on. */
  run: CardRun;
  onRun: (run: CardRun) => void;
  /** Says a line out loud, and resolves when it is over. */
  speak: (text: string) => Promise<void>;
  /** How many rows "3 more" would bring; with none there is no such button. */
  more: number;
  onMore: () => void;
  /** "Try them for real": the phone asks these rows (Drill). */
  onTry: (rows: readonly number[]) => void;
  onWholeTable: () => void;
  onDone: () => void;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
/** The large buttons: a tap target and a half, so that a small hand finds them. */
const BIG_TAP = { minHeight: 'max(4rem, var(--sf-tap-target-size))' } as const;
const BIG = 'w-full px-4 sf-control text-2xl font-bold active:scale-[0.97] transition-transform';
const PRIMARY = `${BIG} bg-sf-primary text-sf-primary-text`;
const PLAIN = `${BIG} bg-sf-surface border-2 border-sf-border text-sf-text`;
const QUIET = 'px-4 sf-control text-base font-bold bg-sf-surface border border-sf-border text-sf-text active:scale-[0.97] transition-transform';
const CARD = 'w-full flex flex-col items-center justify-center gap-4 p-3 sf-card bg-sf-surface border-2 border-sf-border text-sf-heading';
/** One height for every card, shown, asked or over, so that the buttons under it never move: what the window leaves once the heading, the buttons and the Shell's Ask button and bars have theirs. */
const CARD_SIZE: CSSProperties = { height: 'clamp(15rem, calc(100dvh - 24rem - env(safe-area-inset-top, 0px)), 28rem)' };

/** What a fact's line may take of the window's width, in vw for each letter's share: the widest font a phone falls back to still fits the longest fact in the card. */
const LINE_VW = 130;
/** Very large, and on one line however long the fact is. It is the whole fact's size while the answer is hidden too, so that the numbers do not change size as the card turns. */
const factSize = (whole: string): CSSProperties => ({ fontSize: `min(${(LINE_VW / whole.length).toFixed(1)}vw, 4.5rem)`, letterSpacing: 0 });

/** Says the lines one after the other. Whatever he does next (another card, a tap, leaving) ends them: a line that has not begun is not said. */
function useLines(speak: (text: string) => Promise<void>): { say: (lines: readonly string[]) => void; hush: () => void } {
  const voice = useRef(speak);
  const turn = useRef(0);
  useEffect(() => {
    voice.current = speak;
  }, [speak]);
  const say = useCallback((lines: readonly string[]) => {
    const mine = ++turn.current;
    void (async () => {
      for (const line of lines) {
        if (turn.current !== mine) return;
        await voice.current(line);
      }
    })();
  }, []);
  const hush = useCallback(() => {
    turn.current += 1;
  }, []);
  return { say, hush };
}

/** True when the phone asks for less motion or the app's own switch (--sf-reduced-motion) is on. */
function lessMotion(): boolean {
  if (reducedMotion()) return true;
  const root = document.documentElement;
  const own = root.style.getPropertyValue('--sf-reduced-motion') || getComputedStyle(root).getPropertyValue('--sf-reduced-motion');
  return own.trim() === 'reduce';
}

/** Moves the card: turned over (its face is not seen until it has come half way round), or dealt. Under less motion neither: it has already changed. */
function moveCard(card: HTMLElement | null, face: HTMLElement | null, move: 'turn' | 'deal'): void {
  if (!card?.animate || !face || lessMotion()) return;
  if (move === 'deal') {
    card.animate([{ opacity: 0, transform: 'translateY(0.75rem)' }, { opacity: 1, transform: 'none' }], { duration: DURATION.base, easing: EASING.out });
    return;
  }
  const timing = { duration: DURATION.deliberate, easing: EASING.inOut };
  card.animate([{ transform: 'perspective(60rem) rotateY(180deg)' }, { transform: 'perspective(60rem) rotateY(0deg)' }], timing);
  face.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], timing);
}

export function LearnCards({ family, table, run, onRun, speak, more, onMore, onTry, onWholeTable, onDone }: LearnCardsProps) {
  const { say, hush } = useLines(speak);
  const card = useRef<HTMLButtonElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const over = cardsOver(run);
  const row = run.queue[0];
  const said = over ? '' : family.words.said(table, row);

  // each step says its own line by itself; the pad's card and the mend say theirs
  useEffect(() => {
    if (over) say([workedOn(run.rows.length)]);
    else if (run.step === 'ask') say([SAY_IT_SAID]);
    else if (run.step === 'flipped') say([said]);
    else if (run.step === 'show') say([said, NOW_YOU_LABEL]);
    return hush;
  }, [run, over, said, say, hush]);

  // before the first paint, so that a card never shows its new face and then begins to turn
  useLayoutEffect(() => {
    moveCard(card.current, face.current, run.dealt ? 'deal' : 'turn');
  }, [run]);

  const tap = (what: CardTap) => {
    // the second tap of a double tap must not answer the card the first one brought (tap-guard.ts)
    swallowTaps();
    // "Not yet" is taken away by its own tap: the keyboard goes on from the button that stays
    primary.current?.focus({ preventScroll: true });
    onRun(tapCard(run, what));
  };

  if (over) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" data-testid="learn-over" style={CARD_SIZE} className={`${CARD} text-3xl font-bold text-center text-balance`}>
          {workedOn(run.rows.length)}
        </p>
        <button type="button" onClick={() => onTry(run.rows)} style={BIG_TAP} className={PRIMARY}>
          {TRY_LABEL}
        </button>
        <div className="flex justify-center gap-2">
          {more > 0 && (
            <button type="button" onClick={onMore} style={TAP} className={QUIET}>
              {moreLabel(more)}
            </button>
          )}
          <button type="button" onClick={onDone} style={TAP} className={QUIET}>
            {DONE_LABEL}
          </button>
        </div>
      </div>
    );
  }

  const wholeTable = (
    <button type="button" onClick={onWholeTable} style={TAP} className={`${QUIET} self-center`}>
      {WHOLE_TABLE_LABEL}
    </button>
  );

  if (run.step === 'pad' || run.step === 'mend') {
    const asking = run.step === 'pad';
    return (
      <div className="flex flex-col gap-3">
        <LearnDoCard
          family={family}
          table={table}
          row={row}
          mode={asking ? 'ask' : 'mend'}
          known={false}
          speak={speak}
          onDone={(right) => onRun(tapCard(run, !asking ? 'mended' : right ? 'right' : 'miss'))}
        />
        {wholeTable}
      </div>
    );
  }

  const asked = run.step === 'ask';
  const flipped = run.step === 'flipped';
  const whole = wholeFact(family, table, row);
  const { left, right } = family.fact(table, row);
  const [label, next]: [string, CardTap] = asked ? [FLIP_LABEL, 'flip'] : flipped ? [GOT_IT_LABEL, 'got-it'] : [MY_TURN_LABEL, 'my-turn'];
  return (
    <div className="flex flex-col gap-3">
      <button ref={card} type="button" data-testid="learn-card" data-step={run.step} onClick={() => (asked ? tap('flip') : say([said]))} style={CARD_SIZE} className={CARD}>
        <span ref={face} className="w-full min-h-0 flex flex-col items-center justify-center gap-4">
          <span data-testid="learn-fact" style={factSize(whole)} className="font-bold leading-none whitespace-nowrap">
            {asked ? askedFact(family, table, row) : whole}
          </span>
          {!asked && family.picture === 'array' && <Coins fact={{ rows: left, cols: right }} />}
          {/* the line's place is kept on the flipped card, so that nothing moves as it turns */}
          <span className="min-h-7 text-xl text-sf-text">{asked ? SAY_IT_LABEL : flipped ? null : NOW_YOU_LABEL}</span>
        </span>
      </button>
      <div className={`grid gap-3 ${flipped ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button ref={primary} type="button" onClick={() => tap(next)} style={BIG_TAP} className={PRIMARY}>
          {label}
        </button>
        {flipped && (
          <button type="button" onClick={() => tap('not-yet')} style={BIG_TAP} className={PLAIN}>
            {NOT_YET_LABEL}
          </button>
        )}
      </div>
      {wholeTable}
    </div>
  );
}

const rowsWord = (n: number): string => (n === 1 ? 'row' : 'rows');
/** The picture's name, which says no product. */
function coinsLabel({ rows, cols }: Fact): string {
  if (rows === 0) return 'No rows, no coins';
  if (cols === 0) return `${rows} empty ${rowsWord(rows)}, no coins`;
  return `${rows} ${rowsWord(rows)} of ${cols} ${cols === 1 ? 'coin' : 'coins'}`;
}

/** The widest a coin's place is, in rem: 1 × 1 is not one coin as big as the card. */
const COIN_REM = 3.75;
/** How many coins long a row with none in it is drawn. */
const EMPTY_ROW = 4;

/**
 * A fact as rows of gold coins, one coin on each peg the array board lights for it (pegCenter), so the count is always the fact's. It is still: a picture to look at, not the board to pull.
 * A row of nothing is an empty dashed row, as on the board, but long: a short one looks like a coin.
 */
function Coins({ fact }: { fact: Fact }) {
  const id = `coin-${useId().replace(/\W/g, '')}`;
  const wide = fact.cols || EMPTY_ROW;
  const high = Math.max(fact.rows, 1);
  const empty = fact.rows === 0 || fact.cols === 0;
  return (
    <svg
      role="img"
      aria-label={coinsLabel(fact)}
      viewBox={`${LAYOUT.left} ${LAYOUT.top} ${wide} ${high}`}
      style={{ width: `${wide * COIN_REM}rem`, maxWidth: '100%', aspectRatio: `${wide} / ${high}`, minHeight: 0, flexShrink: 1 }}
    >
      <defs>
        <radialGradient id={id} cx="36%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset="0.45" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#d97706" />
        </radialGradient>
      </defs>
      {empty &&
        Array.from({ length: high }, (_, r) => (
          <rect
            key={r}
            data-empty-row
            x={LAYOUT.left + 0.06}
            y={LAYOUT.top + r + 0.12}
            width={wide - 0.12}
            height={0.76}
            rx={0.38}
            strokeDasharray="0.15 0.12"
            strokeWidth={0.05}
            style={{ fill: 'none', stroke: 'var(--sf-color-border-strong)' }}
          />
        ))}
      {Array.from({ length: fact.rows * fact.cols }, (_, i) => {
        const at = pegCenter({ rows: Math.floor(i / fact.cols) + 1, cols: (i % fact.cols) + 1 }, 1);
        return (
          <g key={i} data-coin>
            <circle cx={at.x} cy={at.y} r={0.43} fill={`url(#${id})`} stroke="#b45309" strokeWidth={0.05} />
            <circle cx={at.x} cy={at.y} r={0.3} fill="none" stroke="#b45309" strokeOpacity={0.55} strokeWidth={0.04} />
          </g>
        );
      })}
    </svg>
  );
}
