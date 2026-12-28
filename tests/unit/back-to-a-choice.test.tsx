// mw-r3lxnc9.113: Back or Forward to a screen drawn from a choice (the list editor, Practice on chosen words) after the
// choice is gone showed an empty new-list editor, or every word. The whole app is drawn over the real data layer; only
// Practice is replaced, by a screen that says which words it was given.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/App';
import { db } from '../../src/data/db';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { profileRepo } from '../../src/data/repositories/profile-repo';
import { wordListRepo } from '../../src/data/repositories/word-list-repo';
import { wordRepo } from '../../src/data/repositories/word-repo';
import { statsRepo } from '../../src/data/repositories/stats-repo';
import { forgetTrail } from '../../src/shell/last-route';
import { leaveTheDoor } from '../support/leave-the-door';

vi.mock('../../src/features/practice/practice-screen', () => ({
  PracticeScreen: ({ allWords, onBack }: { allWords: { text: string }[]; onBack: () => void }) => (
    <div>
      <p data-testid="practising">{allWords.map((w) => w.text).sort().join(' ')}</p>
      <button onClick={onBack}>Stop practice</button>
    </div>
  ),
}));

let profileId = '';

async function addList(): Promise<void> {
  const list = await wordListRepo.create({
    profileId, name: 'Week 12', language: 'en', testDate: null, createdAt: new Date(),
    source: 'manual', active: true, archived: false,
  });
  for (const [text, due] of [['cat', true], ['dog', false]] as const) {
    const word = await wordRepo.create({
      listId: list.id, profileId, text, phonemes: [], syllables: [], patterns: [],
      imageUrl: null, imageCached: false, createdAt: new Date(),
    });
    await statsRepo.create({
      wordId: word.id, profileId, lastAsked: null, timesAsked: 1, timesWrong: 0, timesStruggledRight: 0, timesEasyRight: 0,
      consecutiveCorrect: 0, consecutiveWrong: 0, longestCorrectStreak: 0, currentBucket: 'learning',
      nextReviewDate: new Date(Date.now() + (due ? -1 : 1) * 86_400_000), difficultyScore: 0.5, techniqueHistory: [],
    });
  }
}

/** A page life that opens on the screen he was last at. */
function open(route?: string): void {
  if (route) localStorage.setItem('sf-last-route', route);
  forgetTrail();
  render(<App />);
}

function reload(): void {
  cleanup();
  open();
}

/** Back or Forward, waited for: jsdom moves through its history later, as a browser does. */
const move = (delta: number) =>
  act(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener('popstate', () => resolve(), { once: true });
        window.history.go(delta);
      }),
  );
const back = () => move(-1);
const forward = () => move(1);

const tap = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }));
const shows = (name: string | RegExp) => screen.findByRole('heading', { name });
const home = () => shows(/^Hey, /);
const practising = () => screen.getByTestId('practising').textContent;

beforeEach(async () => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  await db.delete();
  await db.open();
  profileId = (await profileRepo.create({
    name: 'Rowan', avatar: 'dragon-forge-1', themeId: 'dragon-forge', createdAt: new Date(),
    settings: { ...DEFAULT_SETTINGS }, status: 'active',
  })).id;
  localStorage.setItem('sf-last-profile', profileId);
});
afterEach(cleanup);

async function editTheList(): Promise<void> {
  await tap('Actions for Week 12');
  await tap('Edit');
  await shows('Edit List');
}

/** The list he was editing, with its name and words, or Home; never an empty new-list editor. */
async function notANewList(): Promise<void> {
  await home();
  expect(screen.queryByRole('heading', { name: 'New Word List' })).not.toBeInTheDocument();
}

describe('the list editor on an existing list', () => {
  beforeEach(async () => {
    await addList();
    open('/spelling/word-lists');
    await editTheList();
  });

  it('after Cancel, Forward shows Home, not an empty new list', async () => {
    await tap('Cancel');
    await shows('Word Lists');
    await forward();
    await notANewList();
  });

  it('after the phone Back, Forward shows Home, not an empty new list', async () => {
    await back();
    await shows('Word Lists');
    await forward();
    await notANewList();
  });

  it('after Cancel and a reload, Forward shows Home, not an empty new list', async () => {
    await tap('Cancel');
    await shows('Word Lists');
    reload();
    await shows('Word Lists');
    await forward();
    await notANewList();
  });

  it('after a reload on the editor, Back and Forward show no empty new list', async () => {
    reload();
    await shows('Word Lists');
    await back();
    await forward();
    await shows('Word Lists');
  });

});

describe('a list left by the phone Back', () => {
  it('is not what "Add More Words" on Progress opens next', async () => {
    await addList();
    localStorage.setItem('sf-trail', JSON.stringify(['/spelling/progress', '/spelling/word-lists']));
    open();
    await editTheList();
    await back();
    await back();
    await tap('Add More Words');
    await shows('New Word List');
    expect(screen.queryByDisplayValue('Week 12')).not.toBeInTheDocument();
  });
});

async function backThenForwardShowsANewList(): Promise<void> {
  await shows('New Word List');
  await back();
  expect(screen.queryByRole('heading', { name: 'New Word List' })).not.toBeInTheDocument();
  await forward();
  await shows('New Word List');
}

describe('a new list, Back and Forward', () => {
  it('opened from Home', async () => {
    open();
    await leaveTheDoor();
    await tap(/Add your first spelling words/);
    await backThenForwardShowsANewList();
  });

  it('opened from the Spelling door', async () => {
    open('/spelling/spelling-door');
    await tap(/^Get Started!/);
    await backThenForwardShowsANewList();
  });

  it('opened from Add words on Coins', async () => {
    open('/rewards/coin-history');
    fireEvent.click((await screen.findAllByRole('button', { name: 'Add Words' }))[0]);
    await backThenForwardShowsANewList();
  });

  it('opened from + New, then after a reload', async () => {
    open('/spelling/word-lists');
    await tap('+ New');
    await shows('New Word List');
    await back();
    reload();
    // wait for the child to be loaded: before that no child's screen opens (mw-r3lxnc9.110)
    await shows('Word Lists');
    await forward();
    await shows('New Word List');
  });
});

describe('Practice on chosen words', () => {
  beforeEach(async () => {
    await addList();
    open('/spelling/spelling-door');
    await tap('1 due today');
    expect(practising()).toBe('cat');
  });

  it.each([['its own Back', () => tap('Stop practice')], ['the phone Back', back]])(
    'after %s, Forward shows Home, not every word',
    async (_, leave) => {
      await leave();
      await shows('Spelling');
      await forward();
      await home();
      expect(screen.queryByTestId('practising')).not.toBeInTheDocument();
    },
  );

  it('after a reload, Back and Forward never show every word as if it were those', async () => {
    reload();
    await screen.findByTestId('practising');
    await back();
    await shows('Spelling');
    await forward();
    await home();
  });

  it('leaves no words chosen behind for the next practice', async () => {
    await back();
    await tap(/^Progress/);
    await tap('Start Practice');
    expect(practising()).toBe('cat dog');
  });
});

describe('Practice on every word', () => {
  it('opens again on Forward', async () => {
    await addList();
    open('/spelling/progress');
    await tap('Start Practice');
    expect(practising()).toBe('cat dog');
    await back();
    await shows(/Progress/);
    await forward();
    expect((await screen.findByTestId('practising')).textContent).toBe('cat dog');
  });
});
