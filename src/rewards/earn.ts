// src/rewards/earn.ts: earn, the only way in. Inside it is the machinery there was before, and nothing new: the reward
// tracker for the creature, the coin repositories for coins, sessionRepo and streakRepo for a sitting; then it says so
// on the bus (coins:earned, streak:updated, reward:earned: a sitting's, and a right answer's that finishes a creature) and the Shell refreshes what it shows.
import type { AppEvent, EventBus, RewardEvent, SessionLog, StreakData } from '../contracts/types';
import { rewardTracker } from '../features/rewards/reward-tracker';
import { coinRepo } from '../data/repositories/coin-repo';
import { coinTransactionRepo } from '../data/repositories/coin-transaction-repo';
import { sessionRepo } from '../data/repositories/session-repo';
import { streakRepo } from '../data/repositories/streak-repo';
import { profileRepo } from '../data/repositories/profile-repo';
import { PRICES, NOTHING_PAID } from './prices';
import { paidOnce, reasonOf } from './ledger';
import type { Earning, Earned } from './index';

export interface EarnDeps {
  bus: EventBus;
  themeOf: (profileId: string) => Promise<string>;
}

/** The child's theme, from the profile; the engine falls back to Dragon Forge for an unknown one, as it always has. */
export async function defaultThemeOf(profileId: string): Promise<string> {
  return (await profileRepo.getById(profileId))?.themeId ?? 'dragon-forge';
}

/**
 * The event the theme engine prices at the unit the price list names: it holds the theme's numbers, so the units are
 * read from the theme and written nowhere here.
 */
function unitsEvent(unit: 'perCorrect' | 'perSession', log: SessionLog | null): AppEvent {
  if (unit === 'perCorrect') {
    return {
      type: 'word:attempted',
      payload: { wordId: '', correct: true, technique: 'earn', responseTimeMs: 0, struggled: false },
    };
  }
  if (!log) throw new Error('A sitting is priced with its log');
  return { type: 'session:ended', payload: { sessionLog: log } };
}

/** Two rewards in a row as one: the units of both, and the last progress, milestone and pack either reached. */
function joined(first: RewardEvent, then: RewardEvent): RewardEvent {
  return {
    ...then,
    unitsEarned: first.unitsEarned + then.unitsEarned,
    milestoneReached: then.milestoneReached ?? first.milestoneReached,
    creatureCompleted: first.creatureCompleted || then.creatureCompleted,
    packEarned: then.packEarned ?? first.packEarned,
  };
}

// One earning at a time, so a `once` checked and then paid is never paid twice by two earnings at once.
let queue: Promise<unknown> = Promise.resolve();

export function earn(deps: EarnDeps, profileId: string, earning: Earning, now: number): Promise<Earned> {
  const next = queue.then(() => earnNow(deps, profileId, earning, now));
  queue = next.catch(() => undefined);
  return next;
}

async function earnNow(deps: EarnDeps, profileId: string, earning: Earning, now: number): Promise<Earned> {
  switch (earning.kind) {
    case 'right': {
      const themeId = await deps.themeOf(profileId);
      const reward = rewardTracker.processEvent(profileId, themeId, unitsEvent(PRICES.right.units, null));
      // A right answer that finishes a creature has opened its pack: say so, once, at that answer. One that finishes
      // nothing stays quiet, as it always has (a sitting says its own reward, and never carries this pack again).
      if (reward.creatureCompleted) deps.bus.emit({ type: 'reward:earned', payload: reward });
      return { ...NOTHING_PAID, units: reward.unitsEarned, reward };
    }
    case 'sitting':
      return sitting(deps, profileId, earning, now);
    case 'mastered':
    case 'step':
    case 'set':
      return coins(deps, profileId, earning);
  }
}

async function sitting(
  deps: EarnDeps,
  profileId: string,
  earning: Extract<Earning, { kind: 'sitting' }>,
  now: number,
): Promise<Earned> {
  const price = PRICES.sitting;
  const log = await sessionRepo.create({
    profileId,
    startedAt: new Date(earning.startedAt),
    endedAt: new Date(earning.endedAt),
    wordsAttempted: earning.answered,
    wordsCorrect: earning.right,
    engagementScore: earning.engagementScore ?? (earning.answered > 0 ? earning.right / earning.answered : 0),
    endReason: earning.endReason ?? 'completed',
    rewardEarned: null,
    subject: earning.subject,
  });

  // The day counts at streakAt answered; a shorter sitting leaves the streak as it is (made, if he has none yet).
  // The day is the one he answered on, not the one it is paid on: a sitting kept at a close is paid at a later opening.
  const streakDay = earning.answered >= price.streakAt;
  const counted: StreakData = streakDay
    ? await streakRepo.recordSession(profileId, new Date(earning.endedAt), earning.answered)
    : await streakRepo.initialize(profileId);
  // What is said is the streak as it stands now: a day counted late may be followed by a weekday already missed.
  const streak = (await streakRepo.get(profileId, new Date(now))) ?? counted;

  const themeId = await deps.themeOf(profileId);
  let reward = rewardTracker.processEvent(profileId, themeId, unitsEvent(price.units, log));
  if (price.plusStreakLength) {
    // priced by the length his day reached, however late it is paid
    const length = streakDay ? counted : streak;
    reward = joined(reward, rewardTracker.processEvent(profileId, themeId, { type: 'streak:updated', payload: length }));
  }

  deps.bus.emit({ type: 'streak:updated', payload: streak });
  deps.bus.emit({ type: 'reward:earned', payload: reward });
  return { ...NOTHING_PAID, units: reward.unitsEarned, streakDay, reward };
}

async function coins(
  deps: EarnDeps,
  profileId: string,
  earning: Extract<Earning, { kind: 'mastered' | 'step' | 'set' }>,
): Promise<Earned> {
  if (earning.once && (await paidOnce(profileId, earning.once))) return { ...NOTHING_PAID };

  const amount = PRICES[earning.kind].coins;
  const reason = reasonOf(earning.kind, earning.subject, earning.once);
  const wordId = earning.kind === 'mastered' ? earning.wordId : undefined;
  await coinRepo.addCoins(profileId, amount);
  await coinTransactionRepo.create(profileId, amount, reason, earning.label, wordId, {
    subject: earning.subject,
    source: earning.once,
  });
  deps.bus.emit({
    type: 'coins:earned',
    payload: { profileId, amount, reason, ...(wordId ? { wordId } : {}) },
  });
  return { ...NOTHING_PAID, coins: amount };
}
