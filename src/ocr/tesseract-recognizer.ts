// src/ocr/tesseract-recognizer.ts — Lazy-loading Tesseract.js recognizer

import type { RecognizerFn } from './local.ts';
import { recognizeWithOrientationDetection } from './preprocess.ts';

/**
 * Thrown when the OCR engine itself can't be loaded (as opposed to a photo
 * that can't be read). The most common cause in production is a stale page:
 * Tesseract.js is a lazily loaded chunk with a content hash, so a deploy
 * between page load and the first photo import 404s the old chunk
 * ("Failed to fetch dynamically imported module"). Also covers being
 * offline before the engine was ever fetched.
 */
export class OcrEngineLoadError extends Error {
  constructor() {
    super(
      "Couldn't load the photo reader. Check your connection, or refresh the page to get the latest version of the app, then try again.",
    );
    this.name = 'OcrEngineLoadError';
  }
}

/** The tesseract.js module shape, for injecting a fake loader in tests. */
type TesseractModule = typeof import('tesseract.js');

/** Which photo reader this build ships: the build puts its worker and core under tesseract/<id>/ (vite.config.ts). */
declare const __OCR_ENGINE_ID__: string;

/**
 * Where the engine's files are: all on the app's own origin, never tesseract.js's default CDN. The service worker keeps each the first time it is
 * fetched (engine-files.ts), so no second copy of the language data is kept in IndexedDB (cacheMethod 'none'). The worker is made from its URL,
 * not from a blob, so that the service worker controls it and sees what it fetches.
 */
function engineOptions(): Partial<Tesseract.WorkerOptions> {
  const base = import.meta.env.BASE_URL;
  return {
    workerPath: `${base}tesseract/${__OCR_ENGINE_ID__}/worker.min.js`,
    corePath: `${base}tesseract/${__OCR_ENGINE_ID__}`,
    langPath: `${base}tessdata`,
    workerBlobURL: false,
    cacheMethod: 'none',
    gzip: false,
  };
}

/**
 * How long a load of the reader may make no progress before it is given up (mw-o7mst42). Long on purpose: tesseract.js tells of a file only when
 * it starts and ends, and a slow phone may take minutes over the 5 MB language file. The service worker's 30 s of silence (engine-files.ts)
 * stays the usual limit: this one is for a page the service worker does not control.
 */
const LOAD_STALL_LIMIT_MS = 5 * 60_000;

/**
 * What `start` gives, and the web worker it made. tesseract.js gives no handle on a load that fails, and createWorker (7.0.0) makes its Worker
 * before it first returns, so the browser's Worker is stood in for during that call alone (tests/e2e/photo-offline.spec.ts holds it).
 */
function noteWebWorker<T>(start: () => T): { result: T; webWorker: globalThis.Worker | undefined } {
  const Browser = globalThis.Worker;
  let webWorker: globalThis.Worker | undefined;
  if (!Browser) return { result: start(), webWorker };
  globalThis.Worker = new Proxy(Browser, {
    construct: (target, args: ConstructorParameters<typeof Browser>) => (webWorker = new target(...args)),
  });
  try {
    return { result: start(), webWorker };
  } finally {
    globalThis.Worker = Browser;
  }
}

/** A loaded Tesseract.js worker. A load that is refused, or makes no progress, rejects with OcrEngineLoadError, its web worker ended. */
function loadWorker(loadTesseract: () => Promise<TesseractModule>): Promise<Tesseract.Worker> {
  return new Promise((resolve, reject) => {
    let webWorker: globalThis.Worker | undefined;
    let settled = false;
    let stall: ReturnType<typeof setTimeout> | undefined;

    const settle = () => {
      settled = true;
      clearTimeout(stall);
    };
    const fail = () => {
      if (settled) return;
      settle();
      webWorker?.terminate();
      reject(new OcrEngineLoadError());
    };
    // tesseract.js calls this as its logger, and goes on calling it while it reads photos.
    const progressed = () => {
      if (settled) return;
      clearTimeout(stall);
      stall = setTimeout(fail, LOAD_STALL_LIMIT_MS);
    };

    progressed();
    loadTesseract()
      .then(async (Tesseract) => {
        if (settled) return;
        // createWorker fetches worker scripts and traineddata, which fail in the same ways the module chunk does (stale deploy, offline).
        // A language file that cannot be fetched leaves createWorker's promise unsettled: only errorHandler says so.
        const started = noteWebWorker(() =>
          Tesseract.createWorker('eng', undefined, { ...engineOptions(), logger: progressed, errorHandler: fail }),
        );
        webWorker = started.webWorker;
        const worker = await started.result;
        if (settled) return;
        settle();
        resolve(worker);
      })
      .catch(fail);
  });
}

/**
 * Creates a RecognizerFn that lazy-loads a Tesseract.js worker on first call.
 * The worker is reused for subsequent calls and can be terminated when no longer needed.
 * Uses multi-orientation detection (0°/90°/180°/270°) to handle rotated photos.
 *
 * The worker, core and language data (eng.traineddata) come from the app itself,
 * never a CDN: a photo is read with no signal after the first photo read with signal
 * by this reader (a photo the factory read did not fetch it).
 */
export function createTesseractRecognizer(
  loadTesseract: () => Promise<TesseractModule> = () => import('tesseract.js'),
): RecognizerFn {
  let workerPromise: Promise<Tesseract.Worker> | null = null;

  function getWorker(): Promise<Tesseract.Worker> {
    if (!workerPromise) {
      workerPromise = loadWorker(loadTesseract);
      // A failed load must not poison future attempts: drop the cached
      // promise so the next photo import retries from scratch (e.g. after
      // the user refreshes a stale page or comes back online).
      workerPromise.catch(() => {
        workerPromise = null;
      });
    }
    return workerPromise;
  }

  const recognizer: RecognizerFn = async (image: Blob) => {
    const worker = await getWorker();
    // Normalization (EXIF, downscale, padding) and rotation happen inside
    // recognizeWithOrientationDetection via canvas; Tesseract never relies on
    // its own EXIF parsing or rotateRadians in the browser.
    return recognizeWithOrientationDetection(worker, image);
  };

  return recognizer;
}
