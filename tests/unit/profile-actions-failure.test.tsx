// mw-r3lxnc9.53: an archive, a restore or a delete that fails said nothing. 'Who is learning?' is drawn by the front door over the real
// handlers (src/shell/use-profile-actions.ts) and the real data layer; only the failed write is made.
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories/profile-repo';
import { AppContext, type AppState } from '../../src/shell/app-state';
import { FrontDoorWorld } from '../../src/shell/screens/front-door';
import { useProfileActions } from '../../src/shell/use-profile-actions';
import type { Learner } from '../../src/shell/use-learner';
import type { Profile } from '../../src/contracts/types';
import { emmaProfile, paulProfile } from '../fixtures/profiles';

const sam: Profile = { ...emmaProfile, id: 'profile-sam', name: 'Sam', status: 'archived' };

function Screen() {
  const [profiles, setProfiles] = useState<Profile[]>([paulProfile, emmaProfile]);
  const [archivedProfiles, setArchivedProfiles] = useState<Profile[]>([sam]);
  const learner = {
    activeProfile: paulProfile,
    setActiveProfile: vi.fn(),
    setProfiles,
    setArchivedProfiles,
    selectProfile: vi.fn(),
  } as unknown as Learner;
  const actions = useProfileActions(learner, vi.fn());
  const app = { activeProfile: paulProfile, profiles, archivedProfiles, pickProfile: vi.fn(), setView: vi.fn(), ...actions };
  return (
    <AppContext.Provider value={app as unknown as AppState}>
      <FrontDoorWorld view="profile-select" />
    </AppContext.Provider>
  );
}

const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const confirm = (name: string) => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }));

async function says(text: string): Promise<void> {
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(text);
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.queryByText(/QuotaExceededError/)).not.toBeInTheDocument();
}

beforeEach(async () => {
  localStorage.clear();
  await db.delete();
  await db.open();
  await db.profiles.bulkAdd([{ ...paulProfile }, { ...emmaProfile }, { ...sam }]);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const full = () => new Error('QuotaExceededError');

describe('a profile action that fails says so on Who is learning', () => {
  it('archive', async () => {
    const archive = vi.spyOn(profileRepo, 'archive').mockRejectedValue(full());
    render(<Screen />);
    tap('Manage Emma');
    tap('Archive');
    confirm('Archive');
    await says('Emma could not be archived, so please try again.');
    expect(archive).toHaveBeenCalledWith(emmaProfile.id);
    expect(screen.getByRole('button', { name: 'Manage Emma' })).toBeInTheDocument();
  });

  it('restore', async () => {
    const restore = vi.spyOn(profileRepo, 'restore').mockRejectedValue(full());
    render(<Screen />);
    tap(/archived learners/);
    tap('Restore');
    await says('Sam could not be restored, so please try again.');
    expect(restore).toHaveBeenCalledWith(sam.id);
    expect(screen.getByRole('button', { name: 'Restore' })).toBeInTheDocument();
  });

  it('delete', async () => {
    const del = vi.spyOn(profileRepo, 'delete').mockRejectedValue(full());
    render(<Screen />);
    tap('Manage Emma');
    tap('Delete');
    confirm('Delete');
    await says('Emma could not be deleted, so please try again.');
    expect(del).toHaveBeenCalledWith(emmaProfile.id);
    expect(screen.getByRole('button', { name: 'Manage Emma' })).toBeInTheDocument();
  });

  it('delete of an archived learner', async () => {
    vi.spyOn(profileRepo, 'delete').mockRejectedValue(full());
    render(<Screen />);
    tap(/archived learners/);
    tap('Delete');
    confirm('Delete');
    await says('Sam could not be deleted, so please try again.');
  });

  it('an archive that is saved is not told as failed when the learners cannot be read again', async () => {
    vi.spyOn(profileRepo, 'getActive').mockRejectedValue(full());
    render(<Screen />);
    tap('Manage Emma');
    tap('Archive');
    confirm('Archive');
    await vi.waitFor(async () => expect((await db.profiles.get(emmaProfile.id))?.status).toBe('archived'));
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
