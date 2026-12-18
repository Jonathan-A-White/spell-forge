// src/worlds/maths/table-round-end.tsx — the end of a round of a times table, one panel for Fill and Drill (mw-g2cslw4.25): the count ('9 right, 3 missed'), 'All done!' when nothing
// was missed, and else 'Drill the ones I missed (3)', which asks only the missed rows; it comes again after each such round until none is missed. The words are table-round.ts's.
import type { ReactNode } from 'react';
import { EarnedLine } from '../../features/rewards/EarnedLine';
import { countLine, drillMissedLabel } from './table-round';
import type { SittingPaid } from './use-sitting-paid';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-5 sf-control font-bold active:scale-[0.97] transition-transform disabled:opacity-50';

export interface RoundEndProps {
  right: number;
  missed: number;
  /** The test id of the count line (Fill's 'fill-done', Drill's 'score'). */
  countTestId: string;
  /** Starts the round of the missed rows alone. */
  onDrillMissed: () => void;
  /** What the round's sitting paid, for the line under the count; none is drawn when absent or nothing was paid. */
  paid?: SittingPaid | null;
  /** The buttons after it (Start again, Done). */
  children?: ReactNode;
}

export function RoundEnd({ right, missed, countTestId, onDrillMissed, paid, children }: RoundEndProps) {
  return (
    <div className="flex flex-col gap-2 p-3 rounded-xl bg-sf-surface border border-sf-border">
      {missed === 0 && <p className="text-sf-heading text-2xl font-bold">All done!</p>}
      <p role="status" data-testid={countTestId} className="text-sf-heading text-xl font-bold">
        {countLine(right, missed)}
      </p>
      {paid && <EarnedLine earned={paid} unitName={paid.unitName} />}
      <div className="flex flex-wrap gap-2">
        {missed > 0 && (
          <button type="button" onClick={onDrillMissed} style={TAP} className={`${BUTTON} bg-sf-primary text-sf-primary-text`}>
            {drillMissedLabel(missed)}
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
