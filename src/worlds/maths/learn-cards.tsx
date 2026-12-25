// src/worlds/maths/learn-cards.tsx — Learn's cards (docs/make-it-stick.md, screens 1 to 4 and 6; mw-r3lxnc9.15): a sitting of new facts, one big card on the screen at a time. A new fact is shown
// with its answer and said by itself, then asked with the answer hidden ("My turn"), then turned over ("Flip", or a tap on the card) and marked by himself ("I got it", "Not yet"). Hidden is not
// drawn: the answer is nowhere in the page until the flip. A card or two later the phone asks it on the number pad, among facts he knows, and a miss or a "Not yet" is shown and tapped in
// (learn-do-card.tsx). The rules and the words are learn-cards.ts's; the run is held by whoever draws this, so a look at the whole table loses nothing. It writes nothing and pays nothing:
// what a sitting keeps is learn-keep.ts's, and the line of what it paid is given to the end card.
// The check of an earlier day's facts (screen 5; mw-r3lxnc9.17) is drawn on the same pad, with its heading over an owed fact and no way to the whole table while it lasts.
// A speaker is beside the card he is shown and the flipped one, and none while he is to say the answer himself; the end says the line of what was paid after its own (mw-r3lxnc9.46).
// It takes any family: the words said are the family's, and the picture (gold coins, on the array board's own pegs) is drawn for a family whose picture is the array.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { nextCard, type RoundsFamily } from '../../learn/table-family';
import { DURATION, EASING, reducedMotion } from '../../look/motion';
import { EarnedLine } from '../../features/rewards/EarnedLine';
import { earnedLine } from '../../features/rewards/earned-words';
import { SayAgainButton } from '../../features/tutor/pictures';
import { swallowTaps } from '../../shell/tap-guard';
import {
  ALL_TODAY_LINE,
  DONE_LABEL,
  FLIP_LABEL,
  GOT_IT_LABEL,
  IN_LABEL,
  MORE_FACTS_LABEL,
  MY_TURN_LABEL,
  NOT_YET_LABEL,
  NOW_YOU_LABEL,
  SAY_IT_LABEL,
  SAY_IT_SAID,
  SLIPPED_LINE,
  STILL_THERE_LINE,
  TIRED_LINE,
  TOMORROW_LINE,
  TRICKY_LINE,
  WHOLE_TABLE_LABEL,
  askedFact,
  cardOf,
  checkIntro,
  checkedLine,
  dotsLabel,
  metFacts,
  placeOf,
  tapCard,
  wholeFact,
  workedOn,
  type CardRun,
  type CardTap,
} from './learn-cards.ts';
import { LearnDoCard } from './learn-do-card.tsx';
import { LAYOUT, pegCenter, type Fact } from './playground';
import { rowLabel } from './times-tables-list.ts';
import type { SittingPaid } from './use-sitting-paid';

