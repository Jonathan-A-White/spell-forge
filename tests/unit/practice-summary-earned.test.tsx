// mw-9m54psq.46: the end of a Spelling sitting (practice, a game, the quiz) says what it earned in one line (EarnedLine), and a creature
// that is done shows its pack opening there, never while a word is being asked (docs/kestrel-home.md, 'Where he sees it'). Each sitting
// is ended through the real Shell, so the line is what the Shell's own handleSessionEnd was paid. The one stand-in is the game itself
// (openGame draws a button that finishes it); everything round it is the app's.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { PracticeScreen } from '../../src/features/practice/practice-screen';
import { Shell } from '../../src/shell/Shell';
import { AppProvider } from '../../src/shell/app-context';
import { useApp } from '../../src/shell/app-state';
import { eventBus } from '../../src/shell/services';
import { forgetTrail } from '../../src/shell/last-route';
import type { ViewId } from '../../src/shell/worlds';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories';
import { themeProgressRepo } from '../../src/data/repositories/theme-progress-repo';
import { rewardTracker } from '../../src/features/rewards/reward-tracker';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import type { Profile, Word, WordStats } from '../../src/contracts/types';
import { leaveTheDoor } from '../support/leave-the-door';
import { installDialog } from '../support/dialog';

vi.mock('../../src/worlds/spelling/drill-forms', async (original) => {
  const real = await original<typeof import('../../src/worlds/spelling/drill-forms')>();
  return {
    ...real,
    openGame: (_form: unknown, _items: unknown, ctx: { onComplete: (r: { correct: number; total: number }) => void }) => (
      <button onClick={() => ctx.onComplete({ correct: 2, total: 2 })}>finish the game</button>
    ),
  };
});

const THEME = 'monster-lab'; // 2 energy a right word, 5 a sitting (plus the streak's length); a creature at 50

let restoreDialog: () => void;

beforeEach(async () => {
  localStorage.clear();
  forgetTrail();
  window.history.replaceState(null, '', '/');
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
  restoreDialog = installDialog();
  rewardTracker.resetAll();
  await db.delete();
  await db.open();
});
afterEach(async () => {
  cleanup();
  restoreDialog();
  // the app's last writes (saved progress, the creature) are not awaited by it: let them finish before the next test deletes the database
  await new Promise((resolve) => setTimeout(resolve, 100));
});

/** A child with one active list of `texts`, each already learned (so practice, the quiz and free games have them). */
async function child(texts: string[], progress = 0): Promise<Profile> {
  const profile = await profileRepo.create({
    name: 'Rowan', avatar: 'monster-lab-1', themeId: THEME, createdAt: new Date(), settings: { ...DEFAULT_SETTINGS }, status: 'active',
  });
  await db.wordLists.put({
    id: 'l1', profileId: profile.id, name: 'Week 1', language: 'en', testDate: null, createdAt: new Date(),
    source: 'manual', active: true, archived: false,
  });
  for (const [i, text] of texts.entries()) {
    const id = `w${i}`;
    await db.words.put({
      id, listId: 'l1', profileId: profile.id, text, phonemes: [], syllables: [], patterns: [], imageUrl: null,
      imageCached: false, createdAt: new Date(),
    } as Word);
    await db.wordStats.put({
      id: `s${i}`, wordId: id, profileId: profile.id, lastAsked: null, timesAsked: 1, timesWrong: 0, timesStruggledRight: 0,
      timesEasyRight: 0, consecutiveCorrect: 3, consecutiveWrong: 0, longestCorrectStreak: 3, currentBucket: 'mastered',
      nextReviewDate: new Date(), difficultyScore: 0.5, techniqueHistory: [],
    } as WordStats);
    await db.learningProgress.put({
      id: `${profile.id}:${id}`, profileId: profile.id, wordId: id, wordListId: 'l1', stage: 0, consecutiveSuccesses: 0,
      consecutiveFailures: 0, mastered: true, totalAttempts: 1, totalErrors: 0, lastAttemptAt: new Date(), createdAt: new Date(),
    });
  }
  if (progress > 0) await themeProgressRepo.saveProgress(profile.id, THEME, progress);
  return profile;
}

function Go({ id }: { id: ViewId }) {
  const { go } = useApp();
  return <button onClick={() => go(id)}>go there</button>;
}

/** The app as it opens, then on `view`. */
async function open(view: ViewId): Promise<void> {
  render(
    <AppProvider>
      <Shell />
      <Go id={view} />
    </AppProvider>,
  );
  await leaveTheDoor();
  await screen.findByText(/Hey, Rowan!/);
  fireEvent.click(screen.getByText('go there'));
}

const type = (box: HTMLElement, text: string): void => {
  for (const key of text) fireEvent.keyDown(box, { key });
  fireEvent.keyDown(box, { key: 'Enter' });
};

/** The word Practice is asking, from its 'Hear the word cat' button. */
const asked = async (not?: string): Promise<string> => {
  const name = await waitFor(() => {
    const word = screen.getByRole('button', { name: /^Hear the word / }).getAttribute('aria-label')!.replace('Hear the word ', '');
    expect(word).not.toBe(not);
    return word;
  });
  return name;
};

const spell = (word: string): void => type(screen.getByRole('textbox'), word);

