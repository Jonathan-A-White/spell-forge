// mw-r3lxnc9.124: an unfinished activity is kept as he goes, so he can take it up again, and nobody waits for that write. When the browser refused it
// (storage full, database closing) every answer threw an unhandled rejection. Each screen is played one step with the write refused: nothing is thrown, the
// screen stays on the activity and says nothing (on purpose: he did not ask for the write), and the failure is logged.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { activityProgressRepo } from '../../src/data/repositories/activity-progress-repo';
import { DEFAULT_SETTINGS } from '../../src/accessibility';
import { createInitialProgress } from '../../src/core/learning';
import { LearningScreen } from '../../src/features/learning';
import { PracticeGames } from '../../src/features/practice/practice-games';
import { PracticeScreen } from '../../src/features/practice/practice-screen';
import { QuizScreen } from '../../src/features/practice/quiz-screen';
import type { AudioManager } from '../../src/audio/manager';
import type { Profile, Word, WordList, WordStats } from '../../src/contracts/types';

const NOW = new Date('2026-12-18T09:00:00Z');
const profile: Profile = {
  id: 'p1', name: 'Kid', avatar: 'fox', themeId: 'dragon-forge', createdAt: NOW, settings: { ...DEFAULT_SETTINGS },
};
const list: WordList = {
  id: 'l1', profileId: 'p1', name: 'Unit', language: 'en', testDate: null, createdAt: NOW, source: 'manual', active: true, archived: false,
};
const word = (id: string, text: string): Word => ({
  id, listId: 'l1', profileId: 'p1', text, phonemes: [], syllables: [], patterns: [], imageUrl: null, imageCached: false, createdAt: NOW,
});
const WORDS = [word('w1', 'cat'), word('w2', 'dog')];
const statsFor = (wordId: string): WordStats => ({
  id: `s-${wordId}`, wordId, profileId: 'p1', lastAsked: null, timesAsked: 1, timesWrong: 0, timesStruggledRight: 0, timesEasyRight: 0, consecutiveCorrect: 1,
  consecutiveWrong: 0, longestCorrectStreak: 1, currentBucket: 'familiar', nextReviewDate: NOW, difficultyScore: 0.5, techniqueHistory: [],
}) as WordStats;

function fakeAudio(): AudioManager {
  return {
    sayWord: vi.fn().mockResolvedValue(undefined),
    sayWordSlowly: vi.fn().mockResolvedValue(undefined),
    spellWord: vi.fn().mockResolvedValue(undefined),
    sayThenSpell: vi.fn().mockResolvedValue(undefined),
    isBusy: vi.fn(() => false),
    runExclusive: vi.fn(async (action: () => Promise<void>) => {
      await action();
      return true;
    }),
    onBusyChange: vi.fn(() => () => {}),
  };
}

const gameProps = {
  profile,
  activeList: null,
  allWords: WORDS,
  coinBalance: { profileId: 'p1', coins: 0, totalEarned: 0, totalSpent: 0, updatedAt: NOW },
  allMastered: true,
  onSpendCoin: async () => true,
  onSessionEnd: () => undefined,
  onBack: () => undefined,
};

const unhandled: unknown[] = [];
const onUnhandled = (reason: unknown) => void unhandled.push(reason);
let logged: ReturnType<typeof vi.spyOn>;

/** Long enough for Node to have told of a rejection nobody took. */
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 30))));

const refused = () => new DOMException('The quota has been exceeded.', 'QuotaExceededError');

// A plain function, never a vi.fn: a vitest spy listens to the promise it returns, which takes the rejection and hides the fault.
const real = { save: activityProgressRepo.save, clear: activityProgressRepo.clear };
function refuse(method: 'save' | 'clear'): unknown[][] {
  const calls: unknown[][] = [];
  activityProgressRepo[method] = ((...args: unknown[]) => {
    calls.push(args);
    return Promise.reject(refused());
  }) as never;
  return calls;
}

