// mw-r3lxnc9.162: he presses 'Read it' and leaves the Tutor screen while the phone's microphone permission is still
// open. The real reading loop and the real ReadingRecorder over voice-kit/testing's honest microphone, which gives the
// permission (or refuses it) a second later, after the screen is gone.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PrivateKey } from '@bsv/sdk';
import { clips, installMic } from 'voice-kit/testing/mic';
import { db } from '../../src/data/db';
import { tutorRepo } from '../../src/data/repositories';
import type { Profile } from '../../src/contracts';
import { TutorScreen } from '../../src/features/tutor';
import type { TutorDeps } from '../../src/features/tutor';
import { MAX_RECORDING_MS } from '../../src/audio';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { paulProfile } from '../fixtures/profiles';

const profile: Profile = { ...paulProfile, settings: { ...DEFAULT_SETTINGS } };
const PROBLEM = 'The character has 3 apples and buys 4 more.';
const GRANT_MS = 1000;

const vibrate = vi.fn();
let mic: ReturnType<typeof installMic> | undefined;

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
  vibrate.mockClear();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  mic?.uninstall();
  Reflect.deleteProperty(navigator, 'vibrate');
});

/** Presses 'Read it', closes the screen with the permission question open, then lets the answer and the whole cap pass. */
async function pressAndLeave(denied: boolean) {
  const fake = installMic(window, { clip: clips.english, grantMs: GRANT_MS, denied });
  mic = fake;
  await db.profiles.put(profile);
  const session = await tutorRepo.createSession({ profileId: profile.id, strictness: 'meaning-gated', problemKind: 'word', targetText: PROBLEM });
  await tutorRepo.addCorrection({ sessionId: session.id, strictness: 'meaning-gated', text: PROBLEM });
  const sendGrist = vi.fn(async () => ({ txid: 'direct:1', seq: 1, mill: 'aa' }));
  const key = PrivateKey.fromRandom();
  const deps: TutorDeps = { sendGrist, read: async () => ({ pending: true, next: 1 }), getKey: async () => key, pollIntervalMs: 60_000, say: vi.fn(async () => undefined) };
  const view = render(<TutorScreen profile={profile} onBack={vi.fn()} deps={deps} />);
  const button = await screen.findByRole('button', { name: 'Read it' });
  const logged = vi.spyOn(console, 'error');

  // Date too: the clip's length is read from it, and a clip the fake clock made in no time would be taken for a tap and hide the send
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  const liveTracks = () => fake.streams.flatMap((stream) => stream.getTracks()).filter((track) => track.readyState === 'live').length;
  fireEvent.pointerDown(button);
  expect(fake.requests).toHaveLength(1);
  view.unmount();
  await vi.advanceTimersByTimeAsync(GRANT_MS);
  const live = liveTracks();
  await vi.advanceTimersByTimeAsync(MAX_RECORDING_MS + GRANT_MS);
  vi.useRealTimers();
  // negative check: a clip the cap handed over is sent in later ticks, so give it a real 200 ms to show itself (a pass can only be too early, never a flake)
  await new Promise((resolve) => setTimeout(resolve, 200));

  return { streams: fake.streams.length, live, recorders: fake.recorders.length, sends: sendGrist.mock.calls.length, buzzes: vibrate.mock.calls.length, logged: logged.mock.calls.length };
}

describe('leaving the Tutor screen while the microphone permission is open (mw-r3lxnc9.162)', () => {
  it('stops every track when the permission is then given, records nothing and sends no clip, also after the cap', async () => {
    expect(await pressAndLeave(false)).toEqual({ streams: 1, live: 0, recorders: 0, sends: 0, buzzes: 0, logged: 0 });
  });

  it('says and logs nothing when the permission is then refused', async () => {
    expect(await pressAndLeave(true)).toEqual({ streams: 0, live: 0, recorders: 0, sends: 0, buzzes: 0, logged: 0 });
  });
});
