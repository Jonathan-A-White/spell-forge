// mw-r3lxnc9.106: a first learner that could not be created said nothing on the welcome screen. mw-r3lxnc9.125: two quick taps,
// or a refused write of the last learner, could make a second one. The whole app is drawn over the real data layer, from an empty
// database; only the failed or held write is made.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../../src/App';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories/profile-repo';
import { themeEngine } from '../../src/themes/engine';

const theme = themeEngine.getAllThemes()[1];
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const picked = () => screen.getByRole('heading', { name: 'Pick Your Theme, Emma!' });
const start = () => screen.getByRole('button', { name: 'Start Forging!' });
const welcomeGone = () => waitFor(() => expect(screen.queryByRole('button', { name: 'Start Forging!' })).not.toBeInTheDocument());

/** The browser refusing to keep the last learner: storage full or blocked. */
function refuseLastProfile(): void {
  const real = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
    if (key === 'sf-last-profile') throw new Error('QuotaExceededError');
    real.call(this, key, value);
  });
}

async function fillIn(): Promise<void> {
  render(<App />);
  fireEvent.change(await screen.findByPlaceholderText('Enter your name'), { target: { value: 'Emma' } });
  tap('Next');
  tap(new RegExp(theme.name));
}

beforeEach(async () => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  await db.delete();
  await db.open();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('the welcome screen, when the first learner cannot be created', () => {
  it('says so, keeps what was typed and picked, and goes on at a second try that holds', async () => {
    const create = vi.spyOn(profileRepo, 'createLearner').mockRejectedValueOnce(new Error('QuotaExceededError'));
    await fillIn();
    tap('Start Forging!');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Your profile could not be saved, so please try again.');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.queryByText(/QuotaExceededError/)).not.toBeInTheDocument();
    expect(picked()).toBeInTheDocument();

    tap('Start Forging!');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Start Forging!' })).not.toBeInTheDocument());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(create).toHaveBeenCalledTimes(2);
    expect(await db.profiles.toArray()).toEqual([expect.objectContaining({ name: 'Emma', themeId: theme.id })]);
  });

  it('does not say a learner who was saved was not, when opening him fails afterwards', async () => {
    vi.spyOn(themeEngine, 'applyThemePalette').mockImplementation(() => {
      throw new Error('the palette could not be applied');
    });
    await fillIn();
    tap('Start Forging!');

    await waitFor(() => expect(console.error).toHaveBeenCalledWith('Saved, but what follows it failed:', expect.any(Error)));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await db.profiles.count()).toBe(1);
    // He is saved, so the button does not come back to save him again.
    expect(start()).toBeDisabled();
  });
});

describe('the welcome screen makes one learner', () => {
  it('when "Start Forging!" is tapped twice before the first save is in', async () => {
    const real = profileRepo.createLearner;
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const create = vi.spyOn(profileRepo, 'createLearner').mockImplementation(async (...args) => {
      await held;
      return real.apply(profileRepo, args);
    });
    await fillIn();

    // Both in one tick, before the screen is drawn again.
    const button = start();
    act(() => {
      button.click();
      button.click();
    });
    expect(button).toBeDisabled();
    tap('Start Forging!');
    release();

    await welcomeGone();
    expect(create).toHaveBeenCalledTimes(1);
    expect(await db.profiles.count()).toBe(1);
  });

  it('when the first save fails: the button is live again, and the second try makes him', async () => {
    vi.spyOn(profileRepo, 'createLearner').mockRejectedValueOnce(new Error('QuotaExceededError'));
    await fillIn();
    tap('Start Forging!');

    expect(await screen.findByRole('alert')).toHaveTextContent('Your profile could not be saved, so please try again.');
    expect(start()).toBeEnabled();

    tap('Start Forging!');
    await welcomeGone();
    expect(await db.profiles.count()).toBe(1);
  });

  it('and goes on from it when the browser refuses to keep which learner was last', async () => {
    refuseLastProfile();
    await fillIn();
    tap('Start Forging!');

    await welcomeGone();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await db.profiles.count()).toBe(1);
  });
});