async function practiceBothWords(): Promise<void> {
  const first = await asked();
  spell(first);
  spell(await asked(first));
  await screen.findByRole('button', { name: 'Keep Going' });
}

async function takeQuiz(): Promise<void> {
  const box = await screen.findByRole('textbox', { name: 'Type your answer' });
  type(box, 'cat');
  fireEvent.click(screen.getByRole('button', { name: 'See Results' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Done' }));
  await screen.findByRole('button', { name: 'Try Again' });
}

async function startGame(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: /Word Relay Race/ }));
  await screen.findByRole('button', { name: 'finish the game' });
}

async function finishGame(): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: 'finish the game' }));
  await screen.findByText('Game Complete!');
}

/** The one line, as a status, with these words. */
async function expectTheLine(words: string): Promise<void> {
  const line = await screen.findByTestId('earned-line');
  expect(line).toHaveAttribute('role', 'status');
  expect(line.textContent).toBe(words);
  expect(screen.getAllByTestId('earned-line')).toHaveLength(1);
  expect(screen.getAllByText(/You fed your monster/)).toHaveLength(1);
}

describe('the end of a Spelling sitting says what it earned (mw-9m54psq.46 AC1)', () => {
  it('practice: the summary says the units the sitting was paid, once', async () => {
    await child(['cat', 'dog']);
    await open('practice');
    await practiceBothWords();
    await expectTheLine('You fed your monster 6 energy. Today counts for your streak!');
  });

  it('the quiz: the same', async () => {
    await child(['cat']);
    await open('quiz');
    await takeQuiz();
    await expectTheLine('You fed your monster 5 energy.');
  });

  it('a game: the same, and Play Again takes the line away', async () => {
    await child(['cat', 'dog']);
    await open('practice-games');
    await startGame();
    await finishGame();
    await expectTheLine('You fed your monster 6 energy. Today counts for your streak!');
    fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));
    expect(screen.queryByTestId('earned-line')).toBeNull();
  });

  it.each([
    ['says nothing', () => undefined],
    ['paid nothing', async () => ({ units: 0, coins: 0, streakDay: false })],
  ])('a sitting whose handler %s shows no line', async (_how, onSessionEnd) => {
    const profile = await child(['cat']);
    const words = await db.words.toArray();
    render(
      <PracticeScreen
        profile={profile}
        activeList={(await db.wordLists.get('l1'))!}
        allWords={words}
        allStats={await db.wordStats.toArray()}
        daysUntilTest={null}
        streakCount={0}
        onSessionEnd={onSessionEnd}
        onBack={() => {}}
      />,
    );
    const quit = await screen.findByRole('button', { name: 'Quit session' });
    await act(async () => void fireEvent.click(quit));
    expect(screen.getByRole('button', { name: 'Keep Going' })).toBeInTheDocument();
    expect(screen.queryByTestId('earned-line')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('a creature that is done shows its pack at the end of the sitting, not while a word is asked (mw-9m54psq.46 AC2)', () => {
  const pack = (): HTMLElement | null => document.querySelector('dialog[data-hatch]');
  const packShows = async (): Promise<void> => {
    await waitFor(() => expect(pack()).not.toBeNull());
    expect(within(pack() as HTMLElement).getByText('Pack Opened!')).toBeInTheDocument();
  };
  /** A creature done by an earning in the middle of the round, said on the app's bus as earn says it. */
  const finishOneMidRound = (): void =>
    act(() =>
      eventBus.emit({
        type: 'reward:earned',
        payload: {
          themeId: THEME, unitsEarned: 2, milestoneReached: null, totalProgress: 0, creatureCompleted: true,
          packEarned: [{
            id: 'c1', profileId: 'p', themeId: THEME, name: 'Blorp', completedAt: new Date(0), totalBlocksUsed: 50, level: 1,
            rarity: 'rare', appearance: { bodyShape: 0, primaryColor: 0, accentColor: 1, eyes: 0, mouth: 0, extra: 0 }, packId: 'k',
          }],
        },
      }),
    );

  it('practice: a right word that finishes a creature waits for the summary', async () => {
    await child(['cat', 'dog'], 48);
    await open('practice');
    const first = await asked();
    spell(first);
    const second = await asked(first);
    await waitFor(async () => expect((await db.themeProgress.toArray())[0].totalProgress).toBe(0));
    expect(pack()).toBeNull();
    spell(second);
    await screen.findByRole('button', { name: 'Keep Going' });
    await packShows();
  });

  it('practice: a creature the sitting itself finishes shows over the summary', async () => {
    await child(['cat', 'dog'], 41); // 2 + 2 for the words, then 6 for the sitting
    await open('practice');
    const first = await asked();
    spell(first);
    const second = await asked(first);
    expect(pack()).toBeNull();
    spell(second);
    await screen.findByRole('button', { name: 'Keep Going' });
    await packShows();
  });

  it('the quiz: held while a word is asked, shown at its end', async () => {
    await child(['cat']);
    await open('quiz');
    await screen.findByRole('textbox', { name: 'Type your answer' });
    finishOneMidRound();
    expect(pack()).toBeNull();
    await takeQuiz();
    await packShows();
  });

  it('a game: held while it is played, shown at its end', async () => {
    await child(['cat', 'dog']);
    await open('practice-games');
    await startGame();
    finishOneMidRound();
    expect(pack()).toBeNull();
    await finishGame();
    await packShows();
  });
});
