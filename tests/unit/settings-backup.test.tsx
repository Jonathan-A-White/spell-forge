// mw-r3lxnc9.33: a restore or a backup that fails said nothing, so a parent took it that it had worked. Settings is drawn over the
// real handlers (src/shell/use-profile-actions.ts) and the real data layer; only the failure is made.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { db } from '../../src/data/db';
import { exportProfile, importProfile } from '../../src/data/import-export';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { useProfileActions } from '../../src/shell/use-profile-actions';
import type { Learner } from '../../src/shell/use-learner';
import { Settings } from '../../src/worlds/grown-ups/Settings';
import { paulProfile } from '../fixtures/profiles';

vi.mock('../../src/data/import-export', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/data/import-export')>();
  return { ...actual, exportProfile: vi.fn(actual.exportProfile), importProfile: vi.fn(actual.importProfile) };
});

const UNREAD = 'The backup could not be read or saved, so nothing was changed.';
const RESTORED = 'The backup was restored.';
const UNSAVED = 'The backup could not be saved, and nothing was changed.';

const learner = {
  activeProfile: paulProfile,
  setActiveProfile: vi.fn(),
  setProfiles: vi.fn(),
  setArchivedProfiles: vi.fn(),
  selectProfile: vi.fn(),
} as unknown as Learner;

function Screen() {
  const actions = useProfileActions(learner, vi.fn());
  return (
    <Settings
      profile={paulProfile}
      settings={DEFAULT_SETTINGS}
      onContrastModeChange={vi.fn()}
      onPresetApply={vi.fn()}
      onExportProfile={actions.handleExportProfile}
      onImportProfile={actions.handleImportProfile}
    />
  );
}

const restore = (text: string) => {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  fireEvent.change(input, { target: { files: [new File([text], 'backup.json', { type: 'application/json' })] } });
};
const backUp = () => fireEvent.click(screen.getByRole('button', { name: /^Export Profile/ }));

const goodBackup = async () => JSON.stringify(await exportProfile(paulProfile.id));

/** Everything the phone holds for the app: every Dexie table's rows and every localStorage value. */
async function held(): Promise<string> {
  const tables = await Promise.all(db.tables.map(async (table) => [table.name, await table.toArray()]));
  return JSON.stringify([tables, { ...localStorage }]);
}

const createObjectURL = vi.fn(() => 'blob:backup');
const revokeObjectURL = vi.fn();
const click = vi.fn();

beforeEach(async () => {
  localStorage.clear();
  await db.delete();
  await db.open();
  await db.profiles.add({ ...paulProfile });
  localStorage.setItem(`sf-maths:${paulProfile.id}`, '{"kept":true}');
  vi.clearAllMocks();
  Object.assign(URL, { createObjectURL, revokeObjectURL });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(click);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('a restore or a backup says how it went', () => {
  it('a restore that the data layer refuses says the backup could not be read and nothing was changed', async () => {
    const file = await goodBackup();
    vi.mocked(importProfile).mockRejectedValueOnce(new Error('QuotaExceededError'));
    render(<Screen />);
    restore(file);
    expect(await screen.findByRole('alert')).toHaveTextContent(UNREAD);
    expect(screen.queryByText(/QuotaExceededError/)).not.toBeInTheDocument();
    expect(screen.queryByText(RESTORED)).not.toBeInTheDocument();
  });

  it.each([
    ['not JSON', 'this is a photo, not a backup'],
    ['a JSON list', '[1, 2, 3]'],
    ['JSON null', 'null'],
    ['another object', '{"recipes": ["soup"]}'],
    ['half a backup', '{"profile": {"id": "someone-else", "name": "Sam"}, "words": []}'],
  ])('a file that is not a backup (%s) says the same and writes nothing', async (_, text) => {
    render(<Screen />);
    const before = await held();
    restore(text);
    expect(await screen.findByRole('alert')).toHaveTextContent(UNREAD);
    expect(await held()).toBe(before);
  });

  it('a good restore says so, and the next failure takes that sentence away', async () => {
    const file = await goodBackup();
    render(<Screen />);
    restore(file);
    expect(await screen.findByRole('status')).toHaveTextContent(RESTORED);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    restore('not a backup');
    expect(await screen.findByRole('alert')).toHaveTextContent(UNREAD);
    expect(screen.queryByText(RESTORED)).not.toBeInTheDocument();
  });

  it('a backup that cannot be read off the phone says so and makes no file link', async () => {
    vi.mocked(exportProfile).mockRejectedValueOnce(new Error('the database is closed'));
    render(<Screen />);
    backUp();
    expect(await screen.findByRole('alert')).toHaveTextContent(UNSAVED);
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
  });

  it('a download the browser refuses says so and lets its file link go', async () => {
    click.mockImplementationOnce(() => {
      throw new Error('blocked');
    });
    render(<Screen />);
    backUp();
    expect(await screen.findByRole('alert')).toHaveTextContent(UNSAVED);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:backup');
  });

  it('a backup that is made shows no failure', async () => {
    render(<Screen />);
    backUp();
    await vi.waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:backup');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
