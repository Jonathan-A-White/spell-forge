// mw-9m54psq.5: the rewards engine (src/rewards). A subject says what happened (an Earning) and `earn` decides what it is
// worth, from the price list and the theme: the creature's units, coins (paid once where a `once` id says so), the
// streak's day and the session log, then says so on the bus. Design: docs/kestrel-home.md, 'Rewards are shared'.
import { describe, it, expect, beforeEach } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { db } from '../../src/data/db';
import { streakRepo } from '../../src/data/repositories/streak-repo';
import { createEventBus } from '../../src/contracts/events';
import type { AppEvent, Profile, CoinTransaction, RewardEvent } from '../../src/contracts/types';
import { themeEngine } from '../../src/themes/engine';
import { dragonForgeTheme } from '../../src/themes/dragon-forge/theme';
import { monsterLabTheme } from '../../src/themes/monster-lab/theme';
import { starTrailTheme } from '../../src/themes/star-trail/theme';
import { rewardTracker } from '../../src/features/rewards/reward-tracker';
import { createRewards, PRICES, masteredWordOnce, type Earning } from '../../src/rewards';

const NOW = new Date('2026-03-04T10:00:00.000Z').getTime();

function setup(themeId = 'monster-lab') {
  const bus = createEventBus();
  const events: AppEvent[] = [];
  for (const type of ['coins:earned', 'streak:updated', 'reward:earned'] as const) {
    bus.on(type, (e) => events.push(e));
  }
  const rewards = createRewards({ bus });
  const profile = { id: `p-${themeId}`, name: 'Sam', themeId, createdAt: new Date(NOW), settings: {} } as unknown as Profile;
  return { bus, events, rewards, profile, ready: db.profiles.put(profile) };
}

function sitting(answered: number, right = answered): Earning {
  return { kind: 'sitting', subject: 'spelling', answered, right, startedAt: NOW - 60_000, endedAt: NOW };
}

beforeEach(async () => {
  await db.delete();
  await db.open();
  rewardTracker.resetAll();
});

describe('earn feeds the creature by the theme (AC1)', () => {
  for (const theme of [dragonForgeTheme, monsterLabTheme, starTrailTheme]) {
    it(`a right answer adds ${theme.id}'s progressPerCorrect, a sitting its progressPerSession`, async () => {
      const { rewards, profile, ready } = setup(theme.id);
      await ready;
      const right = await rewards.earn(profile.id, { kind: 'right', subject: 'spelling' }, NOW);
      expect(right.units).toBe(theme.rewardMechanic.progressPerCorrect);
      expect(right.coins).toBe(0);
      expect(rewardTracker.getProgress(profile.id, theme.id)).toBe(theme.rewardMechanic.progressPerCorrect);

      // A sitting of one answer does not start a streak, so it adds the session's units alone.
      const sat = await rewards.earn(profile.id, sitting(1), NOW);
      expect(sat.units).toBe(theme.rewardMechanic.progressPerSession);
      expect(rewardTracker.getProgress(profile.id, theme.id)).toBe(
        theme.rewardMechanic.progressPerCorrect + theme.rewardMechanic.progressPerSession,
      );
    });
  }

  it('a Math answer feeds the creature exactly what a Spelling answer does', async () => {
    const { rewards, profile, ready } = setup('monster-lab');
    await ready;
    const spelling = await rewards.earn(profile.id, { kind: 'right', subject: 'spelling' }, NOW);
    const maths = await rewards.earn(profile.id, { kind: 'right', subject: 'maths' }, NOW);
    expect(maths.units).toBe(spelling.units);
  });
});

