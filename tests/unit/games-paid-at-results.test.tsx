// mw-9m54psq.54: four games (Word Relay Race, Spell Catcher, Word Volcano, Letter Invasion) draw their own results screen. They used to pay only when its
// last button ("Done") was tapped, so leaving by "Back to Games" first paid nothing and wrote no log. Now a game is paid once, when its results are drawn
// (the quiz's way, quiz-screen.tsx), however he leaves them. Each game is played to its results through the real PracticeGames screen, with the game's
// own saved state putting it one step from the end; onSessionEnd stands for the log row and the earning (the Shell's handleSessionEnd writes the one and pays the other).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { activityProgressRepo } from '../../src/data/repositories/activity-progress-repo';
import { PracticeGames } from '../../src/features/practice/practice-games';
import { usePacksHeld } from '../../src/features/rewards/hatch-hold';
import type { ActivityType, Profile, Word, WordStats } from '../../src/contracts/types';

const NOW = new Date('2026-12-18T09:00:00Z');
const profile = {
  id: 'p1', name: 'Sam', avatar: 'monster-lab-1', themeId: 'monster-lab', createdAt: NOW,
  settings: { tapTargetSize: 44 }, status: 'active',
} as unknown as Profile;

const word = (id: string, text: string): Word => ({
  id, listId: 'l1', profileId: 'p1', text, phonemes: [], syllables: [], patterns: [], imageUrl: null, imageCached: false, createdAt: NOW,
});
const statsFor = (wordId: string): WordStats => ({
  id: `s-${wordId}`, wordId, profileId: 'p1', lastAsked: null, timesAsked: 1, timesWrong: 0, timesStruggledRight: 0, timesEasyRight: 0, consecutiveCorrect: 1,
  consecutiveWrong: 0, longestCorrectStreak: 1, currentBucket: 'familiar', nextReviewDate: NOW, difficultyScore: 0.5, techniqueHistory: [],
}) as WordStats;