export interface LearnCardsProps {
  family: RoundsFamily;
  table: number;
  /** The tables he has: a fact he knows is asked as one of them writes it. */
  open: readonly number[];
  /** Where he is in the sitting (learn-cards.ts, startCards), and the call that moves it on. */
  run: CardRun;
  onRun: (run: CardRun) => void;
  /** Says a line out loud, and resolves when it is over. */
  speak: (text: string) => Promise<void>;
  /** Whether there are facts for "More facts" to bring; with none there is no such button. */
  more: boolean;
  onMore: () => void;
  /** He has had the day's sittings of new facts: the end says so. */
  enough?: boolean;
  /** What the sitting paid, for the line at its end; none is drawn when absent or nothing was paid. */
  paid?: SittingPaid | null;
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
const CARD_BOX = 'w-full flex flex-col items-center justify-center sf-card bg-sf-surface border-2 border-sf-border text-sf-heading';
const CARD = `${CARD_BOX} gap-4 p-3`;
const SPEAKER = 'absolute top-2 right-2 flex items-center justify-center sf-control bg-sf-surface border border-sf-border text-sf-text active:scale-[0.97] transition-transform';
const SPEAKER_SIZE = { minHeight: 'var(--sf-tap-target-size)', minWidth: 'var(--sf-tap-target-size)' } as const;
/** The speaker's room at the head of the card, kept at every step so that nothing moves as the card turns. */
const UNDER_SPEAKER = 'calc(var(--sf-tap-target-size) + 1rem)';
/** A line under the end's facts: small and close, so that all of them fit a short phone's window. */
const END_LINE = 'text-lg leading-snug text-sf-text';
/** One height for every card, shown, asked or over, so that the buttons under it never move: what the window leaves once the heading, the buttons and the Shell's Ask button and bars have theirs. */
const CARD_SIZE: CSSProperties = { height: 'clamp(15rem, calc(100dvh - 24rem - env(safe-area-inset-top, 0px)), 28rem)' };

/** What a fact's line may take of the window's width, in vw for each letter's share: the widest font a phone falls back to still fits the longest fact in the card. */
const LINE_VW = 130;
/** Very large, and on one line however long the fact is. It is the whole fact's size while the answer is hidden too, so that the numbers do not change size as the card turns. */
const factSize = (whole: string): CSSProperties => ({ fontSize: `min(${(LINE_VW / whole.length).toFixed(1)}vw, 4.5rem)`, letterSpacing: 0 });

/** Says the lines one after the other. Whatever he does next (another card, a tap, leaving) ends them: a line that has not begun is not said. */
function useLines(speak: (text: string) => Promise<void>): { say: (lines: readonly string[]) => Promise<void>; also: (line: () => string | null) => void; hush: () => void } {
  const voice = useRef(speak);
  const turn = useRef(0);
  /** The lines last asked for, so that one more can follow them. */
  const saying = useRef(Promise.resolve());
  useEffect(() => {
    voice.current = speak;
  }, [speak]);
  const say = useCallback((lines: readonly string[]) => {
    const mine = ++turn.current;
    const all = async () => {
      for (const line of lines) {
        if (turn.current !== mine) return;
        await voice.current(line);
      }
    };
    return (saying.current = all());
  }, []);
  /** One more line after those, ended by whatever ends them; it is asked for when its turn comes, and null says nothing. */
  const also = useCallback((line: () => string | null) => {
    const mine = turn.current;
    saying.current = saying.current
      .catch(() => undefined)
      .then(async () => {
        const words = turn.current === mine ? line() : null;
        if (words !== null) await voice.current(words);
      });
  }, []);
  const hush = useCallback(() => {
    turn.current += 1;
  }, []);
  return { say, also, hush };
}

/** Moves the card: turned over (its face is not seen until it has come half way round), or dealt. Under less motion neither: it has already changed. */
function moveCard(card: HTMLElement | null, face: HTMLElement | null, move: 'turn' | 'deal'): void {
  if (!card?.animate || reducedMotion()) return;
  if (move === 'deal') {
    card.animate([{ opacity: 0, transform: 'translateY(0.75rem)' }, { opacity: 1, transform: 'none' }], { duration: DURATION.base, easing: EASING.out });
    return;
  }
  if (!face) return;
  const timing = { duration: DURATION.deliberate, easing: EASING.inOut };
  card.animate([{ transform: 'perspective(60rem) rotateY(180deg)' }, { transform: 'perspective(60rem) rotateY(0deg)' }], timing);
  face.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], timing);
}

