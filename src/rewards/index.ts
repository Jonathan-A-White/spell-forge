// src/rewards: the rewards every subject feeds. A subject never pays a coin and never touches a table: it says what
// happened (an Earning) and `earn` decides what it is worth (prices.ts), pays it once where a `once` says so
// (ledger.ts), and says so on the bus. Design: docs/kestrel-home.md, 'Rewards are shared: one small interface'.
import type { EventBus, RewardEvent, SessionLog, Subject } from '../contracts/types';
import { earn, defaultThemeOf, type EarnDeps } from './earn';

export type { Subject } from '../contracts/types';
export { PRICES, type Prices } from './prices';
export { masteredWordOnce, onceOf, paidOnce } from './ledger';

/** One thing a subject says happened. It never says what it is worth. */
export type Earning =
  /** An answer right from memory that counted. */
  | { kind: 'right'; subject: Subject }
  /**
   * A sitting ended: how many he answered and how many were right. A subject that keeps a sitting's own detail on its
   * log (Spelling's end reason and engagement) passes it; else it is 'completed' and right / answered.
   */
  | {
      kind: 'sitting';
      subject: Subject;
      answered: number;
      right: number;
      startedAt: number;
      endedAt: number;
      endReason?: SessionLog['endReason'];
      engagementScore?: number;
    }
  /**
   * One item proved for good: a word mastered, a fact made fast. `once` is paid one time only. Spelling's word keeps its
   * id on the coin row (`wordId`), as it always has.
   */
  | { kind: 'mastered'; subject: Subject; label: string; once?: string; wordId?: string }
  /** A step of a whole set: every word learning, every word familiar. */
  | { kind: 'step'; subject: Subject; label: string; once: string }
  /** A whole set proved: a table made solid. */
  | { kind: 'set'; subject: Subject; label: string; once: string };

/** What an earning paid, for the line at the end of a sitting. */
export interface Earned {
  units: number; // the theme's unit: energy, scales or stars
  coins: number;
  streakDay: boolean;
  reward?: RewardEvent; // a milestone reached, a creature done and its pack
}

export interface Rewards {
  earn(profileId: string, earning: Earning, now?: number): Promise<Earned>;
}

export interface RewardsOptions {
  /** Where earn says what it paid: coins:earned, streak:updated, reward:earned. */
  bus: EventBus;
  /** The child's theme, which sets what a unit is worth; when it gives none, it is read from the child's profile. */
  themeOf?: (profileId: string) => string | undefined;
}

/** The rewards, made once by the Shell (src/shell/services.ts) with the app's bus. */
export function createRewards(options: RewardsOptions): Rewards {
  const known = options.themeOf;
  const deps: EarnDeps = {
    bus: options.bus,
    themeOf: async (profileId) => known?.(profileId) ?? defaultThemeOf(profileId),
  };
  return {
    earn: (profileId, earning, now) => earn(deps, profileId, earning, now ?? Date.now()),
  };
}