/** A game, the card that opens it, its saved state one step from the end, and the steps from there to its results screen. */
interface Game {
  name: string;
  card: RegExp;
  activityType: ActivityType;
  word: string;
  saved: Record<string, unknown>;
  toResults: () => Promise<void>;
  lastButton: string;
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const clickLetter = (letter: string) => {
  const tile = screen.getAllByRole('button').find((b) => b.textContent === letter.toUpperCase() && !(b as HTMLButtonElement).disabled);
  if (!tile) throw new Error(`no tile for ${letter}`);
  fireEvent.click(tile);
};

const GAMES: Game[] = [
  {
    name: 'word-relay-race',
    card: /Word Relay Race/,
    activityType: 'relay-race',
    word: 'cat',
    saved: {
      mode: 'relay-race', difficulty: 'medium',
      relayRace: { words: ['cat'], currentIndex: 0, wordTimes: [], elapsedMs: 0, bestTimeMs: null, difficulty: 'easy' },
    },
    toResults: async () => {
      for (const key of ['c', 'a', 't']) click(key);
      click('Go!');
      await screen.findByRole('button', { name: 'Done' });
    },
    lastButton: 'Done',
  },
  {
    name: 'spell-catcher',
    card: /Spell Catcher/,
    activityType: 'spell-catcher',
    word: 'cat',
    saved: {
      mode: 'spell-catcher', difficulty: 'medium',
      spellCatcher: { words: ['cat'], currentWordIndex: 0, wordsCompleted: 1, totalScore: 3, nextLetterIndex: 3, lives: 2 },
    },
    toResults: async () => {
      click('See Results');
      await screen.findByText('Dive Complete!');
    },
    lastButton: 'Done',
  },
  {
    name: 'word-volcano',
    card: /Word Volcano/,
    activityType: 'word-volcano',
    word: 'at',
    saved: {
      mode: 'word-volcano', difficulty: 'medium',
      wordVolcano: { words: ['at'], currentWordIndex: 0, wordsCompleted: 0, totalScore: 0, mistakes: 0, hintsUsed: 0 },
    },
    toResults: async () => {
      clickLetter('a');
      clickLetter('t');
      click('See Results');
    },
    lastButton: 'Done',
  },
  {
    name: 'letter-invasion',
    card: /Letter Invasion/,
    activityType: 'letter-invasion',
    word: 'a',
    saved: {
      mode: 'letter-invasion', difficulty: 'medium',
      letterInvasion: { words: ['a'], currentWaveIndex: 0, wavesCleared: 0, totalScore: 0, nextLetterIndex: 0, shield: 3 },
    },
    toResults: async () => {
      // Math.random is 0 here, so the first invader is the target letter
      fireEvent.click(await screen.findByRole('button', { name: 'Shoot letter A' }));
      click('See Results');
    },
    lastButton: 'Done',
  },
];

function HoldProbe() {
  return <span data-testid="held">{usePacksHeld() ? 'held' : 'free'}</span>;
}

async function openToResults(game: Game, onSessionEnd: () => void) {
  await activityProgressRepo.save('p1', game.activityType, game.saved);
  render(
    <>
      <HoldProbe />
      <PracticeGames
        profile={profile}
        activeList={null}
        allWords={[word('w1', game.word)]}
        coinBalance={{ profileId: 'p1', coins: 0, totalEarned: 0, totalSpent: 0, updatedAt: NOW }}
        allMastered
        onSpendCoin={async () => true}
        onSessionEnd={onSessionEnd}
        onBack={() => undefined}
      />
    </>,
  );
  fireEvent.click(await screen.findByRole('button', { name: game.card }));
  fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
  await game.toResults();
}

beforeEach(async () => {
  await db.delete();
  await db.open();
  await db.wordStats.put(statsFor('w1'));
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe.each(GAMES)('$name is paid when its results are drawn', (game) => {
  it('leaving the results by "Back to Games" finds one earning', async () => {
    const onSessionEnd = vi.fn();
    await openToResults(game, onSessionEnd);
    await waitFor(() => expect(onSessionEnd).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Back to Games' }));
    await screen.findByText('Practice Games');
    expect(onSessionEnd).toHaveBeenCalledTimes(1);
    const log = onSessionEnd.mock.calls[0][0] as { profileId: string; endReason: string };
    expect(log.profileId).toBe('p1');
    expect(log.endReason).toBe('completed');
  });

  it("leaving the results by the game's own last button, and then going back, is still one earning", async () => {
    const onSessionEnd = vi.fn();
    await openToResults(game, onSessionEnd);
    await waitFor(() => expect(onSessionEnd).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: game.lastButton }));
    await screen.findByText('Game Complete!');
    fireEvent.click(screen.getByRole('button', { name: 'Back to Games' }));
    await screen.findByText('Practice Games');
    expect(onSessionEnd).toHaveBeenCalledTimes(1);
  });

  it('a game left half way writes no row and pays nothing, and its pack waits while it is played', async () => {
    const onSessionEnd = vi.fn();
    await activityProgressRepo.save('p1', game.activityType, game.saved);
    render(
      <>
        <HoldProbe />
        <PracticeGames
          profile={profile}
          activeList={null}
          allWords={[word('w1', game.word)]}
          coinBalance={{ profileId: 'p1', coins: 0, totalEarned: 0, totalSpent: 0, updatedAt: NOW }}
          allMastered
          onSpendCoin={async () => true}
          onSessionEnd={onSessionEnd}
          onBack={() => undefined}
        />
      </>,
    );
    fireEvent.click(await screen.findByRole('button', { name: game.card }));
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Back to Games' })).toBeTruthy());
    expect(screen.getByTestId('held').textContent).toBe('held');
    fireEvent.click(screen.getByRole('button', { name: 'Back to Games' }));
    await screen.findByText('Practice Games');
    expect(onSessionEnd).not.toHaveBeenCalled();
    expect(screen.getByTestId('held').textContent).toBe('free');
  });
});