/** Type on a spelling field with the physical keyboard. */
function type(fieldName: string, text: string) {
  const field = screen.getByRole('textbox', { name: fieldName });
  for (const ch of text) fireEvent.keyDown(field, { key: ch });
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

async function expectQuietFailure() {
  await settle();
  expect(unhandled).toEqual([]);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(logged).toHaveBeenCalledWith(expect.stringContaining('unfinished activity'), expect.anything());
}

beforeEach(async () => {
  await db.delete();
  await db.open();
  await db.wordStats.bulkPut([statsFor('w1'), statsFor('w2')]);
  await db.learningProgress.bulkPut(WORDS.map((w) => createInitialProgress('p1', w.id, w.listId)));
  unhandled.length = 0;
  process.on('unhandledRejection', onUnhandled);
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  Object.assign(activityProgressRepo, real);
  process.off('unhandledRejection', onUnhandled);
  vi.restoreAllMocks();
});

describe('keeping an unfinished activity, with the write refused (mw-r3lxnc9.124)', () => {
  it('a quiz answer', async () => {
    const saves = refuse('save');
    render(<QuizScreen profile={profile} activeList={null} allWords={WORDS} onSessionEnd={() => undefined} onBack={() => undefined} />);
    await screen.findByRole('textbox', { name: 'Type your answer' });
    type('Type your answer', 'cat');
    click('Submit');

    await waitFor(() => expect(saves.length).toBeGreaterThan(0));
    await expectQuietFailure();
    expect(screen.getByRole('button', { name: 'Next Question' })).toBeTruthy();
  });

  it('a practice answer', async () => {
    const saves = refuse('save');
    render(
      <PracticeScreen
        profile={profile}
        activeList={null}
        allWords={WORDS}
        allStats={[statsFor('w1'), statsFor('w2')]}
        daysUntilTest={null}
        streakCount={0}
        onSessionEnd={() => undefined}
        onBack={() => undefined}
      />,
    );
    const hear = await screen.findByRole('button', { name: /Hear the word / });
    const asked = hear.getAttribute('aria-label')!.replace('Hear the word ', '');
    type('Type the spelling word', asked);
    click('Check');

    await screen.findByText('2 / 2');
    expect(saves.length).toBeGreaterThanOrEqual(2);
    await expectQuietFailure();
    expect(screen.getByRole('textbox', { name: 'Type the spelling word' })).toBeTruthy();
  });

  it('a learning step', async () => {
    await db.learningProgress.clear();
    await db.wordLists.put(list);
    await db.words.bulkPut(WORDS);
    const saves = refuse('save');
    render(<LearningScreen profile={profile} audioManager={fakeAudio()} onBack={() => undefined} />);
    const shown = await screen.findByLabelText('Word to learn');
    type('Type the spelling word', shown.textContent ?? '');
    click('Check');

    await screen.findByText(/Rep 2\/3/);
    await waitFor(() => expect(saves.length).toBeGreaterThanOrEqual(2));
    await expectQuietFailure();
    expect(screen.getByRole('textbox', { name: 'Type the spelling word' })).toBeTruthy();
  });

  it('a step in one game', async () => {
    await activityProgressRepo.save('p1', 'relay-race', {
      mode: 'relay-race', difficulty: 'medium',
      relayRace: { words: ['cat', 'dog'], currentIndex: 0, wordTimes: [], elapsedMs: 0, bestTimeMs: null, difficulty: 'easy' },
    });
    const saves = refuse('save');
    render(<PracticeGames {...gameProps} />);
    fireEvent.click(await screen.findByRole('button', { name: /Word Relay Race/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    for (const key of ['c', 'a', 't']) click(key);
    click('Go!');

    await waitFor(() => expect(saves.length).toBeGreaterThan(0));
    await expectQuietFailure();
    expect(screen.getByRole('button', { name: 'Back to Games' })).toBeTruthy();
  });

  it("the quiz's start-again tap, with the clear refused", async () => {
    await activityProgressRepo.save('p1', 'quiz', {
      quiz: {
        questions: [{ word: 'cat', type: 'fill-blank', prompt: 'Type the correct spelling:' }, { word: 'dog', type: 'fill-blank', prompt: 'Type the correct spelling:' }],
        currentIndex: 1,
        answers: [{ word: 'cat', userAnswer: 'cat', correct: true, questionType: 'fill-blank' }],
      },
    });
    const clears = refuse('clear');
    render(<QuizScreen profile={profile} activeList={null} allWords={WORDS} onSessionEnd={() => undefined} onBack={() => undefined} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start Fresh' }));

    expect(clears).toEqual([['p1', 'quiz']]);
    await screen.findByText('Question 1 of 2');
    await expectQuietFailure();
  });
});

describe('a caller that waits for the write is still told it failed (mw-r3lxnc9.124)', () => {
  it('save rejects', async () => {
    vi.spyOn(db.activityProgress, 'put').mockRejectedValue(refused());
    await expect(activityProgressRepo.save('p1', 'quiz', {})).rejects.toThrow('quota');
  });

  it('clear rejects', async () => {
    vi.spyOn(db.activityProgress, 'delete').mockRejectedValue(refused());
    await expect(activityProgressRepo.clear('p1', 'quiz')).rejects.toThrow('quota');
  });
});
