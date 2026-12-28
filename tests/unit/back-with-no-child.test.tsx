// mw-r3lxnc9.110: with no child open (the first welcome, the choice of child) Back fell to Home, which draws nothing without one.
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from '../../src/App';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories/profile-repo';
import { VIEWS } from '../../src/shell/worlds';

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(() => cleanup());

/** Back, waited for: jsdom moves through its history later, as a browser does. */
const back = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener('popstate', () => resolve(), { once: true });
        window.history.back();
      }),
  );

/** A popstate naming a screen: an entry left in history from while a child was open, or by an older build. */
const open = (view: string) =>
  act(async () => void window.dispatchEvent(new PopStateEvent('popstate', { state: { sfView: view } })));

const drawn = () => document.querySelector('[data-scroll-box]')!.textContent ?? '';

async function twoChildrenAndNoLastOne(): Promise<void> {
  await profileRepo.createLearner('Rowan', 'dragon-forge', DEFAULT_SETTINGS);
  await profileRepo.createLearner('Wren', 'dragon-forge', DEFAULT_SETTINGS);
}

describe('Back with no child open', () => {
  it('stays on the welcome on a first run', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Welcome to Kestrel!' });

    for (let i = 0; i < 2; i++) {
      await back();
      expect(screen.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeInTheDocument();
    }
  });

  it('stays on the choice of child, past the places a child was at', async () => {
    await twoChildrenAndNoLastOne();
    localStorage.setItem('sf-trail', JSON.stringify(['/front-door/home', '/spelling/progress', '/grown-ups/settings']));
    render(<App />);
    await screen.findByRole('heading', { name: 'Who is learning?' });

    for (let i = 0; i < 5; i++) {
      await back();
      expect(screen.getByRole('heading', { name: 'Who is learning?' })).toBeInTheDocument();
    }
  });

  // Every "if (!activeProfile) return null" in src/shell/screens is behind one of these.
  it('never draws an empty page, whatever screen the entry names', async () => {
    await twoChildrenAndNoLastOne();
    render(<App />);
    await screen.findByRole('heading', { name: 'Who is learning?' });

    for (const view of VIEWS) {
      await open(view.id);
      await waitFor(() => expect(drawn(), view.id).toMatch(/\S/));
    }
  });
});
