// mw-r3lxnc9.146: a child whose rows could not be loaded was drawn with the words, lists, stats and coins of the child open
// before him, and a read begun for that child and finished late was drawn the same way. The real hook (and once the whole app)
// over the real data layer; only the failed or held read is made.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { AppProvider } from '../../src/shell/app-context';
import { Shell } from '../../src/shell/Shell';
import { useApp } from '../../src/shell/app-state';
import { useLearner } from '../../src/shell/use-learner';
import { forgetTrail } from '../../src/shell/last-route';
import { db } from '../../src/data/db';
import {
  learningProgressRepo,
  profileRepo,
  statsRepo,
  streakRepo,
  testResultRepo,
  wordListRepo,
  wordRepo,
} from '../../src/data/repositories';
import { addWordsToList } from '../../src/features/word-lists/add-words';
import { earnCoinForMastery } from '../../src/core/spaced-rep';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import type { Profile } from '../../src/contracts/types';
import { fromHome } from '../support/from-home';
import { leaveTheDoor } from '../support/leave-the-door';

async function child(name: string): Promise<Profile> {
  return profileRepo.create({
    name,
    avatar: 'dragon-forge-1',
    themeId: 'dragon-forge',
    createdAt: new Date(),
    settings: { ...DEFAULT_SETTINGS },
    status: 'active',
  });
}

/** A child with one row of everything a load reads: a list, its word and stats, a streak, progress, a test and a coin. */
async function childWithRows(name: string, word: string): Promise<Profile> {
  const profile = await child(name);
  const list = await wordListRepo.createWithWords(
    {
      profileId: profile.id,
      name: `${name}'s ${word} words`,
      language: 'en',
      testDate: null,
      createdAt: new Date(),
      source: 'manual',
      active: true,
      archived: false,
    },
    (listId) => addWordsToList({ listId, profileId: profile.id, words: [word] }),
  );
  const [stored] = await wordRepo.getByProfileId(profile.id);
  await streakRepo.recordSession(profile.id, new Date(), 2);
  await learningProgressRepo.save({
    id: `${profile.id}:${stored.id}`,
    profileId: profile.id,
    wordId: stored.id,
    wordListId: list.id,
    stage: 0,
    consecutiveSuccesses: 0,
    consecutiveFailures: 0,
    mastered: false,
    totalAttempts: 1,
    totalErrors: 0,
    lastAttemptAt: new Date(),
    createdAt: new Date(),
  });
  await testResultRepo.create({
    wordListId: list.id,
    profileId: profile.id,
    testDate: new Date(),
    recordedAt: new Date(),
    wordResults: [],
    calculatedPercent: 100,
    overridePercent: null,
    finalPercent: 100,
  });
  await earnCoinForMastery(profile.id, stored.id, word);
  return profile;
}

const openLearner = () => {
  const landing = { current: null };
  const setView = () => {};
  return renderHook(() => useLearner(setView, landing));
};

type Hook = ReturnType<typeof openLearner>['result'];

const select = (result: Hook, profile: Profile) => act(() => result.current.selectProfile(profile));

const rows = (result: Hook) => {
  const { allWords, allStats, wordLists, streakData, learningProgress, testResults, coinBalance } = result.current;
  return { allWords, allStats, wordLists, streakData, learningProgress, testResults, coinBalance };
};

const NOTHING = {
  allWords: [],
  allStats: [],
  wordLists: [],
  streakData: null,
  learningProgress: [],
  testResults: [],
  coinBalance: null,
};

/** Every row kind of this child is held, and it is his. */
function expectRowsOf(result: Hook, profile: Profile): void {
  const held = rows(result);
  for (const list of [held.allWords, held.allStats, held.wordLists, held.learningProgress, held.testResults]) {
    expect(list.map((row) => row.profileId)).toEqual([profile.id]);
  }
  expect(held.streakData?.profileId).toBe(profile.id);
  expect(held.coinBalance?.profileId).toBe(profile.id);
}

/** The first call of a read for this child waits for `release`; every other call goes straight through. */
function holdFirst<T>(read: (profileId: string) => Promise<T>, profileId: string) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let waiting = true;
  const spy = async (id: string): Promise<T> => {
    if (waiting && id === profileId) {
      waiting = false;
      await held;
    }
    return read(id);
  };
  return { spy, release: () => release() };
}

/** The word read refused for one child. */
function refuseWordsOf(profile: Profile) {
  const real = wordRepo.getByProfileId.bind(wordRepo);
  return vi.spyOn(wordRepo, 'getByProfileId').mockImplementation(async (id) => {
    if (id === profile.id) throw new Error('UnknownError: the read failed');
    return real(id);
  });
}

