import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { LearningScreen } from '../../src/features/learning';
import { db } from '../../src/data/db';
import { DEFAULT_SETTINGS } from '../../src/accessibility';
import type { AudioManager } from '../../src/audio/manager';
import type { Profile, Word, WordList } from '../../src/contracts/types';

const profile: Profile = {
  id: 'p1',
  name: 'Kid',
  avatar: 'fox',
  themeId: 'dragon-forge',
  createdAt: new Date('2026-12-01'),
  settings: { ...DEFAULT_SETTINGS },
};

const list: WordList = {
  id: 'l1',
  profileId: 'p1',
  name: 'Unit',
  language: 'en',
  testDate: null,
  createdAt: new Date('2026-12-01'),
  source: 'manual',
  active: true,
  archived: false,
};

function makeWord(id: string, text: string): Word {
  return {
    id,
    listId: 'l1',
    profileId: 'p1',
    text,
    phonemes: [],
    syllables: [],
    patterns: [],
    imageUrl: null,
    imageCached: false,
    createdAt: new Date('2026-12-01'),
  };
}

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

/** Type a word on the screen's field with the physical keyboard, then press Check. */
function typeAndCheck(word: string) {
  const field = screen.getByRole('textbox', { name: 'Type the spelling word' });
  for (const ch of word) fireEvent.keyDown(field, { key: ch });
  fireEvent.click(screen.getByRole('button', { name: 'Check' }));
}

/** The panel toggles of the hints: one per shown hint. */
function hintToggles() {
  return screen.queryAllByRole('button', { name: /^(Show|Hide) (Sound It Out|Pattern Spotter|Memory Tricks)$/ });
}

const stageLabels = ['Full Word', '⅓ Hidden', '⅔ Hidden', 'Audio Only'];

/** Let the screen's background save (fake-indexeddb) finish, so the double-tap guard is open again. */
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 20))));

describe('LearningScreen on a word change (mw-0q5wy2n)', () => {
  let audio: AudioManager;

  beforeEach(async () => {
    await db.delete();
    await db.open();
    await db.profiles.put(profile);
    await db.wordLists.put(list);
    audio = fakeAudio();
  });

  afterEach(() => {
    cleanup();
  });

  async function openWith(words: string[]) {
    await db.words.bulkPut(words.map((text, i) => makeWord(`w${i + 1}`, text)));
    render(<LearningScreen profile={profile} audioManager={audio} onBack={() => {}} />);
    await screen.findByLabelText('Word to learn');
  }

  it("learn 'front' through every rep: each rep shows its own one hint, and 'let's' only its rep-1 hint", async () => {
    await openWith(['front', "let's"]);
    expect(screen.getByLabelText('Word to learn')).toHaveTextContent('front');
    // front goes through all its reps: 4 stages of 3 right answers
    for (let rep = 0; rep < 12; rep++) {
      typeAndCheck('front');
      if (rep === 11) break;
      const next = rep + 1;
      const label = `Stage ${Math.floor(next / 3) + 1}: ${stageLabels[Math.floor(next / 3)]} — Rep ${(next % 3) + 1}/3`;
      await waitFor(() => expect(document.body.textContent).toContain(label));
      // at Stage 1 every rep shows its own one hint, never the earlier reps' too
      if (next < 3) expect(hintToggles()).toHaveLength(1);
      await settle();
    }
    await waitFor(() => expect(screen.getByLabelText('Word to learn')).toHaveTextContent("let's"));
    expect(screen.getByText(/Stage 1: Full Word — Rep 1\/3/)).toBeInTheDocument();
    expect(hintToggles()).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Hide Sound It Out' })).toBeInTheDocument();
    expect(screen.getByText(/^Say it: /)).toHaveTextContent("Say it: le · t's");
    expect(document.body.textContent).not.toMatch(/frONt/i);
    expect(document.body.textContent).not.toMatch(/Words inside/);
    expect(document.body.textContent).not.toMatch(/front/i);
  });

  it('on a word change every per-word piece is the new word\'s: hints, tricky part, typed letters, Hear it', async () => {
    await openWith(['light', "let's"]);
    // light has a tricky part and its own hints
    expect(screen.getByText('Tricky part:')).toBeInTheDocument();
    expect(screen.getByLabelText('Word to learn')).toHaveTextContent('light');
    expect(audio.sayThenSpell).toHaveBeenLastCalledWith('light', 'en');
    // two letters of the next try are typed and left, then the word is tested out
    const field = screen.getByRole('textbox', { name: 'Type the spelling word' });
    fireEvent.keyDown(field, { key: 'l' });
    fireEvent.keyDown(field, { key: 'i' });
    expect(field).toHaveTextContent('li');
    fireEvent.click(screen.getByRole('button', { name: 'Test out of this word' }));
    // the test-out starts a fresh field
    expect(screen.getByRole('textbox', { name: 'Type the spelling word' })).not.toHaveTextContent('li');
    typeAndCheck('light');
    await waitFor(() => expect(screen.getByLabelText('Word to learn')).toHaveTextContent("let's"));
    await settle();

    // hints: the new word's rep-1 one only, none of light's
    expect(hintToggles()).toHaveLength(1);
    expect(document.body.textContent).not.toMatch(/light/i);
    // tricky part: let's has none, and light's is gone
    expect(screen.queryByText('Tricky part:')).toBeNull();
    // typed letters: the field is empty
    const next = screen.getByRole('textbox', { name: 'Type the spelling word' });
    expect(next).not.toHaveTextContent('l');
    expect(next).toHaveTextContent('Type the word...');
    // Hear it: said the new word on the change, and says it again on a tap
    expect(audio.sayThenSpell).toHaveBeenLastCalledWith("let's", 'en');
    (audio.sayThenSpell as ReturnType<typeof vi.fn>).mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Hear the word' }));
    await waitFor(() => expect(audio.sayThenSpell).toHaveBeenCalledWith("let's", 'en'));
    expect(audio.sayThenSpell).not.toHaveBeenCalledWith('light', 'en');
  });
});
