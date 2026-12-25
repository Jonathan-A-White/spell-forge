// src/worlds/maths/use-sitting-paid.ts: what a sitting paid, for the line at its end (EarnedLine, docs/kestrel-home.md, 'Where he sees it'). A screen gives its `earn` to this and
// says its earnings through the one it gets back: each answer the shell's `earn` pays is added to what the sitting has paid so far, and the sitting's own earning closes it. The next
// earning after that starts a new sitting from nothing, so a line is never carried from one set or round to the next. Math still never touches a coin: it only reads what `earn` says it paid.
import { useCallback, useEffect, useRef, useState } from 'react';
import { unitNameOf } from '../../features/rewards/earned-words';
import type { Earned, Earning } from '../../rewards';
import type { MathsEarn } from './maths-earnings';

/** The sum of what one sitting's earnings paid, with the theme's name for its unit. */
export interface SittingPaid {
  units: number;
  coins: number;
  streakDay: boolean;
  unitName: string;
  /** The sitting's own earning is in: the sum will not grow, and may be said out loud. */
  whole?: boolean;
}

const NOTHING: SittingPaid = { units: 0, coins: 0, streakDay: false, unitName: '' };

/** What `earn` said it paid, when it said it as an Earned (a test's own `earn` may say nothing). */
function earnedOf(result: unknown): Earned | null {
  if (typeof result !== 'object' || result === null) return null;
  const { units, coins } = result as Partial<Earned>;
  return typeof units === 'number' && typeof coins === 'number' ? (result as Earned) : null;
}

/** `earn` wrapped so what it pays is summed, and `paid`: the sum so far (null until something is paid), `whole` once the sitting's own earning is in it. Without an `earn` there is no earning, and no line. */
export function useSittingPaid(earn: MathsEarn | undefined): { earn: MathsEarn | undefined; paid: SittingPaid | null } {
  const [paid, setPaid] = useState<SittingPaid | null>(null);
  const sum = useRef<SittingPaid>(NOTHING);
  const closed = useRef(false);
  const given = useRef(earn);
  useEffect(() => {
    given.current = earn;
  });

  const wrapped = useCallback(async (earning: Earning): Promise<unknown> => {
    const pay = given.current;
    if (!pay) return undefined;
    // the sitting that ended is over: this earning is the next one's
    if (closed.current) {
      sum.current = NOTHING;
      closed.current = false;
      setPaid(null);
    }
    const result = await pay(earning);
    const got = earnedOf(result);
    const whole = earning.kind === 'sitting';
    if (got) {
      const was = sum.current;
      sum.current = {
        units: was.units + got.units,
        coins: was.coins + got.coins,
        streakDay: was.streakDay || got.streakDay,
        unitName: got.reward ? unitNameOf(got.reward.themeId) : was.unitName,
        ...(whole ? { whole } : {}),
      };
      setPaid(sum.current);
    }
    if (whole) closed.current = true;
    return result;
  }, []);

  return { earn: earn ? wrapped : undefined, paid };
}
