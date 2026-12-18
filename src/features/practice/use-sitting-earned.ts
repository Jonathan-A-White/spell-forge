// src/features/practice/use-sitting-earned.ts: what the sitting just ended was paid, for the line on its summary (EarnedLine). A Spelling screen ends its
// sitting through `end`, which hands the log to the screen's onSessionEnd and keeps what that says it paid. Spelling still never touches a coin here.
import { useCallback, useRef, useState } from 'react';
import type { SessionLog } from '../../contracts/types';
import type { Earned } from '../../rewards';

/** What a screen calls at the end of a sitting. What it gives back is optional: a caller that returns nothing shows no line. */
export type SessionEnd = (log: SessionLog) => void | Promise<Earned | undefined>;

export function useSittingEarned(onSessionEnd: SessionEnd): { earned: Earned | null; end: (log: SessionLog) => void } {
  const [earned, setEarned] = useState<Earned | null>(null);
  const sitting = useRef(0);

  const end = useCallback(
    (log: SessionLog) => {
      // only the latest sitting's pay is shown, however late an earlier one's arrives
      const mine = ++sitting.current;
      setEarned(null);
      Promise.resolve(onSessionEnd(log)).then(
        (paid) => {
          if (sitting.current === mine) setEarned(paid ?? null);
        },
        () => {
          // a sitting that could not be paid shows no line
        },
      );
    },
    [onSessionEnd],
  );

  return { earned, end };
}