describe('a right answer that finishes a creature says so (mw-9m54psq.35)', () => {
  const theme = monsterLabTheme;
  const max = themeEngine.getMaxProgress(theme.id);

  it("emits exactly one reward:earned at that earning, holding the pack of three that joined the collection", async () => {
    const { rewards, profile, ready, events } = setup(theme.id);
    await ready;
    rewardTracker.setProgress(profile.id, theme.id, max - 1);
    const earned = await rewards.earn(profile.id, { kind: 'right', subject: 'spelling' }, NOW);
    expect(earned.reward?.creatureCompleted).toBe(true);
    const rewardEvents = events.filter((e) => e.type === 'reward:earned');
    expect(rewardEvents).toHaveLength(1);
    const payload = rewardEvents[0].payload as RewardEvent;
    expect(payload.creatureCompleted).toBe(true);
    expect(payload.packEarned).toHaveLength(3);
    expect(payload.packEarned).toEqual(earned.reward?.packEarned);
    // the pack is the three that joined the collection, and the creature's tracker started over
    const collection = await db.completedCreatures.where('profileId').equals(profile.id).toArray();
    expect(collection.map((c) => c.id).sort()).toEqual(payload.packEarned!.map((c) => c.id).sort());
    expect(rewardTracker.getProgress(profile.id, theme.id)).toBe(0);
  });

  it('a right that finishes nothing emits no reward:earned; the next sitting emits its own, without that pack', async () => {
    const { rewards, profile, ready, events } = setup(theme.id);
    await ready;
    rewardTracker.setProgress(profile.id, theme.id, max - 1);
    await rewards.earn(profile.id, { kind: 'right', subject: 'spelling' }, NOW); // finishes the creature
    events.length = 0;
    await rewards.earn(profile.id, { kind: 'right', subject: 'spelling' }, NOW); // finishes nothing
    expect(events.filter((e) => e.type === 'reward:earned')).toEqual([]);
    await rewards.earn(profile.id, sitting(1), NOW);
    const rewardEvents = events.filter((e) => e.type === 'reward:earned');
    expect(rewardEvents).toHaveLength(1);
    const payload = rewardEvents[0].payload as RewardEvent;
    expect(payload.creatureCompleted).toBe(false);
    expect(payload.packEarned).toBeUndefined();
  });
});

describe('a sitting counts the day and writes the log (AC1)', () => {
  it('a sitting of 2 answered counts the day for the streak and writes a session log', async () => {
    const { rewards, profile, ready, events } = setup();
    await ready;
    const earned = await rewards.earn(profile.id, sitting(2, 1), NOW);
    expect(earned.streakDay).toBe(true);
    const streak = await db.streaks.get(profile.id);
    expect(streak?.currentStreak).toBe(1);
    expect(streak?.lastSessionDate).toEqual(new Date(NOW));
    // The session's units and then the streak's length, as the bus paid them before
    expect(earned.units).toBe(monsterLabTheme.rewardMechanic.progressPerSession + 1);
    const logs = await db.sessionLogs.where('profileId').equals(profile.id).toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      subject: 'spelling', wordsAttempted: 2, wordsCorrect: 1, startedAt: new Date(NOW - 60_000), endedAt: new Date(NOW),
    });
    expect(events.map((e) => e.type)).toEqual(['streak:updated', 'reward:earned']);
  });

  it('a sitting of 1 answered writes its log and does not count the day', async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    const earned = await rewards.earn(profile.id, { ...sitting(1), subject: 'maths' } as Earning, NOW);
    expect(earned.streakDay).toBe(false);
    const streak = await db.streaks.get(profile.id);
    expect(streak?.currentStreak ?? 0).toBe(0);
    expect(streak?.lastSessionDate ?? null).toBeNull();
    const logs = await db.sessionLogs.where('profileId').equals(profile.id).toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ subject: 'maths', wordsAttempted: 1 });
  });
});

