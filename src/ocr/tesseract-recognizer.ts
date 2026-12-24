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
      workerPromise = (async () => {
        try {
          const Tesseract = await loadTesseract();
          // createWorker fetches worker scripts and traineddata, which fail
          // in the same ways the module chunk does (stale deploy, offline).
          // A language file that cannot be fetched leaves createWorker's promise unsettled: only errorHandler says so.
          return await new Promise<Tesseract.Worker>((resolve, reject) => {
            Tesseract.createWorker('eng', undefined, { ...engineOptions(), errorHandler: reject }).then(resolve, reject);
          });
        } catch {
          throw new OcrEngineLoadError();
        }
      })();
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
