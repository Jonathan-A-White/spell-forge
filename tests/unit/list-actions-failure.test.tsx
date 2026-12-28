// mw-r3lxnc9.53: a change to a word list that fails to save said nothing. The Spelling world's list screens are drawn over the real
// handlers (src/shell/use-lists.ts) and the real data layer; only the failed write is made.
import { useCallback, useEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { db } from '../../src/data/db';
import { activityProgressRepo } from '../../src/data/repositories/activity-progress-repo';
import { statsRepo } from '../../src/data/repositories/stats-repo';
import { testResultRepo } from '../../src/data/repositories/test-result-repo';
import { wordListRepo } from '../../src/data/repositories/word-list-repo';
import { wordRepo } from '../../src/data/repositories/word-repo';
import { AppContext, type AppState } from '../../src/shell/app-state';
import { SpellingWorld } from '../../src/shell/screens/spelling';
import { useLists } from '../../src/shell/use-lists';
import type { Learner } from '../../src/shell/use-learner';
import type { ViewId } from '../../src/shell/worlds';
import type { TestResult, Word, WordList, WordStats } from '../../src/contracts/types';
import { paulProfile } from '../fixtures/profiles';

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    start(_camera: unknown, _config: unknown, onScan: (text: string) => void) {
      onScan('SF:{"v":1,"n":"Scanned","w":["cat","dog"]}');
      return Promise.resolve();
    }
    getState() {
      return 1;
    }
    stop() {
      return Promise.resolve();
    }
  },
}));

const list: WordList = {
  id: 'list-1',
  profileId: paulProfile.id,
  name: 'Week 1',
  language: 'en',
  testDate: new Date(2026, 0, 2),
  createdAt: new Date(2026, 0, 1),
  source: 'manual',
  active: true,
  archived: false,
};
const old: WordList = { ...list, id: 'list-old', name: 'Old list', testDate: null, active: false, archived: true };
const word: Word = {
  id: 'word-1',
  listId: list.id,
  profileId: paulProfile.id,
  text: 'bridge',
  phonemes: [],
  syllables: [],
  patterns: [],
  imageUrl: null,
  imageCached: false,
  createdAt: new Date(2026, 0, 1),
};

/** The open child's lists as the app holds them: read again when a handler asks. */
function Screen({ at }: { at: ViewId }) {
  const [view, setView] = useState<ViewId>(at);
  const [data, setData] = useState<{ wordLists: WordList[]; allWords: Word[]; allStats: WordStats[]; testResults: TestResult[] }>();
  const refreshListData = useCallback(async () => {
    const [wordLists, allWords, allStats, testResults] = await Promise.all([
      wordListRepo.getByProfileId(paulProfile.id),
      wordRepo.getByProfileId(paulProfile.id),
      statsRepo.getByProfileId(paulProfile.id),
      testResultRepo.getByProfileId(paulProfile.id),
    ]);
    setData({ wordLists, allWords, allStats, testResults });
  }, []);
  useEffect(() => void db.open().then(refreshListData), [refreshListData]);
  const learner = { activeProfile: paulProfile, allStats: data?.allStats ?? [], refreshListData } as unknown as Learner;
  const lists = useLists(learner, setView);
  if (!data) return null;
  const app = {
    ...data,
    ...lists,
    activeProfile: paulProfile,
    learningProgress: [],
    setView,
    goBack: () => setView('word-lists'),
    ocrManager: {},
    audioManager: {},
  };
  return (
    <AppContext.Provider value={app as unknown as AppState}>
      <SpellingWorld view={view} />
    </AppContext.Provider>
  );
}

const button = (name: string | RegExp) => screen.findByRole('button', { name });
const tap = async (name: string | RegExp) => fireEvent.click(await button(name));
const menu = async (name: string, item: string) => {
  await tap(`Actions for ${name}`);
  await tap(item);
};
/** The list's card, which is a button that opens it. */
const openList = async () => fireEvent.click(await screen.findByText('Week 1'));
const type = (placeholder: string | RegExp, value: string) => fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

