// mw-r3lxnc9.92: Back does not take the screen a history entry names on trust.
import { useCallback, useState } from 'react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useBackButton } from '../../src/hooks/use-back-button';

type View = 'loading' | 'home' | 'a' | 'b' | 'detail';
const TRANSIENT: View[] = ['loading'];

/** Whether he still holds what the detail screen needs (a reload drops it). */
let chosen = true;
const canShow = (id: string) => ['home', 'a', 'b', 'detail'].includes(id) && (id !== 'detail' || chosen);

function app() {
  const { result } = renderHook(() => {
    const [view, setView] = useState<View>('home');
    useBackButton(view, setView, 'home', TRANSIENT, canShow);
    return { view, setView };
  });
  return {
    view: () => result.current.view,
    open: (view: View) => act(() => result.current.setView(view)),
  };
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
const named = () => (window.history.state as { sfView?: string } | null)?.sfView;

beforeEach(() => {
  chosen = true;
  window.history.replaceState(null, '');
});

describe('a screen this build does not have', () => {
  it('shows Home, and Back goes on past it', async () => {
    const he = app();
    await he.open('a');
    // an entry an older build left behind
    window.history.pushState({ sfView: 'no-such-screen' }, '');
    await he.open('b');

    await back();
    expect(he.view()).toBe('home');
    expect(named()).toBe('home');
    await back();
    expect(he.view()).toBe('a');
  });
});

describe('Back on Home', () => {
  it('leaves the next screens their own entries: Back from B shows A', async () => {
    const he = app();
    await back();
    expect(he.view()).toBe('home');

    await he.open('a');
    await he.open('b');
    await back();
    expect(he.view()).toBe('a');
  });
});

describe('a screen whose choice is gone', () => {
  it('is opened by Back while the choice is still there', async () => {
    const he = app();
    await he.open('detail');
    await he.open('a');
    await back();
    expect(he.view()).toBe('detail');
  });

  it('is passed over for Home by Back, and Back goes on past it', async () => {
    const he = app();
    await he.open('a');
    await he.open('detail');
    await he.open('b');
    chosen = false;

    await back();
    expect(he.view()).toBe('home');
    await back();
    expect(he.view()).toBe('a');
  });

  it('is passed over for Home by Forward too', async () => {
    const he = app();
    await he.open('a');
    await he.open('detail');
    await back();
    expect(he.view()).toBe('a');
    chosen = false;

    await forward();
    expect(he.view()).toBe('home');
  });
});

// mw-r3lxnc9.113: an entry says what its screen was drawn from, so one screen with and without a choice is told apart.
describe('a choice made while on the screen (a new list saved by its first photo)', () => {
  it('marks the entry, so Forward to it after the choice is gone is not the screen with none', async () => {
    let choose: (id?: string) => void = () => undefined;
    const { result } = renderHook(() => {
      const [view, setView] = useState<View>('home');
      const [list, setList] = useState<string>();
      choose = setList;
      const can = useCallback((_: string, on?: string) => on === list, [list]);
      useBackButton(view, setView, 'home', TRANSIENT, can, undefined, view === 'detail' ? list : undefined);
      return { view, setView };
    });
    act(() => result.current.setView('detail'));
    act(() => choose('week-12'));
    await back();
    act(() => choose(undefined));
    await forward();
    expect(result.current.view).toBe('home');
    expect(window.history.state).toEqual({ sfView: 'home' });
  });
});