// A sitting kept at a close is paid at a later opening: the streak counts the day he answered (mw-r3lxnc9.64).
describe('a sitting paid on a later day counts for the day he answered (mw-r3lxnc9.64)', () => {
  const DAY = 86_400_000;
  const MONDAY = NOW - 2 * DAY; // 2026-03-02; NOW is that week's Wednesday
  const TUESDAY = NOW - DAY;
  const endedAt = (at: number): Earning => (
    { kind: 'sitting', subject: 'maths', answered: PRICES.sitting.streakAt, right: 1, startedAt: at - 60_000, endedAt: at }
  );
  const shown = (events: AppEvent[]) => events.flatMap((e) => (e.type === 'streak:updated' ? [e.payload] : [])).at(-1);

  it('yesterday paid today leaves the day at yesterday, and a sitting of today makes the streak one longer', async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    await rewards.earn(profile.id, endedAt(MONDAY), MONDAY);
    // the app loads the streak as it opens on Wednesday, before Math is opened and pays what was kept
    expect((await streakRepo.get(profile.id, new Date(NOW)))?.currentStreak).toBe(0);
    await rewards.earn(profile.id, endedAt(TUESDAY), NOW);
    expect((await db.streaks.get(profile.id))?.lastSessionDate).toEqual(new Date(TUESDAY));
    await rewards.earn(profile.id, endedAt(NOW), NOW);
    expect(await db.streaks.get(profile.id)).toMatchObject({ currentStreak: 3, longestStreak: 3, lastSessionDate: new Date(NOW) });
  });

  it('a sitting older than the newest day counted never moves the day back or lowers the streak', async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    await rewards.earn(profile.id, endedAt(TUESDAY), TUESDAY);
    await rewards.earn(profile.id, endedAt(NOW), NOW);
    const before = (await db.streaks.get(profile.id))!;
    for (const late of [MONDAY, NOW - 7 * DAY]) {
      await rewards.earn(profile.id, endedAt(late), NOW);
      const after = (await db.streaks.get(profile.id))!;
      expect(after).toMatchObject({ currentStreak: 2, longestStreak: 2, lastSessionDate: before.lastSessionDate });
      // the week shown stays the newest day's week
      expect(after.weeklyProgress.map((d) => d.date)).toEqual(before.weeklyProgress.map((d) => d.date));
    }
    expect((await db.streaks.get(profile.id))?.weeklyProgress[0]).toMatchObject({ date: '2026-03-02', completed: true });
  });

  it('a streak broken since the day he answered shows as broken', async () => {
    const { rewards, profile, ready, events } = setup();
    await ready;
    const friday = NOW + 2 * DAY;
    await rewards.earn(profile.id, endedAt(MONDAY), MONDAY);
    await rewards.earn(profile.id, endedAt(TUESDAY), friday);
    expect(shown(events)?.currentStreak).toBe(0);
    // and a sitting too short to count the day does not show the broken streak either
    await rewards.earn(profile.id, sitting(1), friday);
    expect(shown(events)?.currentStreak).toBe(0);
  });
});

// He does Spelling before opening Math: the newer day counts first, and the kept sitting fills the gap (mw-r3lxnc9.74).
describe('a kept sitting paid after a newer day has counted rejoins the chain (mw-r3lxnc9.74)', () => {
  const DAY = 86_400_000;
  const MONDAY = NOW - 2 * DAY; // 2026-03-02; NOW is that week's Wednesday
  const TUESDAY = NOW - DAY;
  const THURSDAY = NOW + DAY;
  const endedAt = (at: number): Earning => (
    { kind: 'sitting', subject: 'maths', answered: PRICES.sitting.streakAt, right: 1, startedAt: at - 60_000, endedAt: at }
  );

  it("Wednesday paid before Tuesday's kept sitting still makes three days", async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    await rewards.earn(profile.id, endedAt(MONDAY), MONDAY);
    await rewards.earn(profile.id, endedAt(NOW), NOW);
    await rewards.earn(profile.id, endedAt(TUESDAY), NOW);
    const streak = await db.streaks.get(profile.id);
    expect(streak).toMatchObject({ currentStreak: 3, lastSessionDate: new Date(NOW) });
    expect(streak?.longestStreak).toBeGreaterThanOrEqual(3);
  });

  it('rejoins also when the run before it was broken long ago', async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    await rewards.earn(profile.id, endedAt(MONDAY - 14 * DAY), MONDAY - 14 * DAY);
    await rewards.earn(profile.id, endedAt(TUESDAY), TUESDAY);
    await rewards.earn(profile.id, endedAt(MONDAY), NOW);
    expect(await db.streaks.get(profile.id)).toMatchObject({ currentStreak: 2, longestStreak: 2 });
  });

  it('a day already counted, or one with a weekday still missed after it, changes neither number', async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    await rewards.earn(profile.id, endedAt(MONDAY), MONDAY);
    await rewards.earn(profile.id, endedAt(THURSDAY), THURSDAY);
    for (const late of [TUESDAY, MONDAY]) {
      await rewards.earn(profile.id, endedAt(late), THURSDAY);
      expect(await db.streaks.get(profile.id)).toMatchObject({ currentStreak: 1, longestStreak: 1 });
    }
    // Wednesday closes the gap, and a second sitting of it adds nothing
    await rewards.earn(profile.id, endedAt(NOW), THURSDAY);
    expect(await db.streaks.get(profile.id)).toMatchObject({ currentStreak: 4, longestStreak: 4 });
    await rewards.earn(profile.id, endedAt(NOW), THURSDAY);
    expect(await db.streaks.get(profile.id)).toMatchObject({ currentStreak: 4, longestStreak: 4 });
  });

  it('never lowers a stored count longer than the session logs can show', async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    await rewards.earn(profile.id, endedAt(MONDAY), MONDAY);
    const restored = (await db.streaks.get(profile.id))!;
    await db.streaks.put({ ...restored, currentStreak: 10, longestStreak: 12, lastSessionDate: new Date(NOW) });
    await rewards.earn(profile.id, endedAt(TUESDAY), NOW);
    expect(await db.streaks.get(profile.id)).toMatchObject({ currentStreak: 10, longestStreak: 12 });
  });

  it("the week counts each sitting once on the day it was answered", async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    const count = async (date: string) =>
      (await db.streaks.get(profile.id))?.weeklyProgress.find((d) => d.date === date)?.sessionCount;
    await rewards.earn(profile.id, endedAt(MONDAY), MONDAY);
    expect(await count('2026-03-02')).toBe(1);
    await rewards.earn(profile.id, endedAt(MONDAY), MONDAY);
    expect(await count('2026-03-02')).toBe(2);
    // begun before midnight, finished on Tuesday: it is Tuesday's alone
    const midnight = new Date('2026-03-03T00:00:00.000Z').getTime();
    await rewards.earn(profile.id, { ...endedAt(midnight + 30_000), startedAt: midnight - 30_000 } as Earning, TUESDAY);
    expect([await count('2026-03-02'), await count('2026-03-03')]).toEqual([2, 1]);
  });
});

