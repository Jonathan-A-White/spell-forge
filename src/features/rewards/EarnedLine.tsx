// src/features/rewards/EarnedLine.tsx: what a sitting earned, in one line, at the end of a sitting in any subject (docs/kestrel-home.md, 'Where he sees it').
// It is a status line, so a screen reader says it when it arrives; when nothing was earned nothing is drawn.
import type { Earned } from '../../rewards';
import { earnedLine } from './earned-words';

export interface EarnedLineProps {
  earned: Pick<Earned, 'units' | 'coins' | 'streakDay'>;
  /** The theme's unit: energy, scales or stars (unitNameOf). */
  unitName: string;
}

export function EarnedLine({ earned, unitName }: EarnedLineProps) {
  const line = earnedLine(earned, unitName);
  if (line === null) return null;
  return (
    <p role="status" data-testid="earned-line" className="text-sf-text">
      {line}
    </p>
  );
}
