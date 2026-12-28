// mw-mr4xgrw.131: the photo reader's engine comes from the app itself, and what the service worker keeps of it (src/ocr/engine-files.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isEngineFile, serveEngineFile } from '../../src/ocr/engine-files';
import { createTesseractRecognizer, OcrEngineLoadError } from '../../src/ocr/tesseract-recognizer';

const SCOPE = 'https://kestrel.example/';

/** The parts of CacheStorage the worker uses, in memory. */
function fakeStores(): CacheStorage & { kept: () => Record<string, string[]> } {
  const caches = new Map<string, Map<string, Response>>();
  return {
    open: async (name: string) => {
      const entries = caches.get(name) ?? new Map<string, Response>();
      caches.set(name, entries);
      return {
        match: async (url: string) => entries.get(url)?.clone(),
        // as the real Cache.put: it does not end until the whole body is in
        put: async (url: string, response: Response) => void entries.set(url, new Response(await response.arrayBuffer(), response)),
      } as unknown as Cache;
    },
    keys: async () => [...caches.keys()],
    delete: async (name: string) => caches.delete(name),
    kept: () => Object.fromEntries([...caches].map(([name, entries]) => [name, [...entries.keys()]])),
  } as unknown as CacheStorage & { kept: () => Record<string, string[]> };
}

const script = () => new Response('core', { headers: { 'content-type': 'text/javascript' } });

describe('the reader the app asks tesseract.js for', () => {
  it('takes its worker, core and language data from the app itself', async () => {
    const createWorker = vi.fn(async (...args: unknown[]) => {
      void args;
      throw new Error('stop here');
    });
    const recognizer = createTesseractRecognizer(async () => ({ createWorker }) as never);

    await expect(recognizer(new Blob())).rejects.toBeInstanceOf(OcrEngineLoadError);

    expect(createWorker.mock.calls[0][2]).toMatchObject({
      workerPath: '/tesseract/test/worker.min.js',
      corePath: '/tesseract/test',
      langPath: '/tessdata',
      workerBlobURL: false,
    });
  });

  it('gives up, and does not wait for ever, when the language file cannot be fetched', async () => {
    // tesseract.js never settles createWorker's promise here: it calls errorHandler alone
    const createWorker = (_langs: string, _oem: unknown, options: { errorHandler: (error: unknown) => void }) =>
      new Promise(() => options.errorHandler('TypeError: Failed to fetch'));
    const recognizer = createTesseractRecognizer(async () => ({ createWorker }) as never);

    await expect(recognizer(new Blob())).rejects.toBeInstanceOf(OcrEngineLoadError);
  });

  // How tesseract.js 7 (createWorker.js) tells of each refused file.
  type Options = { errorHandler: (error: unknown) => void };
  it.each([
    // the Worker fires onerror: createWorker's promise rejects with the event's message, and errorHandler hears nothing
    ['the worker script', () => Promise.reject(undefined)],
    // the worker's 'load' job is rejected: errorHandler is called and createWorker's promise rejects too
    [
      'the core',
      (options: Options) => {
        options.errorHandler('NetworkError: importScripts failed');
        return Promise.reject('NetworkError: importScripts failed');
      },
    ],
    // the 'loadLanguage' job is rejected: errorHandler alone, and createWorker's promise never settles
    ['the language file', (options: Options) => new Promise(() => options.errorHandler('TypeError: Failed to fetch'))],
  ])('says the reader could not be loaded when %s is refused', async (_what, refused) => {
    const createWorker = (_langs: string, _oem: unknown, options: Options) => refused(options);
    const recognizer = createTesseractRecognizer(async () => ({ createWorker }) as never);

    await expect(recognizer(new Blob())).rejects.toBeInstanceOf(OcrEngineLoadError);
  });
});

