// src/rewards/prices.ts: the price list, the only place a price is written. A subject never names a number of it: it says
// what happened (an Earning) and earn.ts reads here what that is worth. Design: docs/kestrel-home.md, 'The price list'.

export const PRICES = {
  /** An answer right from memory: the theme's progressPerCorrect (2 in Monster Lab). */
  right: { units: 'perCorrect' },
  /**
   * A sitting ended: the theme's progressPerSession (5 in Monster Lab), and then the streak's length in units, as the
   * bus paid it before. The day counts for the streak at `streakAt` answered.
   */
  sitting: { units: 'perSession', streakAt: 2, plusStreakLength: true },
  /** One item proved for good: a word mastered, a fact made fast. */
  mastered: { coins: 1 },
  /** A step of a whole set: every word learning, every word familiar. */
  step: { coins: 1 },
  /** A whole set proved: a table made solid. */
  set: { coins: 3 },
} as const;

export type Prices = typeof PRICES;

/** What an earning pays of what its kind does not pay: no units, no coins, no day of the streak. */
export const NOTHING_PAID = { units: 0, coins: 0, streakDay: false } as const;
