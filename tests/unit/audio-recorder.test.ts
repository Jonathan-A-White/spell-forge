// mw-bhvxcn.9: the reading recorder, after Postern's: MediaRecorder with the first supported Opus mime, 32 kbps,
// echo cancellation on, one Blob with the codec stripped, a 60 s cap, a plain line when the mic is refused.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_RECORDING_MS, MicUnavailable, ReadingRecorder, pickMime } from '../../src/audio';
import type { Recording } from '../../src/audio';

/** jsdom has no MediaRecorder: a stub that records how it was built and hands back one chunk on stop. */
class StubMediaRecorder {
  static supported = new Set<string>(['audio/webm;codecs=opus', 'audio/webm']);
  static last: StubMediaRecorder | undefined;
  static isTypeSupported = (mime: string) => StubMediaRecorder.supported.has(mime);
  state: 'inactive' | 'recording' = 'inactive';
  mimeType: string;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  startedWith: number | undefined;
  stream: unknown;
  options: { mimeType?: string; audioBitsPerSecond?: number } | undefined;
  constructor(stream: unknown, options?: { mimeType?: string; audioBitsPerSecond?: number }) {
    this.stream = stream;
    this.options = options;
    this.mimeType = options?.mimeType ?? '';
    StubMediaRecorder.last = this;
  }
  start(timeslice?: number) {
    this.state = 'recording';
    this.startedWith = timeslice;
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob([new Uint8Array([1, 2, 3])], { type: this.mimeType }) });
    this.onstop?.();
  }
}

const track = { stop: vi.fn() };
const getUserMedia = vi.fn();

beforeEach(() => {
  StubMediaRecorder.supported = new Set(['audio/webm;codecs=opus', 'audio/webm']);
  StubMediaRecorder.last = undefined;
  track.stop.mockClear();
  getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [track] });
  vi.stubGlobal('MediaRecorder', StubMediaRecorder);
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('pickMime', () => {
  it('takes the first supported of webm/opus, ogg/opus, mp4, webm', () => {
    expect(pickMime((m) => m !== 'audio/webm;codecs=opus' && m !== 'audio/ogg;codecs=opus' && m !== 'audio/mp4')).toBe('audio/webm');
    expect(pickMime((m) => m === 'audio/mp4' || m === 'audio/webm')).toBe('audio/mp4');
    expect(pickMime((m) => m === 'audio/ogg;codecs=opus' || m === 'audio/mp4')).toBe('audio/ogg;codecs=opus');
    expect(pickMime(() => true)).toBe('audio/webm;codecs=opus');
    expect(pickMime(() => false)).toBe('');
  });
});

