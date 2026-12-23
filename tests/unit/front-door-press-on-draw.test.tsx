// mw-06ggew.32: a finger that goes down the moment the front door's talk bar is drawn, and then lets go, must be heard:
// the words are sent and the microphone closes. voice-kit's old bar reset the press in an effect that ran after that
// finger had landed, so letting go did nothing and the microphone stayed open. No act() and no testing-library here:
// act runs the effects before the press can land, which hides the fault. The microphone is voice-kit's honest fake.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { stop } from 'voice-kit/speech';
import { installSpeech, type SpeechFake } from 'voice-kit/testing/speech';
import { clips, installMic } from 'voice-kit/testing/mic';
import { FrontDoor } from '../../src/features/front-door/FrontDoor';
import type { FrontDoorFlow } from '../../src/features/front-door/front-door-flow';

const SAID = clips.english.transcript;

let speech: SpeechFake;
let mic: ReturnType<typeof installMic>;
let box: HTMLDivElement;
let root: Root;
const actGlobal = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
let actBefore: boolean | undefined;

beforeEach(() => {
  actBefore = actGlobal.IS_REACT_ACT_ENVIRONMENT;
  actGlobal.IS_REACT_ACT_ENVIRONMENT = false;
  speech = installSpeech(window, { msPerWord: 1, baseMs: 1, voicesDelayMs: 1 });
  mic = installMic(window, { clip: clips.english, grantMs: 1, openMs: 1, silenceMs: 1 });
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
});

afterEach(() => {
  root.unmount();
  box.remove();
  stop();
  mic.uninstall();
  speech.uninstall();
  actGlobal.IS_REACT_ACT_ENVIRONMENT = actBefore;
});

/** Resolves in the microtask after the element is first in the page: after React's commit, before its passive effects. */
function drawn(selector: string): Promise<HTMLElement> {
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      const found = box.querySelector<HTMLElement>(selector);
      if (!found) return;
      observer.disconnect();
      resolve(found);
    });
    observer.observe(box, { childList: true, subtree: true });
  });
}

const finger = (target: Element, type: 'pointerdown' | 'pointerup') => target.dispatchEvent(new MouseEvent(type, { bubbles: true }));

describe('a press the moment the front door bar is drawn (mw-06ggew.32)', () => {
  it('letting go sends the words and closes the microphone', { timeout: 30000 }, async () => {
    const flow: FrontDoorFlow = {
      start: vi.fn(async () => 'talk-1'),
      ask: vi.fn(async () => ({ kind: 'answer' as const, words: 'Good.', turn: 'talk-1:1', opened: false, learned: [] })),
    };
    const bar = drawn('button.bk-composer__bar');
    root.render(<FrontDoor flow={flow} open={() => undefined} greeting="Hello there." />);
    const button = await bar;
    finger(button, 'pointerdown');
    await vi.waitFor(() => expect(box.querySelector('[data-testid="live-transcript"]')?.textContent).toBe(SAID), { timeout: 8000 });

    const recogniser = mic.recognitions[mic.recognitions.length - 1];
    const closed = vi.fn();
    recogniser.addEventListener('end', closed);
    finger(button, 'pointerup');

    await vi.waitFor(() => expect(flow.ask).toHaveBeenCalledTimes(1), { timeout: 8000 });
    expect(vi.mocked(flow.ask).mock.calls[0].slice(0, 2)).toEqual(['talk-1', SAID]);
    await vi.waitFor(() => expect(closed).toHaveBeenCalled(), { timeout: 8000 });
    expect(mic.recognitions[mic.recognitions.length - 1]).toBe(recogniser); // none opened after he let go
    expect(box.querySelector('button.bk-composer__bar')?.getAttribute('data-state')).toBe('idle');
  });
});
