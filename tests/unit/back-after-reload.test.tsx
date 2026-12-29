// mw-r3lxnc9.111: after a reload on a screen that is not kept, Back shows the screen he came from, not Home.
import { useCallback, useEffect, useState } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useBackButton } from '../../src/hooks/use-back-button';
import { forgetTrail, isKeptView, restoreLastRoute, saveLastRoute } from '../../src/shell/last-route';
import { HOME_VIEW, TRANSIENT_VIEWS, viewRoute, type ViewId } from '../../src/shell/worlds';

/** The screens that draw from a choice a reload drops (src/shell/app-state.ts's canShow). */
const NEEDS_CHOICE: ViewId[] = ['word-detail', 'word-list-detail', 'record-test-results', 'test-result-detail'];

/** One page life, wired as app-state wires it; a reload has made no choice yet. */
function page(reloaded: boolean) {
  const hook = renderHook(() => {
    const [view, setView] = useState<ViewId>('loading');
    const canShow = useCallback((name: string) => !reloaded || !NEEDS_CHOICE.includes(name as ViewId), []);
    useBackButton(view, setView, HOME_VIEW, TRANSIENT_VIEWS as ViewId[], canShow, isKeptView);
    useEffect(() => {
      if (!TRANSIENT_VIEWS.includes(view)) saveLastRoute(viewRoute(view));
    }, [view]);
    return { view, setView };
  });
  return {
    view: () => hook.result.current.view,
    open: (view: ViewId) => act(() => hook.result.current.setView(view)),
    close: hook.unmount,
  };
}

/** He visits these, then reloads; boot opens on `lands`, or on the screen he was last at that is kept. */
async function reloadAfter(screens: ViewId[], lands?: ViewId) {
  const before = page(false);
  for (const screen of screens) await before.open(screen);
  before.close();
  forgetTrail();
  const he = page(true);
  await he.open(lands ?? restoreLastRoute());
  return he;
}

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
const named = () => (window.history.state as { sfView?: string } | null)?.sfView;

beforeEach(() => {
  localStorage.clear();
  forgetTrail();
  window.history.replaceState(null, '');
});

// Each page life still listens for popstate until it is taken down.
afterEach(cleanup);

// Every id of NOT_KEPT that has a history entry (loading and db-blocked never do), each as he reaches it.
const PATHS: [ViewId, ViewId[]][] = [
  ['profile-select', ['profile-select']],
  ['word-detail', ['word-detail']],
  ['word-list-detail', ['word-list-detail']],
  ['list-editor', ['list-editor']],
  ['record-test-results', ['word-list-detail', 'record-test-results']],
  ['test-result-detail', ['word-list-detail', 'record-test-results', 'test-result-detail']],
  ['onboarding', ['profile-select', 'onboarding']],
];

describe.each(PATHS)('a reload on %s', (_, over) => {
  it('lands him on the kept screen, and Back stays there until the one under it, not Home', async () => {
    const he = await reloadAfter(['home', 'progress', ...over]);
    expect(he.view()).toBe('progress');

    // an entry under it that can still be drawn (profile-select under onboarding) is opened as itself
    for (const under of [...over.slice(0, -1)].reverse()) {
      await back();
      expect(he.view()).toBe(NEEDS_CHOICE.includes(under) ? 'progress' : under);
    }
    await back();
    expect(he.view()).toBe('progress');
    await back();
    expect(he.view()).toBe('home');
  });
});

describe('what a reload keeps', () => {
  it('Forward, and Back from there', async () => {
    const he = await reloadAfter(['home', 'progress', 'word-detail']);
    await back();
    await forward();
    expect(he.view()).toBe('progress');
    expect(named()).toBe('progress');
    await back();
    await back();
    expect(he.view()).toBe('home');
  });

  it('the places he visited, for the next reopen', async () => {
    const he = await reloadAfter(['settings', 'home', 'progress', 'word-detail']);
    await back();
    await back();
    expect(he.view()).toBe('home');
    expect(JSON.parse(localStorage.getItem('sf-trail')!)).toEqual([viewRoute('settings'), viewRoute('home')]);
  });

  it('a second reload, two screens deep', async () => {
    const first = await reloadAfter(['home', 'progress', 'word-list-detail', 'record-test-results']);
    first.close();
    forgetTrail();
    const he = page(true);
    await he.open(restoreLastRoute());
    await back();
    expect(he.view()).toBe('progress');
  });
});

describe('a boot that opens on another screen than the kept one it finds (a share, the choice of child)', () => {
  it('leaves the entry as it is: Back goes to Home, as before', async () => {
    const he = await reloadAfter(['home', 'progress'], 'door');
    await back();
    expect(he.view()).toBe('home');
  });
});

// mw-r3lxnc9.127: the stored trail leaves places out, and a reload must not number the rest without them.
describe('a reload puts each stored place at its own history number', () => {
  const stored = () => JSON.parse(localStorage.getItem('sf-trail')!) as string[];
  const routes = (...ids: ViewId[]) => ids.map(viewRoute);

  it('two left out at the top: Back to Home keeps settings', async () => {
    const he = await reloadAfter(['settings', 'home', 'progress', 'word-list-detail', 'record-test-results']);
    await back();
    await back();
    await back();
    expect(he.view()).toBe('home');
    expect(stored()).toEqual(routes('settings', 'home'));
  });

  // One Back over two entries (a held Back button) lands on the word's entry, which cannot be drawn now and shows Home.
  // One entry at a time the view stays on Home there, so nothing is noted and the wrong numbers do not show.
  it('one left out in the middle: Back to Home keeps settings', async () => {
    const he = await reloadAfter(['settings', 'word-detail', 'home', 'progress']);
    await move(-2);
    expect(he.view()).toBe('home');
    expect(stored()).toEqual(routes('settings', 'home'));
    await back();
    expect(he.view()).toBe('settings');
  });

  it('the same screen twice in a row in the trail: Back keeps every other place', async () => {
    const he = await reloadAfter(['settings', 'home', 'progress', 'word-detail', 'progress', 'about']);
    expect(stored()).toEqual(routes('settings', 'home', 'progress', 'about'));
    await back();
    expect(he.view()).toBe('progress');
    await back(); // the word's entry, drawn as Home
    await back();
    expect(he.view()).toBe('progress');
    expect(stored()).toEqual(routes('settings', 'home', 'progress'));
    await back();
    expect(he.view()).toBe('home');
    expect(stored()).toEqual(routes('settings', 'home'));
  });

  it.each([
    ['no', null],
    ['an unreadable', 'not json'],
    ['a shorter', '[1]'],
  ])('with %s list of numbers beside the trail, opens and walks Back as before', async (_, numbers) => {
    const before = page(false);
    for (const screen of ['settings', 'home', 'progress'] as const) await before.open(screen);
    before.close();
    forgetTrail();
    if (numbers === null) localStorage.removeItem('sf-trail-at');
    else localStorage.setItem('sf-trail-at', numbers);

    const he = page(true);
    await he.open(restoreLastRoute());
    expect(he.view()).toBe('progress');
    await back();
    expect(he.view()).toBe('home');
    await back();
    expect(he.view()).toBe('settings');
    expect(stored()).toEqual(routes('settings'));
  });
});