async function says(text: string): Promise<void> {
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(text);
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.queryByText(/QuotaExceededError/)).not.toBeInTheDocument();
}

const full = () => new Error('QuotaExceededError');
const names = async () => (await db.wordLists.toArray()).map((l) => l.name).sort();
const texts = async () => (await db.words.toArray()).map((w) => w.text).sort();

beforeEach(async () => {
  localStorage.clear();
  await db.delete();
  await db.open();
  await db.profiles.add({ ...paulProfile });
  await db.wordLists.bulkAdd([{ ...list }, { ...old }]);
  await db.words.add({ ...word });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SAVE = 'The list could not be saved, so please try again.';

describe('saving a list', () => {
  it('a new list: says so, keeps what he typed and leaves no half list', async () => {
    vi.spyOn(statsRepo, 'create').mockRejectedValue(full());
    render(<Screen at="list-editor" />);
    await screen.findByRole('heading', { name: 'New Word List' });
    type('e.g., Week 12', 'Week 2');
    type(/knight/, 'light');
    await tap('Save');
    await says(SAVE);
    expect(screen.getByDisplayValue('Week 2')).toBeInTheDocument();
    expect(screen.getByDisplayValue('light')).toBeInTheDocument();
    expect(await names()).toEqual(['Old list', 'Week 1']);
    expect(await texts()).toEqual(['bridge']);
  });

  it('an edited list: says so and stays in the editor', async () => {
    vi.spyOn(wordListRepo, 'update').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Edit');
    type(/knight/, 'bridge\nlight');
    await tap('Save');
    await says(SAVE);
    expect(screen.getByRole('heading', { name: 'Edit List' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/knight/)).toHaveValue('bridge\nlight');
  });

  it('a list saved for a first photo: says so in plain words, not the error’s own', async () => {
    vi.spyOn(wordListRepo, 'create').mockRejectedValue(full());
    render(<Screen at="list-editor" />);
    const input = await screen.findByTestId('camera-file-input');
    fireEvent.change(input, { target: { files: [new File(['x'], 'sheet.png', { type: 'image/png' })] } });
    await says(SAVE);
  });
});

describe('the list of lists', () => {
  it('delete', async () => {
    vi.spyOn(wordListRepo, 'delete').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Delete');
    fireEvent.click(screen.getByTestId('delete-confirm-btn'));
    await says('The list could not be deleted, so please try again.');
    expect(screen.getByText('Week 1')).toBeInTheDocument();
  });

  it('archive', async () => {
    vi.spyOn(wordListRepo, 'archive').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Archive');
    await says('The list could not be archived, so please try again.');
  });

  it('unarchive', async () => {
    vi.spyOn(wordListRepo, 'unarchive').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await menu('Old list', 'Unarchive');
    await says('The list could not be unarchived, so please try again.');
  });

  it('a delete that is saved is not told as failed when the lists cannot be read again', async () => {
    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Delete');
    vi.spyOn(wordListRepo, 'getByProfileId').mockRejectedValue(full());
    fireEvent.click(screen.getByTestId('delete-confirm-btn'));
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(await names()).toEqual(['Old list']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('a QR import', () => {
  it('says so, and leaves no half list to be taken for the whole one', async () => {
    const create = statsRepo.create.bind(statsRepo);
    vi.spyOn(statsRepo, 'create').mockImplementationOnce(create).mockRejectedValue(full());
    render(<Screen at="qr-import" />);
    fireEvent.click(await screen.findByTestId('qr-import-confirm'));
    await says('The list could not be imported, so please try again.');
    expect(await names()).toEqual(['Old list', 'Week 1']);
    expect(await texts()).toEqual(['bridge']);
  });
});

describe('the words of a list', () => {
  it('add: says so, keeps the typed word and leaves no half word', async () => {
    vi.spyOn(statsRepo, 'create').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await openList();
    type('Add a word...', 'light');
    await tap('Add');
    await says('The word could not be added, so please try again.');
    expect(screen.getByPlaceholderText('Add a word...')).toHaveValue('light');
    expect(await texts()).toEqual(['bridge']);
  });

  it('change: says so, and the field comes back with what he typed', async () => {
    vi.spyOn(wordRepo, 'update').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await openList();
    await tap('Edit word: bridge');
    fireEvent.change(screen.getByDisplayValue('bridge'), { target: { value: 'bridges' } });
    await tap('Save');
    await says('The word could not be saved, so please try again.');
    expect(screen.getByDisplayValue('bridges')).toBeInTheDocument();
  });

  it('delete', async () => {
    vi.spyOn(wordRepo, 'delete').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await openList();
    await tap('Delete bridge');
    fireEvent.click(within(screen.getByText('Delete Word?').parentElement!).getByRole('button', { name: 'Delete' }));
    await says('The word could not be deleted, so please try again.');
    expect(screen.getByRole('button', { name: 'Edit word: bridge' })).toBeInTheDocument();
  });
});

describe('test results', () => {
  const missed: Omit<WordStats, 'id'> = {
    wordId: word.id,
    profileId: paulProfile.id,
    lastAsked: null,
    timesAsked: 5,
    timesWrong: 0,
    timesStruggledRight: 0,
    timesEasyRight: 5,
    consecutiveCorrect: 5,
    consecutiveWrong: 0,
    longestCorrectStreak: 5,
    currentBucket: 'mastered',
    nextReviewDate: new Date(2026, 0, 1),
    difficultyScore: 0.5,
    techniqueHistory: [],
  };
  const save = async (mark = 'All Correct') => {
    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Record Test Results');
    await tap(mark);
    await tap('Save Results');
  };
  const SENTENCE = 'The test results could not be saved, so please try again.';

  it('says so and stays on the marks', async () => {
    vi.spyOn(testResultRepo, 'create').mockRejectedValue(full());
    await save();
    await says(SENTENCE);
    expect(screen.getByRole('heading', { name: 'Record Test Results' })).toBeInTheDocument();
  });

  it('leaves no result behind when the list past its test cannot be archived, so a second try adds one', async () => {
    await statsRepo.create({ ...missed });
    const bucket = async () => (await db.wordStats.toArray())[0].currentBucket;
    const archive = vi.spyOn(wordListRepo, 'archive').mockRejectedValue(full());
    await save('All Wrong');
    await says(SENTENCE);
    expect(await db.testResults.count()).toBe(0);
    expect(await bucket()).toBe('mastered');
    archive.mockRestore();
    await tap('Save Results');
    await vi.waitFor(async () => expect(await db.testResults.count()).toBe(1));
    await vi.waitFor(async () => expect((await db.wordLists.get(list.id))?.archived).toBe(true));
    expect(await bucket()).toBe('familiar');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

// mw-r3lxnc9.104: a save of several writes is one transaction. The write that fails stays failing, as on a phone whose storage is
// full, so nothing can be put back by hand: what was written has to be rolled back by the database.
describe('a save that fails midway leaves the phone as it was', () => {
  const stats = (wordId: string): WordStats => ({
    id: `stats-${wordId}`,
    wordId,
    profileId: paulProfile.id,
    lastAsked: null,
    timesAsked: 5,
    timesWrong: 0,
    timesStruggledRight: 0,
    timesEasyRight: 5,
    consecutiveCorrect: 5,
    consecutiveWrong: 0,
    longestCorrectStreak: 5,
    currentBucket: 'mastered',
    nextReviewDate: new Date(2026, 0, 1),
    difficultyScore: 0.5,
    techniqueHistory: [],
  });
  const allStats = () => db.wordStats.orderBy('id').toArray();
  const places = async () => (await db.activityProgress.toArray()).map((p) => p.activityType).sort();
  const failAfterOne = () => {
    const create = statsRepo.create.bind(statsRepo);
    return vi.spyOn(statsRepo, 'create').mockImplementationOnce(create).mockRejectedValue(full());
  };

  beforeEach(async () => {
    await db.wordStats.add(stats(word.id));
    await activityProgressRepo.save(paulProfile.id, 'learning', { at: 3 });
    await activityProgressRepo.save(paulProfile.id, 'practice', { at: 5 });
  });

  it('a test result: no result and every stat as before, so a second try counts it once', async () => {
    await db.words.add({ ...word, id: 'word-2', text: 'light' });
    await db.wordStats.add(stats('word-2'));
    const before = await allStats();
    const real = statsRepo.update.bind(statsRepo);
    const update = vi.spyOn(statsRepo, 'update').mockImplementationOnce(real).mockRejectedValue(full());

    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Record Test Results');
    await tap('All Wrong');
    await tap('Save Results');

    await says('The test results could not be saved, so please try again.');
    expect(update.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(await db.testResults.count()).toBe(0);
    expect(await allStats()).toEqual(before);
    update.mockRestore();
    await tap('Save Results');
    await waitFor(async () => expect((await db.wordLists.get(list.id))?.archived).toBe(true));
    expect(await db.testResults.count()).toBe(1);
  });

  it('a new list: no list, word or stats row is left, and his saved places stay', async () => {
    const before = await allStats();
    failAfterOne();
    render(<Screen at="list-editor" />);
    await screen.findByRole('heading', { name: 'New Word List' });
    type('e.g., Week 12', 'Week 2');
    type(/knight/, 'light\nnight');
    await tap('Save');

    await says(SAVE);
    expect(await names()).toEqual(['Old list', 'Week 1']);
    expect(await texts()).toEqual(['bridge']);
    expect(await allStats()).toEqual(before);
    expect(await places()).toEqual(['learning', 'practice']);
  });

  it('a QR list: no list, word or stats row is left, and his saved places stay', async () => {
    const before = await allStats();
    failAfterOne();
    render(<Screen at="qr-import" />);
    fireEvent.click(await screen.findByTestId('qr-import-confirm'));

    await says('The list could not be imported, so please try again.');
    expect(await names()).toEqual(['Old list', 'Week 1']);
    expect(await texts()).toEqual(['bridge']);
    expect(await allStats()).toEqual(before);
    expect(await places()).toEqual(['learning', 'practice']);
  });

  it('an edited list: name, words and stats as before, and a second try gives every word its stats', async () => {
    const before = await allStats();
    const create = failAfterOne();
    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Edit');
    fireEvent.change(screen.getByDisplayValue('Week 1'), { target: { value: 'Week 1b' } });
    type(/knight/, 'light\nnight');
    await tap('Save');

    await says(SAVE);
    expect(await names()).toEqual(['Old list', 'Week 1']);
    expect(await texts()).toEqual(['bridge']);
    expect(await allStats()).toEqual(before);
    create.mockRestore();
    await tap('Save');
    await waitFor(async () => expect(await names()).toEqual(['Old list', 'Week 1b']));
    await waitFor(async () => expect(await texts()).toEqual(['light', 'night']));
    const rows = await allStats();
    expect(rows.map((s) => s.wordId).sort()).toEqual((await db.words.toArray()).map((w) => w.id).sort());
  });

  it('a delete that cannot clear his saved places deletes nothing', async () => {
    vi.spyOn(activityProgressRepo, 'clear').mockRejectedValue(full());
    render(<Screen at="word-lists" />);
    await menu('Week 1', 'Delete');
    fireEvent.click(screen.getByTestId('delete-confirm-btn'));

    await says('The list could not be deleted, so please try again.');
    expect(await names()).toEqual(['Old list', 'Week 1']);
    expect(await texts()).toEqual(['bridge']);
    expect(await db.wordStats.count()).toBe(1);
  });
});
