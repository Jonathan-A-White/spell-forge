// handleUpdateWord and handleAddWordToList clean the text they are given (cleanWordText): a curly apostrophe is stored
// straight, whoever the caller is.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { db } from '../../src/data/db';
import { wordRepo } from '../../src/data/repositories/word-repo';
import { useLists } from '../../src/shell/use-lists';
import type { Learner } from '../../src/shell/use-learner';
import type { Profile, WordList } from '../../src/contracts/types';

const profile = { id: 'p1' } as Profile;
const list = { id: 'l1', profileId: 'p1', name: 'Week 1' } as WordList;

function setup() {
  const learner = {
    activeProfile: profile,
    allStats: [],
    refreshListData: vi.fn(async () => {}),
  } as unknown as Learner;
  return renderHook(() => useLists(learner, vi.fn()));
}

describe('useLists word text', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('handleAddWordToList stores a curly apostrophe straight', async () => {
    const { result } = setup();
    act(() => result.current.setViewingList(list));
    await act(async () => {
      await result.current.handleAddWordToList('  Let’s ');
    });
    const words = await wordRepo.getByListId('l1');
    expect(words.map((w) => w.text)).toEqual(["let's"]);
  });

  it('handleUpdateWord stores a curly apostrophe straight', async () => {
    const { result } = setup();
    act(() => result.current.setViewingList(list));
    await act(async () => {
      await result.current.handleAddWordToList('cat');
    });
    const [word] = await wordRepo.getByListId('l1');
    await act(async () => {
      await result.current.handleUpdateWord(word.id, 'let’s');
    });
    const words = await wordRepo.getByListId('l1');
    expect(words.map((w) => w.text)).toEqual(["let's"]);
  });
});
