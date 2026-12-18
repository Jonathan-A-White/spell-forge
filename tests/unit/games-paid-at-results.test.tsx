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
  /** The same save with the game finished, as a race that was saved after its results were drawn leaves it. */
  finished: Record<string, unknown>;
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
    finished: {
      mode: 'relay-race', difficulty: 'medium',
      relayRace: { words: ['cat'], currentIndex: 1, wordTimes: [{ word: 'cat', correct: true, timeMs: 900, stumbled: false }], elapsedMs: 900, bestTimeMs: null, difficulty: 'easy' },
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
    finished: {
      mode: 'spell-catcher', difficulty: 'medium',
      spellCatcher: { words: ['cat'], currentWordIndex: 1, wordsCompleted: 1, totalScore: 3, nextLetterIndex: 0, lives: 2 },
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
    finished: {
      mode: 'word-volcano', difficulty: 'medium',
      wordVolcano: { words: ['at'], currentWordIndex: 1, wordsCompleted: 1, totalScore: 3, mistakes: 0, hintsUsed: 0 },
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
    finished: {
      mode: 'letter-invasion', difficulty: 'medium',
      letterInvasion: { words: ['a'], currentWaveIndex: 1, wavesCleared: 1, totalScore: 3, nextLetterIndex: 0, shield: 3 },
    },
    toResults: async () => {
      // Math.random is 0 here, so the first invader is the target letter
      fireEvent.click(await screen.findByRole('button', { name: 'Shoot letter A' }));
      click('See Results');
    },
    lastButton: 'Done',
  },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

  // mw-9m54psq.56: a finished game saved itself again after the clear, so the next start found a save and opened with no coin asked.
  it.each(['Back to Games', 'Done'])('leaving the results by "%s" leaves no save behind, once the game\'s timers have run', async (leave) => {
    await openToResults(game, vi.fn());
    fireEvent.click(screen.getByRole('button', { name: leave }));
    await screen.findByText(leave === 'Done' ? 'Game Complete!' : 'Practice Games');
    await wait(300);
    expect(await db.activityProgress.toArray()).toEqual([]);
  });
});

describe.each(GAMES)('$name: the coin gate and a save', (game) => {
  function openGames() {
    render(
      <PracticeGames
        profile={profile}
        activeList={null}
        allWords={[word('w1', game.word), word('w2', 'zzz')]}
        coinBalance={{ profileId: 'p1', coins: 5, totalEarned: 5, totalSpent: 0, updatedAt: NOW }}
        allMastered={false}
        onSpendCoin={async () => true}
        onSessionEnd={() => undefined}
        onBack={() => undefined}
      />,
    );
  }

  it('a save that cannot be resumed (a finished game) shows the coin gate and opens no game until the coin is spent', async () => {
    await activityProgressRepo.save('p1', game.activityType, game.finished);
    openGames();
    fireEvent.click(await screen.findByRole('button', { name: game.card }));
    await screen.findByText('Spend 1 Coin to Play?');
    await wait(100);
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Back to Games' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Spend 1 Coin/ }));
    await waitFor(() => expect(screen.queryByText('Spend 1 Coin to Play?')).toBeNull());
    expect(await db.activityProgress.toArray()).toEqual([]);
  });

  it('a save that can be resumed still opens "Continue" with no coin asked', async () => {
    await activityProgressRepo.save('p1', game.activityType, game.saved);
    openGames();
    fireEvent.click(await screen.findByRole('button', { name: game.card }));
    await screen.findByRole('button', { name: 'Continue' });
    expect(screen.queryByText('Spend 1 Coin to Play?')).toBeNull();
  });
});

describe('a Word Relay Race left half way is still saved, and resumes where it was', () => {
  it('saves after the first of two words, and Continue opens it at the second', async () => {
    const props = {
      profile, activeList: null, allWords: [word('w1', 'cat'), word('w2', 'at')],
      coinBalance: { profileId: 'p1', coins: 0, totalEarned: 0, totalSpent: 0, updatedAt: NOW },
      allMastered: true, onSpendCoin: async () => true, onSessionEnd: () => undefined, onBack: () => undefined,
    };
    await activityProgressRepo.save('p1', 'relay-race', {
      mode: 'relay-race', difficulty: 'medium',
      relayRace: { words: ['cat', 'at'], currentIndex: 0, wordTimes: [], elapsedMs: 0, bestTimeMs: null, difficulty: 'easy' },
    });
    render(<PracticeGames {...props} />);
    fireEvent.click(await screen.findByRole('button', { name: /Word Relay Race/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    for (const key of ['c', 'a', 't']) click(key);
    click('Go!');
    await waitFor(async () => {
      const row = await activityProgressRepo.get('p1', 'relay-race');
      const race = (row?.state as { relayRace?: { currentIndex: number; wordTimes: unknown[] } } | undefined)?.relayRace;
      expect(race?.currentIndex).toBe(1);
      expect(race?.wordTimes).toHaveLength(1);
    });
    click('Back to Games');
    await screen.findByText('Practice Games');
    await wait(300);
    expect((await activityProgressRepo.get('p1', 'relay-race'))?.state).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: /Word Relay Race/ }));
    await screen.findByRole('button', { name: 'Continue' });
  });
});