beforeEach(async () => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  forgetTrail();
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
  await db.delete();
  await db.open();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
afterAll(() => db.close());

describe("a child's rows that cannot be loaded", () => {
  it('leaves nothing of the child before: no words, lists, stats, streak, test results or coins', async () => {
    const ann = await childWithRows('Ann', 'ant');
    const ben = await child('Ben');
    const { result } = openLearner();
    await select(result, ann);
    expectRowsOf(result, ann);

    refuseWordsOf(ben);
    await select(result, ben);

    expect(result.current.activeProfile?.id).toBe(ben.id);
    expect(rows(result)).toEqual(NOTHING);
  });

  it('keeps what is held when the same child is loaded again', async () => {
    const ann = await childWithRows('Ann', 'ant');
    const { result } = openLearner();
    await select(result, ann);

    refuseWordsOf(ann);
    await select(result, ann);

    expectRowsOf(result, ann);
    expect(result.current.wordLists.map((l) => l.name)).toEqual(["Ann's ant words"]);
  });

  it("is not shown on My Words as the list of the child before", async () => {
    const ann = await childWithRows('Ann', 'ant');
    const ben = await child('Ben');
    localStorage.setItem('sf-last-profile', ann.id);
    function GoHome() {
      const { go } = useApp();
      return <button onClick={() => go('home')}>go home</button>;
    }
    render(
      <AppProvider>
        <Shell />
        <GoHome />
      </AppProvider>,
    );
    await leaveTheDoor();
    await fromHome('my-words');
    await screen.findByText("Ann's ant words");

    refuseWordsOf(ben);
    fireEvent.click(screen.getByText('go home'));
    await fromHome('profiles');
    fireEvent.click(await screen.findByRole('button', { name: /^Ben/ }));
    await screen.findByText(/Hello! I am your tutor/);
    await leaveTheDoor();
    await fromHome('my-words');

    await screen.findByRole('heading', { name: 'Word Lists' });
    expect(screen.queryByText("Ann's ant words")).not.toBeInTheDocument();
  });
});

describe('a read finished after another child was opened', () => {
  it("drops a refresh begun for the child before", async () => {
    const ann = await childWithRows('Ann', 'ant');
    const ben = await childWithRows('Ben', 'bee');
    const { result } = openLearner();
    await select(result, ann);

    const { spy, release } = holdFirst(wordRepo.getByProfileId.bind(wordRepo), ann.id);
    vi.spyOn(wordRepo, 'getByProfileId').mockImplementation(spy);
    let refresh: Promise<void> = Promise.resolve();
    act(() => {
      refresh = result.current.refreshListData();
    });
    await select(result, ben);
    await act(async () => {
      release();
      await refresh;
    });

    expectRowsOf(result, ben);
  });

  it('drops a load begun for the child before', async () => {
    const ann = await childWithRows('Ann', 'ant');
    const ben = await childWithRows('Ben', 'bee');
    const { result } = openLearner();

    const { spy, release } = holdFirst(wordRepo.getByProfileId.bind(wordRepo), ann.id);
    vi.spyOn(wordRepo, 'getByProfileId').mockImplementation(spy);
    let first: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.selectProfile(ann);
    });
    await select(result, ben);
    await act(async () => {
      release();
      await first;
    });

    expect(result.current.activeProfile?.id).toBe(ben.id);
    expectRowsOf(result, ben);
  });

  it('drops the stats read again after a word was learned', async () => {
    const ann = await childWithRows('Ann', 'ant');
    const ben = await childWithRows('Ben', 'bee');
    const { result } = openLearner();
    await select(result, ann);
    const wordId = result.current.allWords[0].id;

    const { spy, release } = holdFirst(statsRepo.getByProfileId.bind(statsRepo), ann.id);
    vi.spyOn(statsRepo, 'getByProfileId').mockImplementation(spy);
    let learned: Promise<void> = Promise.resolve();
    act(() => {
      learned = result.current.handleWordMasteredInLearning(wordId);
    });
    await select(result, ben);
    await act(async () => {
      release();
      await learned;
    });

    expectRowsOf(result, ben);
  });

  it('does not show the balance left to the child before after a coin was spent', async () => {
    const ann = await childWithRows('Ann', 'ant');
    const ben = await childWithRows('Ben', 'bee');
    const { result } = openLearner();
    await select(result, ann);
    const spend = result.current.handleSpendCoin;

    // Ben is open before Ann's spend is in.
    let spent: Promise<boolean> = Promise.resolve(false);
    await act(async () => {
      const opened = result.current.selectProfile(ben);
      spent = spend();
      await Promise.all([opened, spent]);
    });

    expect(await spent).toBe(true);
    expectRowsOf(result, ben);
  });
});

describe('selectProfile', () => {
  it('is the same function after a change of child, so the boot runs once', async () => {
    const ann = await childWithRows('Ann', 'ant');
    const ben = await child('Ben');
    const { result } = openLearner();
    const before = result.current.selectProfile;
    await select(result, ann);
    await select(result, ben);
    expect(result.current.selectProfile).toBe(before);
  });
});
