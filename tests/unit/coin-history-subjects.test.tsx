// mw-9m54psq.7: the screens that read coins and sittings name Math as they name Spelling. The coin history lists a Math coin by its label beside a Spelling one;
// the day's detail says 'Math' and its count of answers for a sitting whose log has subject 'maths', where it says words for Spelling; the Games gate names both
// subjects. Design: docs/kestrel-home.md, 'What is kept' and 'Games'.
import { describe, it, expect, beforeEach } from 'vitest';
import { execSync } from 'node:child_process';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { coinTransactionRepo } from '../../src/data/repositories/coin-transaction-repo';
import { CoinHistory } from '../../src/features/dashboard/coin-history';
import { DayDetailView } from '../../src/features/dashboard/day-detail-view';
import { PracticeGames } from '../../src/features/practice/practice-games';
import { madeSolidLabel } from '../../src/worlds/maths/maths-earnings';
import type { Profile, SessionLog, Word, WordStats } from '../../src/contracts/types';

const NOW = new Date('2026-12-18T09:00:00Z');
const profile = { id: 'p1', name: 'Sam', avatar: 'monster-lab-1', themeId: 'monster-lab', createdAt: NOW, settings: {}, status: 'active' } as unknown as Profile;

function log(over: Partial<SessionLog>): SessionLog {
  return {
    id: 's1', profileId: 'p1', startedAt: new Date('2026-12-18T09:00:00'), endedAt: new Date('2026-12-18T09:10:00'),
    wordsAttempted: 10, wordsCorrect: 8, engagementScore: 0.8, endReason: 'completed', rewardEarned: null, ...over,
  };
}

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('the coin history names a Math coin (AC2)', () => {
  it("shows '×10 made solid' for a Math coin beside a Spelling one", async () => {
    await coinTransactionRepo.create('p1', 1, 'word-mastered', 'Mastered "cat"', 'w1');
    await coinTransactionRepo.create('p1', 3, 'set', madeSolidLabel(10), undefined, { subject: 'maths', source: 'maths:times:x10:solid' });
    render(
      <CoinHistory
        profileId="p1"
        coinBalance={{ profileId: 'p1', coins: 4, totalEarned: 4, totalSpent: 0, updatedAt: NOW }}
        allStats={[]}
        activeWordCount={0}
        onBack={() => undefined}
        onNavigate={() => undefined}
        onAddWords={() => undefined}
      />,
    );
    expect(await screen.findByText('×10 made solid')).toBeTruthy();
    expect(screen.getByText('Mastered "cat"')).toBeTruthy();
    // a Math coin's badge says what it was, not the raw reason; the Spelling one keeps its own
    const row = screen.getByText('×10 made solid').closest('div')!.parentElement as HTMLElement;
    expect(within(row).getByText('Math')).toBeTruthy();
    expect(within(row).queryByText('set')).toBeNull();
  });
});

describe("the day's detail says Math for a Math sitting (AC2)", () => {
  it("says 'Math' and its count of answers, and never 'words'", async () => {
    render(<DayDetailView profileId="p1" dateKey="2026-12-18" sessions={[log({ subject: 'maths', wordsAttempted: 10, wordsCorrect: 7 })]} onBack={() => undefined} />);
    expect(await screen.findByText(/Math: 10 answers/)).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(/Loading/)).toBeNull());
    expect(document.body.textContent).not.toMatch(/words/i);
  });

  it("says 'Math: 1 answer' for one, and keeps words for a Spelling sitting", async () => {
    render(
      <DayDetailView
        profileId="p1"
        dateKey="2026-12-18"
        sessions={[log({ id: 'a', subject: 'maths', wordsAttempted: 1, wordsCorrect: 1 }), log({ id: 'b', wordsAttempted: 6, wordsCorrect: 5 })]}
        onBack={() => undefined}
      />,
    );
    expect(await screen.findByText(/Math: 1 answer\b/)).toBeTruthy();
    expect(screen.getByText('Words attempted').previousSibling?.textContent).toBe('6');
    expect(screen.getByText('Math answers').previousSibling?.textContent).toBe('1');
  });
});

describe('the Games gate names both subjects (AC3)', () => {
  // a word he has learned, so the games are offered and a game's start meets the gate
  const cat: Word = { id: 'w1', listId: 'l1', profileId: 'p1', text: 'cat', phonemes: [], syllables: [], patterns: [], imageUrl: null, imageCached: false, createdAt: NOW };
  const catStats = {
    id: 's1', wordId: 'w1', profileId: 'p1', lastAsked: null, timesAsked: 1, timesWrong: 0, timesStruggledRight: 0, timesEasyRight: 0, consecutiveCorrect: 1,
    consecutiveWrong: 0, longestCorrectStreak: 1, currentBucket: 'familiar', nextReviewDate: NOW, difficultyScore: 0.5, techniqueHistory: [],
  } as WordStats;

  const gate = async (coins: number) => {
    await db.wordStats.put(catStats);
    return render(
      <PracticeGames
        profile={profile}
        activeList={null}
        allWords={[cat]}
        coinBalance={{ profileId: 'p1', coins, totalEarned: coins, totalSpent: 0, updatedAt: NOW }}
        allMastered={false}
        onSpendCoin={async () => true}
        onSessionEnd={() => undefined}
        onBack={() => undefined}
      />,
    );
  };

  it('with no coins, its line names Spelling and Math', async () => {
    await gate(0);
    fireEvent.click(await screen.findByRole('button', { name: /Word Relay Race/ }));
    expect(await screen.findByText('No Coins!')).toBeTruthy();
    const line = screen.getByText(/Spelling/);
    expect(line.textContent).toMatch(/Math/);
  });

  it('with a coin, the spend line names both subjects too, and the rule is the same', async () => {
    await gate(1);
    fireEvent.click(await screen.findByRole('button', { name: /Word Relay Race/ }));
    expect(await screen.findByText('Spend 1 Coin to Play?')).toBeTruthy();
    expect(screen.getByText(/Spelling/).textContent).toMatch(/Math/);
    expect(screen.getByText(/games are free/)).toBeTruthy();
  });

  it("no longer says 'Master more words to earn coins' anywhere in src", () => {
    let found = '';
    try {
      found = execSync('grep -rn "Master more words to earn coins" src', { encoding: 'utf8' });
    } catch {
      found = ''; // grep exits 1 when it finds nothing
    }
    expect(found).toBe('');
  });
});