describe('coins come from the price list (AC1)', () => {
  it('PRICES: mastered and step pay 1 coin, set pays 3', () => {
    expect(PRICES.mastered.coins).toBe(1);
    expect(PRICES.step.coins).toBe(1);
    expect(PRICES.set.coins).toBe(3);
  });

  it('mastered and step pay 1 coin, set pays 3, each a coin row with its subject and source', async () => {
    const { rewards, profile, ready, events } = setup();
    await ready;
    const m = await rewards.earn(profile.id, { kind: 'mastered', subject: 'maths', label: '4 × 7 made fast', once: 'maths:times:4x7:fast' }, NOW);
    const s = await rewards.earn(profile.id, { kind: 'step', subject: 'maths', label: 'A step', once: 'maths:step:1' }, NOW);
    const t = await rewards.earn(profile.id, { kind: 'set', subject: 'maths', label: '×4 made solid', once: 'maths:times:x4:solid' }, NOW);
    expect([m.coins, s.coins, t.coins]).toEqual([PRICES.mastered.coins, PRICES.step.coins, PRICES.set.coins]);
    expect([m.units, s.units, t.units]).toEqual([0, 0, 0]);
    expect((await db.coinBalances.get(profile.id))?.coins).toBe(5);
    const rows = await db.coinTransactions.where('profileId').equals(profile.id).toArray();
    expect(rows.map((r) => [r.reason, r.amount, r.subject, r.source, r.description]).sort()).toEqual([
      ['mastered', 1, 'maths', 'maths:times:4x7:fast', '4 × 7 made fast'],
      ['set', 3, 'maths', 'maths:times:x4:solid', '×4 made solid'],
      ['step', 1, 'maths', 'maths:step:1', 'A step'],
    ]);
    expect(events.filter((e) => e.type === 'coins:earned').map((e) => e.payload)).toEqual([
      { profileId: profile.id, amount: 1, reason: 'mastered' },
      { profileId: profile.id, amount: 1, reason: 'step' },
      { profileId: profile.id, amount: 3, reason: 'set' },
    ]);
  });

  it("Spelling's word mastered keeps its row as it always was: 'word-mastered' with the word's id", async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    const earned = await rewards.earn(profile.id, { kind: 'mastered', subject: 'spelling', label: 'Mastered "cat"', wordId: 'w1' }, NOW);
    expect(earned.coins).toBe(1);
    const rows = await db.coinTransactions.where('profileId').equals(profile.id).toArray();
    expect(rows.map((r) => [r.reason, r.amount, r.wordId, r.description])).toEqual([['word-mastered', 1, 'w1', 'Mastered "cat"']]);
  });

  it("Spelling's two steps keep their reasons: 'all-learning' and 'all-familiar'", async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    await rewards.earn(profile.id, { kind: 'step', subject: 'spelling', label: 'All words reached Learning stage', once: 'all-learning' }, NOW);
    await rewards.earn(profile.id, { kind: 'step', subject: 'spelling', label: 'All words reached Familiar stage', once: 'all-familiar' }, NOW);
    const rows = await db.coinTransactions.where('profileId').equals(profile.id).toArray();
    expect(rows.map((r) => r.reason).sort()).toEqual(['all-familiar', 'all-learning']);
  });
});

