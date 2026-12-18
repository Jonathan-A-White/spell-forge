// src/features/practice/use-sitting-earned.ts: what the sitting just ended was paid, for the line on its summary (EarnedLine). A Spelling screen ends its
// sitting through `end`, which hands the log to the screen's onSessionEnd and keeps what that says it paid. Spelling still never touches a coin here.
import { useCallback, useRef, useState } from 'react';
import type { SessionLog } from '../../contracts/types';
import type { Earned } from '../../rewards';
import { sumEarned } from '../rewards/earned-words';

/** What a screen calls at the end of a sitting. What it gives back is optional: a caller that returns nothing shows no line. */
export type SessionEnd = (log: SessionLog) => void | Promise<Earned | undefined>;

/** What a screen pays word by word (Spelling's practice): it may say what it paid, and a screen that says nothing adds nothing. */
export type WordPaid = void | Promise<Earned | undefined>;

export function useSittingEarned(onSessionEnd: SessionEnd): {
  earned: Earned | null;
  end: (log: SessionLog) => void;
  /** Takes in what one word's update is paying, still being written or not: the sitting's line counts it. */
  note: (paid: WordPaid) => void;
} {
  const [earned, setEarned] = useState<Earned | null>(null);
  const sitting = useRef(0);
  // what this sitting's words are being paid, from the first word until the sitting ends
  const words = useRef<Array<Promise<Earned | undefined>>>([]);

  const note = useCallback((paid: WordPaid) => {
    if (paid) words.current.push(Promise.resolve(paid).catch(() => undefined));
  }, []);

  const end = useCallback(
    (log: SessionLog) => {
      // only the latest sitting's pay is shown, however late an earlier one's arrives
      const mine = ++sitting.current;
      setEarned(null);
      // this sitting's words, and no later one's: taken now, then waited for, so a word still being paid is counted
      const mineWords = words.current;
      words.current = [];
      const ended = mineWords.length === 0
        ? Promise.resolve(onSessionEnd(log))
        : Promise.all(mineWords).then((paid) =>
            Promise.resolve(onSessionEnd(log)).then((last) => (last ? sumEarned([...paid, last]) : undefined)),
          );
      ended.then(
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

  return { earned, end, note };
}