describe('ReadingRecorder', () => {
  it('asks for the mic with echo cancellation and noise suppression, records at 32 kbps and returns one clip without the codec', async () => {
    const recorder = new ReadingRecorder();
    await recorder.start();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: { echoCancellation: true, noiseSuppression: true } });
    expect(StubMediaRecorder.last?.options).toEqual({ mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 32_000 });
    const clip = await recorder.stop();
    expect(clip.mime).toBe('audio/webm');
    expect(clip.blob.type).toBe('audio/webm');
    expect(clip.blob.size).toBe(3);
    expect(track.stop).toHaveBeenCalled();
  });

  it('gives audio/mp4 where that is what the browser has (iOS Safari)', async () => {
    StubMediaRecorder.supported = new Set(['audio/mp4']);
    const recorder = new ReadingRecorder();
    await recorder.start();
    expect((await recorder.stop()).mime).toBe('audio/mp4');
  });

  it('says in a plain line that the microphone is off when it is refused, and keeps no stream', async () => {
    getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    const error = await new ReadingRecorder().start().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MicUnavailable);
    expect((error as Error).message).toMatch(/microphone/i);
  });

  it('says so when there is no recorder in this browser', async () => {
    vi.stubGlobal('MediaRecorder', undefined);
    const error = await new ReadingRecorder().start().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MicUnavailable);
  });

  it.each([
    ['cannot be made', () => vi.stubGlobal('MediaRecorder', class extends StubMediaRecorder {
      constructor(stream: unknown) {
        super(stream);
        throw new DOMException('no', 'NotSupportedError');
      }
    })],
    ['cannot be started', () => vi.stubGlobal('MediaRecorder', class extends StubMediaRecorder {
      start() {
        throw new DOMException('no', 'InvalidStateError');
      }
    })],
  ])('lets the microphone go when a recording %s after he gave permission', async (_how, breakRecorder) => {
    const tracks = [{ stop: vi.fn() }, { stop: vi.fn() }];
    getUserMedia.mockResolvedValueOnce({ getTracks: () => tracks });
    breakRecorder();
    const recorder = new ReadingRecorder();
    const error = await recorder.start().catch((e: unknown) => e);
    for (const each of tracks) expect(each.stop).toHaveBeenCalled();
    expect(error).toBeInstanceOf(MicUnavailable);
    await expect(recorder.stop()).rejects.toThrow('Not recording.');

    vi.stubGlobal('MediaRecorder', StubMediaRecorder);
    await recorder.start();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(StubMediaRecorder.last?.state).toBe('recording');
    recorder.cancel();
  });

  it('keeps listening past a minute, and stops at the ten-minute cap by itself, handing over the clip marked capped', async () => {
    vi.useFakeTimers();
    expect(MAX_RECORDING_MS).toBe(600_000);
    const clips: Recording[] = [];
    const recorder = new ReadingRecorder((clip) => clips.push(clip));
    await recorder.start();
    await vi.advanceTimersByTimeAsync(90_000);
    expect(clips).toHaveLength(0);
    expect(StubMediaRecorder.last?.state).toBe('recording');
    await vi.advanceTimersByTimeAsync(509_000);
    expect(clips).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(clips).toHaveLength(1);
    expect(clips[0].capped).toBe(true);
    expect(clips[0].mime).toBe('audio/webm');
    expect(clips[0].durationMs).toBeGreaterThanOrEqual(599_000);
    expect(StubMediaRecorder.last?.state).toBe('inactive');
    expect(track.stop).toHaveBeenCalled();
  });

  it('does not mark a clip capped when he stops it', async () => {
    vi.useFakeTimers();
    const recorder = new ReadingRecorder();
    await recorder.start();
    await vi.advanceTimersByTimeAsync(2_000);
    expect((await recorder.stop()).capped).toBeUndefined();
  });

  it('does not hand over a clip by itself when it is stopped before the cap', async () => {
    vi.useFakeTimers();
    const onLimit = vi.fn();
    const recorder = new ReadingRecorder(onLimit);
    await recorder.start();
    await vi.advanceTimersByTimeAsync(2_000);
    const clip = await recorder.stop();
    expect(clip.durationMs).toBe(2_000);
    await vi.advanceTimersByTimeAsync(70_000);
    expect(onLimit).not.toHaveBeenCalled();
  });
});

describe('a cancel while the microphone is still being asked for (mw-r3lxnc9.162)', () => {
  /** The next getUserMedia answers only when the test says so: the phone's permission question, still open. */
  function openQuestion() {
    const tracks = [{ stop: vi.fn() }, { stop: vi.fn() }];
    const stream = { getTracks: () => tracks };
    let give: () => void = () => undefined;
    let refuse: () => void = () => undefined;
    getUserMedia.mockReturnValueOnce(
      new Promise((resolve, reject) => {
        give = () => resolve(stream);
        refuse = () => reject(new DOMException('denied', 'NotAllowedError'));
      }),
    );
    return { tracks, stream, give: () => give(), refuse: () => refuse() };
  }

  it('stops every track of the stream when it comes, makes no recorder and sets no cap', async () => {
    vi.useFakeTimers();
    const question = openQuestion();
    const onLimit = vi.fn();
    const recorder = new ReadingRecorder(onLimit);
    const started = recorder.start();
    recorder.cancel();
    question.give();
    await expect(started).resolves.toBeUndefined();
    for (const track of question.tracks) expect(track.stop).toHaveBeenCalled();
    expect(StubMediaRecorder.last).toBeUndefined();
    await vi.advanceTimersByTimeAsync(MAX_RECORDING_MS + 1_000);
    expect(onLimit).not.toHaveBeenCalled();
    await expect(recorder.stop()).rejects.toThrow('Not recording.');
  });

  it('records a second start() with its own stream, and the first stream coming late stops only its own tracks', async () => {
    const first = openQuestion();
    const second = openQuestion();
    const recorder = new ReadingRecorder();
    const cancelled = recorder.start();
    recorder.cancel();
    const started = recorder.start();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    second.give();
    await started;
    const own = StubMediaRecorder.last;
    expect(own?.stream).toBe(second.stream);
    first.give();
    await cancelled;
    for (const track of first.tracks) expect(track.stop).toHaveBeenCalled();
    for (const track of second.tracks) expect(track.stop).not.toHaveBeenCalled();
    expect(StubMediaRecorder.last).toBe(own);
    expect(own?.state).toBe('recording');
    await recorder.stop();
    for (const track of second.tracks) expect(track.stop).toHaveBeenCalled();
  });

  it('ends start() quietly when the permission is refused after the cancel', async () => {
    const question = openQuestion();
    const recorder = new ReadingRecorder();
    const started = recorder.start();
    recorder.cancel();
    question.refuse();
    await expect(started).resolves.toBeUndefined();
  });
});
