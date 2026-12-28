// src/ocr/engine-files.ts: what the service worker keeps of the on-device photo reader (mw-mr4xgrw.131): the Tesseract worker, the core this
// phone chose (both under tesseract/<version>/, put there by the build, vite.config.ts) and the English data. They are too big to precache for a
// thing many children never use, so each is kept the first time it is fetched and served from then on: a photo is read with no signal after the
// first photo read with signal. Imports no app code: src/sw.ts builds it into the worker.

/** One cache for each version of the reader; keeping a file of this version drops the caches of the others. */
export const ENGINE_CACHE_PREFIX = 'spellforge-ocr-';

/** How long the server may be silent, before its answer or between two pieces of it. Not a limit on the whole file, which a slow phone takes long over. */
const SILENCE_LIMIT_MS = 30_000;

/** True for a URL of the reader's own files under the worker's scope. */
export function isEngineFile(url: URL, scope: string): boolean {
  const root = new URL(scope);
  if (url.origin !== root.origin) return false;
  return url.pathname.startsWith(`${root.pathname}tesseract/`) || url.pathname === `${root.pathname}tessdata/eng.traineddata`;
}

async function dropOlder(stores: CacheStorage, current: string): Promise<void> {
  const older = (await stores.keys()).filter((name) => name.startsWith(ENGINE_CACHE_PREFIX) && name !== current);
  await Promise.all(older.map((name) => stores.delete(name)));
}

/** The fetched file with all of its body in: a server silent for SILENCE_LIMIT_MS has the request aborted and this rejects. */
async function fetchWhole(request: Request, fetcher: (request: Request) => Promise<Response>): Promise<Response> {
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let giveUp: (error: Error) => void = () => {};
  const silence = new Promise<never>((_resolve, reject) => {
    giveUp = reject;
  });
  const heard = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      giveUp(new Error(`The photo reader's file stopped coming: nothing for ${SILENCE_LIMIT_MS / 1000} s`));
      abort.abort();
    }, SILENCE_LIMIT_MS);
  };

  const read = async () => {
    const response = await fetcher(new Request(request, { signal: abort.signal }));
    heard();
    // A copy is read to hear each piece as it comes; the response keeps the same pieces for whoever reads it next.
    const pieces = response.clone().body?.getReader();
    while (pieces && !(await pieces.read()).done) heard();
    return response;
  };

  heard();
  try {
    return await Promise.race([read(), silence]);
  } finally {
    clearTimeout(timer);
  }
}

/** The kept file, else the fetched one, which is kept. A cache that cannot be opened or written never costs him the file. */
export async function serveEngineFile(
  request: Request,
  version: string,
  stores: CacheStorage,
  fetcher: (request: Request) => Promise<Response>,
): Promise<Response> {
  const name = `${ENGINE_CACHE_PREFIX}${version}`;
  const cache = await stores.open(name).catch(() => null);
  const kept = await cache?.match(request.url, { ignoreVary: true });
  if (kept) return kept;
  const response = await fetchWhole(request, fetcher);
  // A server's "not found" page (HTML, even with 200) kept as the reader would break it for as long as this version lasts.
  if (cache && response.status === 200 && !response.headers.get('content-type')?.includes('text/html')) {
    try {
      await cache.put(request.url, response.clone());
      await dropOlder(stores, name);
    } catch {
      // no room on the phone: he still gets the file, and it is fetched again next time
    }
  }
  return response;
}
