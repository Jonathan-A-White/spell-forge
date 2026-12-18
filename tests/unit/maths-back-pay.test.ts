// mw-9m54psq.7: what he already holds in Math is paid once, on the first open. owedEarnings (src/worlds/maths/maths-earnings.ts) is pure: from a
// child's keep and facts, the 'set' of every table solid now and the 'mastered' of every fact fast now, with the once ids the live path uses. The Shell
// puts them through `earn` when a child is loaded (src/shell/use-learner.ts), and the ledger pays each once. Design: docs/kestrel-home.md,
// 'What he already holds is paid, once'.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { useLearner } from '../../src/shell/use-learner';
import { rewardTracker } from '../../src/features/rewards/reward-tracker';
import { PRICES } from '../../src/rewards';
import { coinTransactionRepo } from '../../src/data/repositories/coin-transaction-repo';
import { mathsGraph, TIMES_TABLES, type MathsNode, type FactKnown } from '../../src/learn/maths';
import { owedEarnings, madeFastLabel, madeSolidLabel } from '../../src/worlds/maths/maths-earnings';
import type { Profile } from '../../src/contracts/types';

const RULE = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;
const NOW = new Date('2026-12-18T09:00:00Z');

const solidTries = (): boolean[] => Array.from({ length: RULE.of }, () => true);
const oneShort = (): boolean[] => Array.from({ length: RULE.right - 1 }, () => true);

const fast = (): FactKnown => ({ last: [true, true], review: { step: 2, due: NOW.getTime(), lastWhen: NOW.getTime(), lapses: 0, rights: 2 }, ms: [900, 800], fast: true } as unknown as FactKnown);
const known = (): FactKnown => ({ last: [true], review: { step: 1, due: NOW.getTime(), lastWhen: NOW.getTime(), lapses: 0, rights: 1 } } as unknown as FactKnown);

const profile = { id: 'p1', name: 'Sam', avatar: 'monster-lab-1', themeId: 'monster-lab', createdAt: NOW, settings: {}, status: 'active' } as unknown as Profile;

function hold(keep: Record<string, unknown> | null, facts: Record<string, unknown> | null): void {
  if (keep) localStorage.setItem(`sf-maths-keep:${profile.id}`, JSON.stringify({ placement: null, tries: {}, ...keep }));
  if (facts) localStorage.setItem(`sf-maths-facts:${profile.id}`, JSON.stringify({ times: {}, ...facts }));
}

const twoTablesThreeFacts = (): void =>
  hold(
    { tables: [4, 10, 11], tableTries: { '4': solidTries(), '10': solidTries(), '11': oneShort() } },
    { facts: { '4x7': fast(), '2x3': fast(), '6x6': fast(), '5x5': known() } },
  );

describe('owedEarnings: what he holds now, as earnings (AC1)', () => {
  it('is the set of every table solid and the mastered of every fact fast, with the live path\'s once ids and labels', () => {
    const owed = owedEarnings(
      { tableTries: { '4': solidTries(), '10': solidTries(), '11': oneShort() } },
      { facts: { '4x7': fast(), '2x3': fast(), '5x5': known() }, times: {} },
    );
    expect(owed).toEqual([
      { kind: 'set', subject: 'maths', label: madeSolidLabel(4), once: 'maths:times:x4:solid' },
      { kind: 'set', subject: 'maths', label: madeSolidLabel(10), once: 'maths:times:x10:solid' },
      { kind: 'mastered', subject: 'maths', label: madeFastLabel('4x7'), once: 'maths:times:4x7:fast' },
      { kind: 'mastered', subject: 'maths', label: madeFastLabel('2x3'), once: 'maths:times:2x3:fast' },
    ]);
  });

  it('is nothing for a child with no tries and no fast fact, or with nothing kept at all', () => {
    expect(owedEarnings({}, { facts: {}, times: {} })).toEqual([]);
    expect(owedEarnings({ tableTries: { '3': oneShort() } }, { facts: { '3x3': known() }, times: {} })).toEqual([]);
  });
});

describe('a child loaded with Math already held (AC1)', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    localStorage.clear();
    rewardTracker.resetAll();
    await db.profiles.put(profile);
  });

  const load = async (twice = false) => {
    const { result } = renderHook(() => useLearner(vi.fn(), { current: null }));
    await act(async () => {
      await result.current.selectProfile(profile);
      if (twice) await result.current.selectProfile(profile);
    });
    return result;
  };

  it('pays 2 tables solid and 3 facts fast on the first load, one transaction each, named; a second load pays nothing', async () => {
    twoTablesThreeFacts();
    const result = await load();
    const total = 2 * PRICES.set.coins + 3 * PRICES.mastered.coins;
    await waitFor(() => expect(result.current.coinBalance?.coins).toBe(total));
    const rows = await coinTransactionRepo.getByProfileId(profile.id);
    expect(rows).toHaveLength(5);
    expect(rows.every((row) => row.subject === 'maths')).toBe(true);
    expect(rows.map((row) => row.description).sort()).toEqual(
      [madeSolidLabel(4), madeSolidLabel(10), madeFastLabel('4x7'), madeFastLabel('2x3'), madeFastLabel('6x6')].sort(),
    );
    expect(rows.map((row) => row.source).sort()).toEqual(
      ['maths:times:x4:solid', 'maths:times:x10:solid', 'maths:times:4x7:fast', 'maths:times:2x3:fast', 'maths:times:6x6:fast'].sort(),
    );

    await load(true);
    expect(await coinTransactionRepo.getByProfileId(profile.id)).toHaveLength(5);
    expect((await db.coinBalances.get(profile.id))?.coins).toBe(total);
  });

  it('pays a child with neither nothing', async () => {
    hold({ tables: [2], tableTries: { '2': oneShort() } }, { facts: { '2x2': known() } });
    await load();
    expect(await coinTransactionRepo.getByProfileId(profile.id)).toHaveLength(0);
    hold(null, null);
    localStorage.clear();
    await load();
    expect(await coinTransactionRepo.getByProfileId(profile.id)).toHaveLength(0);
  });
});
