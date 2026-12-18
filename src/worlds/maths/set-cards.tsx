// src/worlds/maths/set-cards.tsx: the cards of a set of 10 (docs/times-tables-path.md, Part 2, Sets of 10 questions): the start card, with the count, the four chips and the line under them,
// and the end card, with the picture (the score, and under the line the square of his facts with the cells this set changed arriving), the line, one primary button and at most three quiet ones. The words are set-words.ts's.
import { EarnedLine } from '../../features/rewards/EarnedLine';
import { MarkIcon } from './table-marks';
import type { SittingPaid } from './use-sitting-paid';
import { FactSquare, type FactSquareProps } from './fact-square';
import {
  GENTLE_POOL_LABEL,
  SET_CHIPS,
  SET_CHIP_LABEL,
  SET_CHIP_LINE,
  START_LABEL,
  SEE_TABLES_LABEL,
  emptyPoolLine,
  scoreLabel,
  setSizeLabel,
  type EndButton,
  type EndCard,
} from './set-words';
import type { SetPool } from '../../learn/maths';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform';
const PRIMARY = `${BUTTON} bg-sf-primary text-sf-primary-text`;
const QUIET = `${BUTTON} bg-sf-surface border border-sf-border text-sf-text`;

export interface StartCardProps {
  size: number;
  pool: SetPool;
  /** Whether the pool has facts to draw on: when it has none, the card says why and offers the gentler pool instead of Start. */
  hasFacts: boolean;
  onPool: (pool: SetPool) => void;
  onStart: () => void;
  onSeeTables?: () => void;
}

/** The card Math shows once when he comes to a focused Math: '10 questions', the chips with the kept one pressed, the line, Start, and the way to the tables. */
export function StartCard({ size, pool, hasFacts, onPool, onStart, onSeeTables }: StartCardProps) {
  return (
    <div data-testid="set-start" className="flex flex-col gap-3 p-3 rounded-xl bg-sf-surface border border-sf-border">
      <p className="text-sf-heading text-xl font-bold">{setSizeLabel(size)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span id="set-from" className="text-sf-muted text-sm">
          From:
        </span>
        <div role="group" aria-label="From" className="flex flex-wrap gap-2">
          {SET_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              aria-pressed={chip === pool}
              onClick={() => onPool(chip)}
              style={TAP}
              className={`px-3 sf-control text-sm font-bold border active:scale-[0.97] transition-transform ${chip === pool ? 'bg-sf-primary text-sf-primary-text border-sf-primary' : 'bg-sf-bg text-sf-text border-sf-border'}`}
            >
              {SET_CHIP_LABEL[chip]}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sf-text">{hasFacts ? SET_CHIP_LINE[pool] : emptyPoolLine(pool)}</p>
      {hasFacts ? (
        <button type="button" onClick={onStart} style={TAP} className={PRIMARY}>
          {START_LABEL}
        </button>
      ) : (
        <button type="button" onClick={() => onPool('solid+frontier')} style={TAP} className={PRIMARY}>
          {GENTLE_POOL_LABEL}
        </button>
      )}
      {onSeeTables && (
        <button type="button" onClick={onSeeTables} style={TAP} className={QUIET}>
          {SEE_TABLES_LABEL}
        </button>
      )}
    </div>
  );
}

export interface EndCardProps {
  line: string;
  /** Each first asking of the set, in order: true for one answered right with no hint. */
  marks: readonly boolean[];
  size: number;
  right: number;
  card: EndCard;
  onButton: (button: EndButton) => void;
  /** The square of his facts under the line, with the cells that changed in this set arriving; none is drawn when absent. */
  square?: FactSquareProps;
  /** What the set's sitting paid, for the line under the end line; none is drawn when absent or nothing was paid. */
  paid?: SittingPaid | null;
}

/** The picture of a set's score: a mark for each question, a tick or a cross, one image with its label in words. */
function ScoreMarks({ marks, size, right }: { marks: readonly boolean[]; size: number; right: number }) {
  return (
    <div role="img" aria-label={scoreLabel(right, size)} data-testid="set-score" className="flex flex-wrap gap-1">
      {marks.map((ok, i) => (
        <span key={i} aria-hidden="true" className="text-lg leading-none">
          <MarkIcon mark={ok ? 'right' : 'wrong'} />
        </span>
      ))}
    </div>
  );
}

/** The end of a set: the picture, the line (shown and spoken by the screen), one primary button and the quiet ones. */
export function SetEndCard({ line, marks, size, right, card, onButton, square, paid }: EndCardProps) {
  return (
    <div className="flex flex-col gap-3 p-3 rounded-xl bg-sf-surface border border-sf-border">
      <ScoreMarks marks={marks} size={size} right={right} />
      <p role="status" data-testid="set-end" className="text-sf-heading text-xl font-bold">
        {line}
      </p>
      {paid && <EarnedLine earned={paid} unitName={paid.unitName} />}
      {square && <FactSquare {...square} />}
      <div className="flex flex-col gap-2">
        <button type="button" data-primary="true" onClick={() => onButton(card.primary)} style={TAP} className={PRIMARY}>
          {card.primary.label}
        </button>
        <div className="flex flex-wrap gap-2">
          {card.quiet.map((button) => (
            <button key={button.label} type="button" onClick={() => onButton(button)} style={TAP} className={QUIET}>
              {button.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