export function LearnCards({ family, table, open, run, onRun, speak, more, onMore, enough = false, paid, onWholeTable, onDone }: LearnCardsProps) {
  const { say, also, hush } = useLines(speak);
  /** The pay whose line has been said: it is said once. */
  const saidPay = useRef<SittingPaid | null>(null);
  /** What is dealt: the card he flips, the pad's or the end's. */
  const moved = useRef<HTMLElement | null>(null);
  const face = useRef<HTMLSpanElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  /** The fact whose tricky line has been said: it is said once, and the speaker says the fact again without it. */
  const tricky = useRef<string | null>(null);
  /** The card of the check whose opening line has been said: the speaker says its fact again without it. */
  const introduced = useRef<object | null>(null);
  /** The run whose card on the pad has been answered right and has not moved on yet. */
  const answeredRight = useRef<CardRun | null>(null);
  const now = cardOf(run);
  const { check } = run;
  const owedCard = check?.cards[0].owed === true;
  const stillThere = checkedLine(run);
  const kind = now.kind;
  const met = metFacts(run);
  const place = now.kind === 'end' ? null : placeOf(family, table, open, now.fact);
  const said = place ? family.words.said(place.table, place.row) : '';
  const tired = run.sitting.tired;
  // "still there?" is asked only of a fact that is in for today: of one he never got it would be untrue
  const tomorrow = !tired && met.some((fact) => fact.in);

  // each step says its own line by itself; the pad's card and the mend say theirs
  useEffect(() => {
    if (kind === 'end') {
      const did = [...(stillThere ? [stillThere] : []), ...(met.length ? [workedOn(met.length)] : [])];
      void say(tired ? [TIRED_LINE] : [...did, ...(tomorrow ? [TOMORROW_LINE] : []), ...(enough ? [ALL_TODAY_LINE] : [])]);
    } else if (kind === 'look') void say(run.step === 'ask' ? [SAY_IT_SAID] : run.step === 'flipped' ? [said] : [said, NOW_YOU_LABEL]);
    return hush;
  }, [run, kind, tired, tomorrow, enough, met.length, said, stillThere, say, hush]);

  // The pay comes after the end is drawn, in parts: its line is said when the sum is whole, after the end's own. Declared after them, and run again whenever they are, so that it follows them.
  const payLine = kind === 'end' && paid?.whole ? earnedLine(paid, paid.unitName) : null;
  useEffect(() => {
    if (payLine === null || !paid) return;
    also(() => {
      if (saidPay.current === paid) return null;
      saidPay.current = paid;
      return payLine;
    });
  }, [run, tired, tomorrow, enough, met.length, stillThere, paid, payLine, also]);

  // before the first paint, so that a card never shows its new face and then begins to turn
  useLayoutEffect(() => {
    moveCard(moved.current, face.current, run.dealt ? 'deal' : 'turn');
  }, [run]);

  // the chart takes the card away, so a right answer whose line is not over goes to the run first
  const toWholeTable = () => {
    if (answeredRight.current === run) onRun(tapCard(run, 'right'));
    onWholeTable();
  };
  const wholeTable = (
    <button type="button" onClick={toWholeTable} style={TAP} className={`${QUIET} self-center`}>
      {WHOLE_TABLE_LABEL}
    </button>
  );

  if (now.kind === 'end' || place === null) {
    return (
      <div ref={(el) => void (moved.current = el)} className="flex flex-col gap-3">
        {/* the end has more lines than a card, and grows rather than spilling on a short screen */}
        <div role="status" data-testid="learn-over" style={{ minHeight: CARD_SIZE.height }} className={`${CARD_BOX} gap-1 p-2 text-center text-balance`}>
          {!tired && stillThere && <p className="text-2xl leading-tight font-bold">{stillThere}</p>}
          {(tired || met.length > 0) && <p className="text-3xl leading-none font-bold">{tired ? TIRED_LINE : workedOn(met.length)}</p>}
          <div className="flex flex-wrap justify-center gap-2">
            {met.map(({ fact, in: inToday }) => {
              const at = placeOf(family, table, open, fact);
              return (
                <span key={fact} data-testid="learn-met" data-in={inToday} className="min-w-24 flex flex-col items-center gap-1 px-2 py-1 rounded-lg bg-sf-bg border-2 border-sf-border">
                  <span className="text-xl font-bold whitespace-nowrap">{rowLabel(family, at.table, at.row)}</span>
                  {/* beside a ticked one a fact put down keeps the tick's place, and has no other sign; with none ticked no place is left empty */}
                  {met.some((one) => one.in) && <span className="h-8">{inToday && <Tick />}</span>}
                </span>
              );
            })}
          </div>
          {paid && (
            <div className={END_LINE}>
              <EarnedLine earned={paid} unitName={paid.unitName} />
            </div>
          )}
          {tomorrow && <p className={END_LINE}>{TOMORROW_LINE}</p>}
          {enough && !tired && <p className={END_LINE}>{ALL_TODAY_LINE}</p>}
        </div>
        <button type="button" onClick={onDone} style={BIG_TAP} className={PRIMARY}>
          {DONE_LABEL}
        </button>
        <div className="flex justify-center gap-2">
          {more && !tired && !enough && (
            <button type="button" onClick={onMore} style={TAP} className={QUIET}>
              {MORE_FACTS_LABEL}
            </button>
          )}
          {wholeTable}
        </div>
      </div>
    );
  }

  if (now.kind !== 'look') {
    const asking = now.kind === 'ask';
    // a fact is put down at a miss, so the mend of a fact that is down is its last card of the day
    const putDown = !asking && met.some((fact) => fact.fact === now.fact && fact.down);
    const sayMend = async (line: string): Promise<void> => {
      const first = putDown && tricky.current !== now.fact;
      tricky.current = putDown ? now.fact : tricky.current;
      void say(first ? [TRICKY_LINE, line] : [line]);
    };
    // the check opens its first owed fact, and the mend of a slipped one, with a line of their own
    const opening = !check || !owedCard ? null : !asking ? SLIPPED_LINE : (run.checked ?? []).length === 0 ? checkIntro(check.heading) : null;
    const sayCheck = (line: string): Promise<void> => {
      const first = opening !== null && introduced.current !== check;
      // marked a moment later: a card drawn twice at once (React's strict mode) says both lines both times
      if (first) queueMicrotask(() => void (introduced.current = check ?? null));
      return say(first ? [opening, line] : [line]);
    };
    const aboveCard = putDown ? TRICKY_LINE : owedCard && !asking ? SLIPPED_LINE : null;
    return (
      <div ref={(el) => void (moved.current = el)} className="flex flex-col gap-3">
        {owedCard && asking && (
          <h2 data-testid="check-line" className="text-xl font-bold text-center text-balance text-sf-heading">
            {check?.heading}
          </h2>
        )}
        {aboveCard && (
          <p data-testid={owedCard ? 'check-line' : undefined} className="text-xl font-bold text-center text-balance text-sf-heading">
            {aboveCard}
          </p>
        )}
        {/* a card of its own at every turn, the same fact twice running too */}
        <LearnDoCard
          key={check ? `check/${check.cards.length}/${now.kind}` : `${run.sitting.turn}/${now.kind}`}
          family={family}
          table={place.table}
          row={place.row}
          mode={asking ? 'ask' : 'mend'}
          known={asking && now.cold}
          yes={owedCard ? STILL_THERE_LINE : undefined}
          speak={check ? sayCheck : asking ? speak : sayMend}
          onDone={(right) => onRun(tapCard(run, !asking ? 'mended' : right ? 'right' : 'miss'))}
          onRight={() => void (answeredRight.current = run)}
        />
        {/* the line of a fact put down takes this button's room, so that the card still fits; and in the check nothing of a fact is shown before it is asked */}
        {!putDown && !check && wholeTable}
      </div>
    );
  }

  const tap = (what: CardTap) => {
    // the second tap of a double tap must not answer the card the first one brought (tap-guard.ts)
    swallowTaps();
    // "Not yet" is taken away by its own tap: the keyboard goes on from the button that stays
    primary.current?.focus({ preventScroll: true });
    onRun(tapCard(run, what));
  };
  const asked = run.step === 'ask';
  const flipped = run.step === 'flipped';
  const whole = wholeFact(family, place.table, place.row);
  const { left, right } = family.fact(place.table, place.row);
  const [label, next]: [string, CardTap] = asked ? [FLIP_LABEL, 'flip'] : flipped ? [GOT_IT_LABEL, 'got-it'] : [MY_TURN_LABEL, 'my-turn'];
  return (
    <div className="flex flex-col gap-3">
      <div className="relative flex flex-col">
        <button
          ref={(el) => void (moved.current = el)}
          type="button"
          data-testid="learn-card"
          data-step={run.step}
          onClick={() => (asked ? tap('flip') : say([said]))}
          style={{ ...CARD_SIZE, paddingTop: UNDER_SPEAKER }}
          className={CARD}
        >
          <span ref={face} className="w-full min-h-0 flex flex-col items-center justify-center gap-4">
            <span data-testid="learn-fact" style={factSize(whole)} className="font-bold leading-none whitespace-nowrap">
              {asked ? askedFact(family, place.table, place.row) : whole}
            </span>
            {!asked && family.picture === 'array' && <Coins fact={{ rows: left, cols: right }} />}
            {/* the line's place is kept on the flipped card, so that nothing moves as it turns */}
            <span className="min-h-7 text-xl text-sf-text">{asked ? SAY_IT_LABEL : flipped ? null : NOW_YOU_LABEL}</span>
          </span>
        </button>
        {/* beside the card, not in it, as the card is a button itself; asked, it would give the answer away */}
        {!asked && <SayAgainButton onClick={() => void say([said])} className={SPEAKER} style={SPEAKER_SIZE} />}
      </div>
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

/** The dots of a sitting, in the heading's row: one for each fact it teaches, a ring until the fact is in for today and full from then. At the end the facts' own ticks stand for them. */
export function LearnDots({ run }: { run: CardRun }) {
  const { taught } = run.sitting;
  // the check's cards are not counted
  if (run.check || nextCard(run.sitting).kind === 'end') return null;
  return (
    <div role="group" aria-label={dotsLabel(taught.filter((fact) => fact.in).length, taught.length)} className="flex items-center gap-2">
      {taught.map(({ fact, in: inToday }) => (
        <span
          key={fact}
          data-testid="learn-dot"
          data-in={inToday}
          className={`w-4 h-4 rounded-full border-2 ${inToday ? 'border-sf-primary bg-sf-primary animate-sf-arrive' : 'border-sf-text'}`}
        />
      ))}
    </div>
  );
}

function Tick() {
  return (
    <svg role="img" aria-label={IN_LABEL} viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
