// mw-r3lxnc9.53: a setting that fails to save said nothing, and some were already shown as tapped. Settings is drawn over the real
// handlers (src/shell/use-profile-actions.ts) and the real data layer; only the failed write is made.
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories/profile-repo';
import { applySettings } from '../../src/accessibility/settings';
import { useProfileActions } from '../../src/shell/use-profile-actions';
import type { Learner } from '../../src/shell/use-learner';
import { Settings } from '../../src/worlds/grown-ups/Settings';
import type { Profile } from '../../src/contracts/types';
import { paulProfile } from '../fixtures/profiles';

const UNSAVED = 'That change could not be saved, so the setting is as it was.';

/** The child as the app holds him, so the screen shows what the handlers put there. */
function Screen() {
  const [profile, setProfile] = useState<Profile>(paulProfile);
  const learner = {
    activeProfile: profile,
    setActiveProfile: setProfile,
    setProfiles: vi.fn(),
    setArchivedProfiles: vi.fn(),
    selectProfile: vi.fn(),
  } as unknown as Learner;
  const actions = useProfileActions(learner, vi.fn());
  return (
    <Settings
      profile={profile}
      settings={profile.settings}
      importFilterWords={profile.importFilterWords}
      onImportFilterWordsChange={actions.handleImportFilterWordsChange}
      onContrastModeChange={actions.handleContrastModeChange}
      onPresetApply={actions.handlePresetApply}
      onGradeGoalChange={actions.handleGradeGoalChange}
      onLearningStrategyChange={actions.handleLearningStrategyChange}
    />
  );
}

const row = (name: RegExp) => screen.getByRole('button', { name });
/** How the page looks: the theme and the CSS variables applySettings sets. */
const look = () => [document.documentElement.dataset.theme, document.documentElement.getAttribute('style')];

beforeEach(async () => {
  localStorage.clear();
  await db.delete();
  await db.open();
  await db.profiles.add({ ...paulProfile });
  applySettings(paulProfile.settings);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const refuse = () => vi.spyOn(profileRepo, 'update').mockRejectedValue(new Error('QuotaExceededError'));

async function saysUnsaved(): Promise<void> {
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(UNSAVED);
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.queryByText(/QuotaExceededError/)).not.toBeInTheDocument();
}

describe('a setting that could not be saved says so, and is shown as it is saved', () => {
  it('contrast', async () => {
    const update = refuse();
    render(<Screen />);
    const before = look();
    fireEvent.click(row(/^Dark/));
    await saysUnsaved();
    expect(update).toHaveBeenCalled();
    expect(row(/^Light/)).toHaveAttribute('aria-pressed', 'true');
    expect(row(/^Dark/)).toHaveAttribute('aria-pressed', 'false');
    expect(look()).toEqual(before);
  });

  it('learning order', async () => {
    const update = refuse();
    render(<Screen />);
    fireEvent.click(row(/^Random/));
    await saysUnsaved();
    expect(update).toHaveBeenCalled();
    expect(row(/^Wave/)).toHaveAttribute('aria-pressed', 'true');
    expect(row(/^Random/)).toHaveAttribute('aria-pressed', 'false');
  });

  it('preset', async () => {
    const update = refuse();
    render(<Screen />);
    const before = look();
    fireEvent.click(row(/High Visibility/));
    await saysUnsaved();
    expect(update).toHaveBeenCalled();
    expect(look()).toEqual(before);
  });

  it('import filters, keeping the phrase he typed', async () => {
    const update = refuse();
    render(<Screen />);
    const field = screen.getByPlaceholderText('e.g., Challenge Words');
    fireEvent.change(field, { target: { value: 'Bonus Words' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await saysUnsaved();
    expect(update).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Remove "Bonus Words"' })).not.toBeInTheDocument();
    expect(field).toHaveValue('Bonus Words');
  });

  it('grade goal', async () => {
    const update = refuse();
    render(<Screen />);
    fireEvent.click(row(/^80%/));
    await saysUnsaved();
    expect(update).toHaveBeenCalled();
    expect(row(/^100%/)).toHaveAttribute('aria-pressed', 'true');
    expect(row(/^80%/)).toHaveAttribute('aria-pressed', 'false');
  });

  it('the sentence goes when the next change is saved, and that one is shown', async () => {
    const update = refuse();
    render(<Screen />);
    fireEvent.click(row(/^Dark/));
    await saysUnsaved();
    update.mockRestore();
    fireEvent.click(row(/^Dark/));
    await vi.waitFor(() => expect(row(/^Dark/)).toHaveAttribute('aria-pressed', 'true'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect((await db.profiles.get(paulProfile.id))?.settings.contrastMode).toBe('dark');
  });
});
