// mw-r3lxnc9.112: the chosen word, list and test result were kept when the child changed, so Back after switching drew the
// other child's list.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { AppProvider } from '../../src/shell/app-context';
import { Shell } from '../../src/shell/Shell';
import { useApp } from '../../src/shell/app-state';
import { useLists } from '../../src/shell/use-lists';
import type { Learner } from '../../src/shell/use-learner';
import { forgetTrail } from '../../src/shell/last-route';
import { db } from '../../src/data/db';
import { profileRepo, wordListRepo } from '../../src/data/repositories';
import { addWordsToList } from '../../src/features/word-lists/add-words';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import type { Profile, TestResult, WordList } from '../../src/contracts/types';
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

// A tutor "go" answer reaches the shell as an id; this stands in for the tutor's way Home from the list.
function GoHome() {
  const { go } = useApp();
  return <button onClick={() => go('home')}>go home</button>;
}

const back = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener('popstate', () => resolve(), { once: true });
        window.history.back();
      }),
  );

beforeEach(async () => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  forgetTrail();
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
  await db.delete();
  await db.open();
});

afterEach(cleanup);
afterAll(() => db.close());

describe('Back after a change of child', () => {
  it("does not draw the list the child before had open", async () => {
    const ann = await child('Ann');
    await child('Ben');
    await wordListRepo.createWithWords(
      {
        profileId: ann.id,
        name: "Ann's ant words",
        language: 'en',
        testDate: null,
        createdAt: new Date(),
        source: 'manual',
        active: true,
        archived: false,
      },
      (listId) => addWordsToList({ listId, profileId: ann.id, words: ['ant'] }),
    );
    localStorage.setItem('sf-last-profile', ann.id);
    render(
      <AppProvider>
        <Shell />
        <GoHome />
      </AppProvider>,
    );

    await leaveTheDoor();
    await fromHome('my-words');
    fireEvent.click(await screen.findByText("Ann's ant words"));
    await screen.findByRole('heading', { name: "Ann's ant words" });

    fireEvent.click(screen.getByText('go home'));
    await fromHome('profiles');
    fireEvent.click(await screen.findByRole('button', { name: /^Ben/ }));
    await screen.findByText(/Hello! I am your tutor/);

    // back through: who is learning, Ann's Home, Ann's list
    await back();
    await screen.findByRole('heading', { name: 'Who is learning?' });
    await back();
    await screen.findByRole('heading', { name: 'Hey, Ben!' });
    await back();
    expect(screen.queryByText("Ann's ant words")).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Hey, Ben!' })).toBeInTheDocument();
  });

  it('drops every choice made for the child before', () => {
    const learnerFor = (id: string) =>
      ({ activeProfile: { id } as Profile, allStats: [], refreshListData: async () => {} }) as unknown as Learner;
    const setView = () => {};
    const { result, rerender } = renderHook(({ id }) => useLists(learnerFor(id), setView), {
      initialProps: { id: 'ann' },
    });
    const list = { id: 'l1', profileId: 'ann', name: 'Week 1' } as WordList;
    act(() => {
      result.current.setEditingList(list);
      result.current.setViewingList(list);
      result.current.setViewingTestResult({ id: 't1', profileId: 'ann' } as TestResult);
      result.current.setPracticeWordFilter(new Set(['w1']));
      result.current.setSelectedWordId('w1');
    });

    // the same child, loaded again (a restore from backup): what he chose stays
    rerender({ id: 'ann' });
    expect(result.current.viewingList).toBe(list);

    rerender({ id: 'ben' });
    expect(result.current).toMatchObject({
      editingList: null,
      viewingList: null,
      viewingTestResult: null,
      practiceWordFilter: null,
      selectedWordId: null,
    });
  });
});
