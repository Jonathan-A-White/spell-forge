// mw-r3lxnc9.107: a tutor setting, a tutor note and a tutor correction that failed to save said nothing, and the typed note was
// thrown away. The screens are drawn over the real data layer; only the failed write is made.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { PrivateKey } from '@bsv/sdk';
import { db } from '../../src/data/db';
import { profileRepo, tutorRepo } from '../../src/data/repositories';
import { TutorScreen } from '../../src/features/tutor';
import { ParentScreen } from '../../src/worlds/grown-ups/parent-screen';
import { paulProfile } from '../fixtures/profiles';

const SETTING = 'That change could not be saved, so the setting is as it was.';
const NOT_ADDED = 'The note could not be saved, so please try again.';
const NOT_DELETED = 'The note could not be deleted, so please try again.';
const TUTOR = 'That could not be saved, so please try again.';

beforeEach(async () => {
  localStorage.clear();
  await db.delete();
  await db.open();
  await db.profiles.add({ ...paulProfile });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const refused = () => new Error('QuotaExceededError');
const stored = async () => (await profileRepo.getById(paulProfile.id))?.settings;

/** The one alert inside `control`, in the screen's words. */
async function saysUnsaved(control: HTMLElement, sentence: string): Promise<void> {
  const alert = await within(control).findByRole('alert');
  expect(alert).toHaveTextContent(sentence);
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.queryByText(/QuotaExceededError/)).not.toBeInTheDocument();
}

const grownUps = () => render(<ParentScreen profileId={paulProfile.id} onBack={() => undefined} />);
const region = async (name: string) => within(await screen.findByRole('region', { name }));

describe('a tutor setting that could not be saved', () => {
  const group = (name: string) => screen.getByRole('group', { name });

  it('how the tutor helps: says so there and shows the saved one', async () => {
    const update = vi.spyOn(profileRepo, 'update').mockRejectedValue(refused());
    grownUps();
    const s = await region('Tutor settings');
    fireEvent.click(await s.findByLabelText('Every word'));
    await saysUnsaved(group('How should the tutor help?'), SETTING);
    expect(update).toHaveBeenCalled();
    expect(s.getByLabelText('Meaning first')).toBeChecked();
    expect(s.getByLabelText('Every word')).not.toBeChecked();
  });

  it('the voice: says so there and shows the saved one', async () => {
    await profileRepo.update(paulProfile.id, { settings: { ...paulProfile.settings, tutorVoice: 'uri:Gone' } });
    const update = vi.spyOn(profileRepo, 'update').mockRejectedValue(refused());
    grownUps();
    const s = await region('Tutor settings');
    fireEvent.click(await s.findByLabelText("Phone's default"));
    await saysUnsaved(group('Voice'), SETTING);
    expect(update).toHaveBeenCalled();
    expect(s.getByLabelText("Phone's default")).not.toBeChecked();
    expect((await stored())?.tutorVoice).toBe('uri:Gone');
  });
});

describe('a tutor note that could not be saved', () => {
  const notesRegion = () => screen.findByRole('region', { name: 'Notes for the tutor' });

  it('added: says so there and keeps what he typed, and the next try saves it', async () => {
    const update = vi.spyOn(profileRepo, 'update').mockRejectedValue(refused());
    grownUps();
    const s = await region('Notes for the tutor');
    const field = await s.findByLabelText('New note');
    fireEvent.change(field, { target: { value: 'Go slower on carrying' } });
    fireEvent.click(s.getByRole('button', { name: 'Add note' }));
    await saysUnsaved(await notesRegion(), NOT_ADDED);
    expect(field).toHaveValue('Go slower on carrying');
    expect(s.getByText('No notes yet.')).toBeInTheDocument();

    update.mockRestore();
    fireEvent.click(s.getByRole('button', { name: 'Add note' }));
    await vi.waitFor(() => expect(field).toHaveValue(''));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect((await stored())?.tutorNotes).toEqual(['Go slower on carrying']);
  });

  it('deleted: says so under that note, which stays', async () => {
    await profileRepo.update(paulProfile.id, { settings: { ...paulProfile.settings, tutorNotes: ['One', 'Two'] } });
    vi.spyOn(profileRepo, 'update').mockRejectedValue(refused());
    grownUps();
    const s = await region('Notes for the tutor');
    fireEvent.click(await s.findByRole('button', { name: 'Delete note: Two' }));
    const row = s.getByRole('button', { name: 'Delete note: Two' }).closest('li');
    await saysUnsaved(row as HTMLElement, NOT_DELETED);
    expect(s.getByText('Two')).toBeInTheDocument();
  });
});

describe('a write on the Tutor screen that could not be saved', () => {
  async function shownProblem() {
    const session = await tutorRepo.createSession({ profileId: paulProfile.id, strictness: 'meaning-gated' });
    await tutorRepo.addCorrection({ sessionId: session.id, strictness: 'meaning-gated', text: 'Anna has 3 aples.' });
    const deps = { say: vi.fn(async () => undefined), getKey: async () => PrivateKey.fromRandom(), pollIntervalMs: 60_000 };
    render(<TutorScreen profile={paulProfile} onBack={() => undefined} deps={deps} />);
    await screen.findByText('Anna has 3 aples.');
  }
  const retype = async () => {
    fireEvent.click(screen.getByRole('button', { name: "That's not it" }));
    return screen.findByLabelText('Type the problem');
  };

  it('a correction: says so there and keeps what he typed; Cancel takes the sentence away', async () => {
    await shownProblem();
    const add = vi.spyOn(tutorRepo, 'addCorrection').mockRejectedValue(refused());
    const box = await retype();
    fireEvent.change(box, { target: { value: 'Anna has 3 apples.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
    await saysUnsaved(box.parentElement as HTMLElement, TUTOR);
    expect(add).toHaveBeenCalled();
    expect(box).toHaveValue('Anna has 3 apples.');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await retype();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('Stop for now: says so under the button and the problem stays', async () => {
    await shownProblem();
    vi.spyOn(tutorRepo, 'endSession').mockRejectedValue(refused());
    fireEvent.click(screen.getByRole('button', { name: 'Stop for now' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(TUTOR);
    expect(screen.getByRole('button', { name: 'Stop for now' }).nextElementSibling).toBe(alert);
    expect(screen.getByText('Anna has 3 aples.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start another' })).not.toBeInTheDocument();
  });

  it('Try again: says so under the button', async () => {
    const session = await tutorRepo.createSession({ profileId: paulProfile.id, strictness: 'meaning-gated' });
    const turn = await tutorRepo.addTurn({
      sessionId: session.id,
      mode: 'problem-in',
      request: { mode: 'problem-in', strictness: 'meaning-gated', target_text: 'x', session_history: [] },
      attachments: [],
    });
    await tutorRepo.markFailed(turn.id, 'The tutor could not read the problem.');
    vi.spyOn(tutorRepo, 'endSession').mockRejectedValue(refused());
    render(<TutorScreen profile={paulProfile} onBack={() => undefined} deps={{ say: vi.fn(async () => undefined), getKey: async () => PrivateKey.fromRandom() }} />);
    const button = await screen.findByRole('button', { name: 'Try again' });
    fireEvent.click(button);
    const alert = await screen.findByText(TUTOR);
    expect(alert).toHaveAttribute('role', 'alert');
    expect(button.parentElement?.nextElementSibling).toBe(alert);
  });
});