describe('the ledger pays a `once` one time only (AC1)', () => {
  it('an earning with a once id pays the first time and nothing the second', async () => {
    const { rewards, profile, ready, events } = setup();
    await ready;
    const earning: Earning = { kind: 'set', subject: 'maths', label: '×4 made solid', once: 'maths:times:x4:solid' };
    expect((await rewards.earn(profile.id, earning, NOW)).coins).toBe(3);
    expect((await rewards.earn(profile.id, earning, NOW)).coins).toBe(0);
    expect((await db.coinBalances.get(profile.id))?.coins).toBe(3);
    expect(await db.coinTransactions.count()).toBe(1);
    expect(events.filter((e) => e.type === 'coins:earned')).toHaveLength(1);
  });

  it('a once is kept per child', async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    const earning: Earning = { kind: 'set', subject: 'maths', label: '×4 made solid', once: 'maths:times:x4:solid' };
    await rewards.earn(profile.id, earning, NOW);
    expect((await rewards.earn('another-child', earning, NOW)).coins).toBe(3);
  });

  it("a mastered with no once pays each time, as a word mastered always has", async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    const earning: Earning = { kind: 'mastered', subject: 'spelling', label: 'Mastered "cat"', wordId: 'w1' };
    await rewards.earn(profile.id, earning, NOW);
    expect((await rewards.earn(profile.id, earning, NOW)).coins).toBe(1);
  });

  it("a coin row from before ('word-mastered' with a wordId, 'all-learning', 'all-familiar') counts as already paid", async () => {
    const { rewards, profile, ready } = setup();
    await ready;
    const row = (id: string, reason: CoinTransaction['reason'], wordId?: string): CoinTransaction => ({
      id, profileId: profile.id, amount: 1, reason, description: id, wordId, createdAt: new Date(NOW - 86_400_000),
    });
    await db.coinTransactions.bulkPut([
      row('a', 'word-mastered', 'w1'),
      row('b', 'all-learning'),
      row('c', 'all-familiar'),
    ]);
    const paid = await Promise.all([
      rewards.earn(profile.id, { kind: 'mastered', subject: 'spelling', label: 'Mastered "cat"', wordId: 'w1', once: masteredWordOnce('w1') }, NOW),
      rewards.earn(profile.id, { kind: 'step', subject: 'spelling', label: 'All words reached Learning stage', once: 'all-learning' }, NOW),
      rewards.earn(profile.id, { kind: 'step', subject: 'spelling', label: 'All words reached Familiar stage', once: 'all-familiar' }, NOW),
    ]);
    expect(paid.map((p) => p.coins)).toEqual([0, 0, 0]);
    // Another word mastered is not paid by w1's row
    const other = await rewards.earn(profile.id, { kind: 'mastered', subject: 'spelling', label: 'Mastered "dog"', wordId: 'w2', once: masteredWordOnce('w2') }, NOW);
    expect(other.coins).toBe(1);
    expect(await db.coinTransactions.count()).toBe(4);
  });
});

describe('the engine draws nothing (AC4)', () => {
  it('no file in src/rewards imports a .tsx file, src/worlds, src/shell or a screen of src/features', () => {
    const root = resolve(__dirname, '../..');
    const dir = join(root, 'src/rewards');
    const files = readdirSync(dir).filter((f) => /\.tsx?$/.test(f));
    expect(files.sort()).toEqual(['earn.ts', 'index.ts', 'ledger.ts', 'prices.ts']);
    const bad: string[] = [];
    for (const f of files) {
      const source = readFileSync(join(dir, f), 'utf8');
      const specs = [...source.matchAll(/(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
      for (const spec of specs) {
        if (!spec.startsWith('.')) continue;
        const base = resolve(dir, spec);
        const target = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]
          .find((p) => existsSync(p) && /\.tsx?$/.test(p));
        const rel = target ? relative(root, target) : spec;
        const screenOfFeatures = rel.startsWith('src/features/')
          && (rel.endsWith('.tsx') || rel.endsWith('/index.ts')); // a barrel of src/features carries its screens
        if (!target || rel.endsWith('.tsx') || rel.startsWith('src/worlds/') || rel.startsWith('src/shell/') || screenOfFeatures) {
          bad.push(`${f} -> ${rel}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