// mw-9m54psq.57: a finished Word Search saved itself again after its save was cleared (it saved on every change of its found words, finished or not), so
// the next start found a save, offered "Continue" on a finished puzzle and asked no coin.
describe('Word Search: a finished puzzle leaves no save, a puzzle half way is kept', () => {
  const GRID = [
    ['c', 'a', 't', 'x'],
    ['q', 'q', 'q', 'q'],
    ['d', 'o', 'g', 'z'],
    ['q', 'q', 'q', 'q'],
  ];
  const placed = (word: string, row: number) => ({
    word, row, col: 0, direction: [0, 1] as [number, number], cells: [...word].map((_, i) => [row, i] as [number, number]),
  });
  const searchState = (foundWords: string[]) => ({
    mode: 'word-search', difficulty: 'medium',
    wordSearch: { grid: GRID, placed: [placed('cat', 0), placed('dog', 2)], foundWords, highlightedCells: [] },
  });
  // jsdom has no ResizeObserver, which the grid measures itself with
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const props = (coins: number, allMastered: boolean) => ({
    profile, activeList: null, allWords: [word('w1', 'cat'), word('w2', 'dog'), word('w3', 'zzz')],
    coinBalance: { profileId: 'p1', coins, totalEarned: coins, totalSpent: 0, updatedAt: NOW },
    allMastered, onSpendCoin: async () => true, onSessionEnd: () => undefined, onBack: () => undefined,
  });
  /** Drag over a row of the grid, from its first cell to the end of the word. */
  const findRow = (row: number, length: number) => {
    const cell = (c: number) => document.querySelector(`[data-row="${row}"][data-col="${c}"]`) as HTMLElement;
    fireEvent.mouseDown(cell(0));
    for (let c = 1; c < length; c++) fireEvent.mouseEnter(cell(c));
    fireEvent.mouseUp(cell(length - 1));
  };
  const openSaved = async (state: Record<string, unknown>, p: ReturnType<typeof props>) => {
    await activityProgressRepo.save('p1', 'word-search', state);
    render(<PracticeGames {...p} />);
    fireEvent.click(await screen.findByRole('button', { name: /Word Search/ }));
  };

  it('every word found, then the results, leaves no row in activityProgress', async () => {
    const onSessionEnd = vi.fn();
    await openSaved(searchState(['cat']), { ...props(0, true), onSessionEnd });
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    findRow(2, 3);
    await screen.findByText('Game Complete!');
    await wait(300);
    expect(onSessionEnd).toHaveBeenCalledTimes(1);
    expect(await db.activityProgress.toArray()).toEqual([]);
  });

  it('a save with every placed word found cannot be resumed: the coin gate shows, and the save is gone after', async () => {
    await openSaved(searchState(['cat', 'dog']), props(5, false));
    await screen.findByText('Spend 1 Coin to Play?');
    await wait(100);
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Spend 1 Coin/ }));
    await waitFor(() => expect(screen.queryByText('Spend 1 Coin to Play?')).toBeNull());
    expect(await db.activityProgress.toArray()).toEqual([]);
  });

  it('a save with some words still to find opens "Continue" with no coin asked', async () => {
    await openSaved(searchState(['cat']), props(5, false));
    await screen.findByRole('button', { name: 'Continue' });
    expect(screen.queryByText('Spend 1 Coin to Play?')).toBeNull();
  });

  it('a puzzle left half way is still saved with its found words, and resumes with them', async () => {
    await openSaved(searchState([]), props(0, true));
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    findRow(0, 3);
    await waitFor(async () => {
      const row = await activityProgressRepo.get('p1', 'word-search');
      expect((row?.state as { wordSearch?: { foundWords: string[] } }).wordSearch?.foundWords).toEqual(['cat']);
    });
    click('Back to Games');
    await screen.findByText('Practice Games');
    await wait(300);
    fireEvent.click(await screen.findByRole('button', { name: /Word Search/ }));
    await screen.findByText(/1 of 2 words found/);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText('Found: 1 / 2');
  });
});