describe('the files the service worker keeps', () => {
  it("are the reader's own, under the worker's scope", () => {
    const engine = (path: string) => isEngineFile(new URL(path, SCOPE), SCOPE);
    expect(engine('tesseract/abc/worker.min.js')).toBe(true);
    expect(engine('tessdata/eng.traineddata')).toBe(true);
    expect(engine('assets/index.js')).toBe(false);
    expect(isEngineFile(new URL('https://cdn.jsdelivr.net/tesseract/worker.min.js'), SCOPE)).toBe(false);
  });

  it('keeps a file the first time it is fetched and serves it with no network from then on', async () => {
    const stores = fakeStores();
    const request = new Request(`${SCOPE}tesseract/one/worker.min.js`);
    await serveEngineFile(request, 'one', stores, async () => script());

    const offline = vi.fn(async (): Promise<Response> => {
      throw new TypeError('Failed to fetch');
    });
    const served = await serveEngineFile(request, 'one', stores, offline);

    expect(await served.text()).toBe('core');
    expect(offline).not.toHaveBeenCalled();
  });

  it('drops a kept file of an older version when the new one is kept, and leaves other caches alone', async () => {
    const stores = fakeStores();
    await stores.open('workbox-precache');
    const old = `${SCOPE}tesseract/one/worker.min.js`;
    const next = `${SCOPE}tesseract/two/worker.min.js`;
    await serveEngineFile(new Request(old), 'one', stores, async () => script());

    await serveEngineFile(new Request(next), 'two', stores, async () => script());

    expect(stores.kept()).toEqual({ 'workbox-precache': [], 'spellforge-ocr-two': [next] });
  });

  it.each([
    ['a missing file', new Response('no', { status: 404 })],
    ["a server's own page answered with 200", new Response('<html>', { headers: { 'content-type': 'text/html' } })],
  ])('keeps nothing of %s, and the older version stays', async (_what, answer) => {
    const stores = fakeStores();
    await serveEngineFile(new Request(`${SCOPE}tessdata/eng.traineddata`), 'one', stores, async () => script());

    await serveEngineFile(new Request(`${SCOPE}tesseract/two/worker.min.js`), 'two', stores, async () => answer);

    expect(stores.kept()).toEqual({ 'spellforge-ocr-one': [`${SCOPE}tessdata/eng.traineddata`], 'spellforge-ocr-two': [] });
  });
});

describe('a server that goes silent while a file of the reader loads', () => {
  const url = `${SCOPE}tessdata/eng.traineddata`;
  const answer = (body: ReadableStream<Uint8Array>) => new Response(body, { headers: { 'content-type': 'application/octet-stream' } });

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['never answers', () => new Promise<Response>(() => {})],
    ['sends some bytes and then stops', async () => answer(new ReadableStream({ start: (body) => body.enqueue(new Uint8Array([1, 2, 3])) }))],
  ])('is given up after 30 s when it %s: the request is aborted and nothing is kept', async (_what, reply) => {
    const stores = fakeStores();
    let asked: Request | undefined;
    let outcome = 'waiting';
    void serveEngineFile(new Request(url), 'one', stores, (request) => {
      asked = request;
      return reply();
    }).then(
      () => (outcome = 'served'),
      () => (outcome = 'rejected'),
    );

    await vi.advanceTimersByTimeAsync(29_999);
    expect(outcome).toBe('waiting');
    await vi.advanceTimersByTimeAsync(1);

    expect(outcome).toBe('rejected');
    expect(asked?.signal.aborted).toBe(true);
    expect(stores.kept()).toEqual({ 'spellforge-ocr-one': [] });
  });

  it('is not cut off while it still sends, however long the whole file takes', async () => {
    const stores = fakeStores();
    // a byte every 20 s for 2 minutes
    const slow = new ReadableStream<Uint8Array>({
      start(body) {
        let sent = 0;
        const timer = setInterval(() => {
          body.enqueue(new TextEncoder().encode('x'));
          if (++sent < 6) return;
          clearInterval(timer);
          body.close();
        }, 20_000);
      },
    });
    const served = serveEngineFile(new Request(url), 'one', stores, async () => answer(slow));

    await vi.advanceTimersByTimeAsync(120_000);

    expect(await (await served).text()).toBe('xxxxxx');
    const kept = await (await stores.open('spellforge-ocr-one')).match(url);
    expect(await kept?.text()).toBe('xxxxxx');
  });

  it('leaves no timer behind a file served in time', async () => {
    await serveEngineFile(new Request(url), 'one', fakeStores(), async () => script());

    expect(vi.getTimerCount()).toBe(0);
  });
});
