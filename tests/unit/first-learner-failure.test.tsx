// mw-r3lxnc9.106: a first learner that could not be created said nothing on the welcome screen. The whole app is drawn over the
// real data layer, from an empty database; only the failed write is made.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../../src/App';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories/profile-repo';
import { themeEngine } from '../../src/themes/engine';

const theme = themeEngine.getAllThemes()[1];
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const picked = () => screen.getByRole('heading', { name: 'Pick Your Theme, Emma!' });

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
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === 'sf-last-profile') throw new Error('QuotaExceededError');
      real.call(this, key, value);
    });
    await fillIn();
    tap('Start Forging!');

    await waitFor(() => expect(console.error).toHaveBeenCalledWith('Saved, but what follows it failed:', expect.any(Error)));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await db.profiles.count()).toBe(1);
  });
});
