// src/ocr/preprocess.ts — image preprocessing utilities for OCR

import { cleanWords } from './utils.ts';
import { HEADING_WORDS } from './import-clean.ts';
import { WORD_SET } from './word-list.ts';

/** Minimal word/block shapes from Tesseract.js `blocks` output. */
export interface OcrBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface OcrWordInfo {
  text: string;
  confidence: number;
  bbox?: OcrBox;
}
export interface OcrLineInfo {
  words: OcrWordInfo[];
  bbox?: OcrBox;
}
export interface OcrBlockInfo {
  paragraphs: Array<{ lines: OcrLineInfo[] }>;
}

/**
 * A minimal Tesseract.js worker interface for orientation detection.
 */
export interface OcrWorker {
  /** Tesseract.js's worker option setter; the heading re-read uses it for the single-line page mode. */
  setParameters?(params: Record<string, string>): Promise<unknown>;
  recognize(
    image: unknown,
    opts?: Record<string, unknown>,
    output?: Record<string, unknown>,
  ): Promise<{
    data: { text: string; confidence: number; blocks?: OcrBlockInfo[] | null };
  }>;
}

/** Output options for recognize: word-level confidences via blocks. */
const RECOGNIZE_OUTPUT = { blocks: true, text: true } as const;

/**
 * Canvas-style image operations used by the OCR pipeline.
 *
 * The browser implementation (canvasImageOps) uses createImageBitmap +
 * OffscreenCanvas. Tests can inject a Node implementation (e.g. sharp-based)
 * so the exact same orientation-detection logic is exercised end to end.
 */
export interface ImageOps {
  /**
   * Decode the image, apply EXIF orientation, downscale to maxDimension,
   * flatten uneven illumination and re-encode without metadata. Returns null
   * when unavailable/failed.
   */
  normalize(image: Blob, maxDimension?: number): Promise<Blob | null>;
  /**
   * Rotate the image by quarterTurns × 90° clockwise, swapping canvas
   * dimensions so no pixels are cropped. Returns null when unavailable/failed.
   */
  rotate(image: Blob, quarterTurns: 1 | 2 | 3): Promise<Blob | null>;
  /**
   * Rotate the image by a small angle (degrees, clockwise) about its center,
   * keeping the canvas size. Used to deskew tilted handheld photos. Returns
   * null when unavailable/failed.
   */
  rotateSmall(image: Blob, degrees: number): Promise<Blob | null>;
  /**
   * Adaptive shadow binarization: threshold each pixel against a text-free
   * local background estimate (block-max + upscale), producing a black/white
   * image where soft shadows are erased entirely. Used for the second
   * recognition pass that recovers words the flattened image lost under a
   * hand/phone shadow. Optional; pipeline skips the pass when absent.
   * Returns null when unavailable/failed.
   */
  binarizeShadow?(image: Blob): Promise<Blob | null>;
  /**
   * Cut a box (pixels of the given image, clamped to its edges) out of the image, as the paper around it shows,
   * with no border added, and scale the cut (1 keeps its size). Used to read the heading's weak words again on their own. Optional; the pipeline
   * skips the pass when absent. Returns null when unavailable/failed.
   */
  crop?(image: Blob, box: OcrBox, scale?: number): Promise<Blob | null>;
}

/**
 * Quarter-turn rotations to try, in order. 0 first: with EXIF normalization
 * most photos are already upright, so the first attempt usually wins and
 * early-exits.
 */
const CANDIDATE_QUARTER_TURNS = [0, 1, 2, 3] as const;

/** rotateRadians equivalents for the Tesseract fallback path (clockwise). */
const QUARTER_TURN_RADIANS = [0, Math.PI / 2, Math.PI, -Math.PI / 2] as const;

/**
 * Maximum pixel dimension (width or height) after normalization.
 * Modern phone photos are ~4000×3000; Tesseract gains nothing from that
 * resolution on a word list, and large bitmaps risk mobile memory issues.
 */
const MAX_DIMENSION = 1800;

/**
 * Retry dimension used when the first pass yields garbage. Blurry photos
 * (dim-light handheld shots) often become readable when downscaled further:
 * shrinking re-sharpens soft strokes relative to letter size.
 */
const RETRY_DIMENSION = 1200;

/**
 * Target paper brightness (0-255) after illumination flattening.
 */
const FLATTEN_PAPER_LEVEL = 230;

/**
 * Factor by which the image is shrunk to estimate the background for
 * illumination flattening (downscale-then-upscale acts as a cheap blur whose
 * radius scales with the image).
 */
const BACKGROUND_SHRINK_FACTOR = 24;

/**
 * Minimum valid output blob size in bytes. A valid JPEG/PNG of a photo will
 * always exceed this; anything smaller is a blank/corrupt canvas export.
 */
const MIN_BLOB_SIZE = 1024;

// NOTE: never add a solid white border around photos here. Tesseract's page
// segmentation classifies a sharp-edged photo region floating on a uniform
// white "page" as a picture (not text) and returns empty output at 0.0
// confidence — this was the root cause of the historical addPadding failures.

/**
 * Orientation scoring weights. Dictionary words are the signal; length
 * matters because textured backgrounds (wood grain, graph paper) make
 * Tesseract hallucinate masses of short real words ("eat", "one", "and")
 * that can otherwise outvote a clean read of the actual list. Long
 * dictionary words are almost never hallucinated.
 */
const LONG_DICT_WEIGHT = 6;
const SHORT_DICT_WEIGHT = 2;
const LONG_WORD_MIN_LENGTH = 4;

/**
 * Early exit: stop trying further rotations once an orientation yields at
 * least this many dictionary words AND dictionary words are the majority of
 * recognized tokens. (Confidence is deliberately not used here — real photos
 * of colored/textured paper score low confidence even when perfectly read.)
 */
const MIN_DICT_WORDS_FOR_EARLY_EXIT = 5;

/**
 * Tesseract reads tilted text reliably only up to ~3-4° of skew. When the
 * best cardinal orientation scores below this confidence (0-100), small
 * corrective rotations are attempted. ±4°/±8° leave at most ~2° of residual
 * tilt for any handheld skew up to ~10°.
 */
const DESKEW_CONFIDENCE_THRESHOLD = 80;
const DESKEW_ANGLES_DEG = [4, -4, 8, -8];

export interface OrientationScore {
  score: number;
  dictWords: number;
  /** Dictionary words of LONG_WORD_MIN_LENGTH+ chars — the trustworthy signal. */
  longDictWords: number;
  plausibleWords: number;
}

/**
 * Score recognized text for orientation selection.
 * Exported for tests.
 */
export function scoreRecognizedText(text: string): OrientationScore {
  const words = cleanWords(text);
  let dictWords = 0;
  let longDictWords = 0;
  for (const w of words) {
    if (WORD_SET.has(w)) {
      dictWords++;
      if (w.length >= LONG_WORD_MIN_LENGTH) longDictWords++;
    }
  }
  const shortDictWords = dictWords - longDictWords;
  const nonDictWords = words.length - dictWords;
  // Non-dictionary tokens contribute only up to the number of long
  // dictionary words: a real list can contain unusual words, but a wall of
  // hallucinated texture tokens must never outvote a clean read.
  const score =
    longDictWords * LONG_DICT_WEIGHT +
    shortDictWords * SHORT_DICT_WEIGHT +
    Math.min(nonDictWords, longDictWords);
  return {
    score,
    dictWords,
    longDictWords,
    plausibleWords: words.length,
  };
}

function isEarlyExit(s: OrientationScore): boolean {
  return (
    s.dictWords >= MIN_DICT_WORDS_FOR_EARLY_EXIT &&
    s.dictWords * 2 >= s.plausibleWords
  );
}

/**
 * Heuristic for "this OCR result is unusable noise, not a word list".
 * Dim/blurry photos produce stray letter-run tokens that pass the
 * plausibility filters ("fis", "alia", "erg") but are not English words.
 * Tesseract's own confidence cannot be used for this: it reports up to 95
 * on pure noise.
 */
export function isLikelyGarbage(score: OrientationScore): boolean {
  if (score.plausibleWords === 0) return true;
  if (score.dictWords < 3) return true;
  if (score.dictWords / score.plausibleWords < 0.35) return true;
  // Texture storms: many tokens but almost no long dictionary words.
  // (A short sight-word list has few tokens, so it never hits this rule.)
  if (score.plausibleWords >= 15 && score.longDictWords < score.plausibleWords * 0.2) {
    return true;
  }
  return false;
}

/**
 * Minimum per-word Tesseract confidence for tokens that are not long
 * dictionary words. Textured backgrounds (wood grain, graph paper) produce
 * stray tokens almost entirely below this; real printed words score well
 * above it. Long dictionary words bypass the floor because genuine list
 * words on hard photos can come back at very low confidence (a real
 * "purple" has been observed at 18) while texture noise virtually never
 * forms them.
 */
const WORD_CONFIDENCE_FLOOR = 60;

/** A list number with no letters in it: '1.', '12)', '(3)', '|.', '9'. */
const LIST_NUMBER = /^[([]?(?:\d{1,3}[.):\]]?|\|[.):\]]?)$/;

function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/[^a-z]/g, '');
}

/**
 * Drop low-confidence stray tokens from recognized text using Tesseract's
 * per-word confidences. Fail-open: tokens that can't be matched to a block
 * word (tokenization differences, missing blocks output) are kept.
 * Exported for tests.
 */
export function filterLowConfidenceWords(
  text: string,
  blocks: OcrBlockInfo[] | null | undefined,
): string {
  if (!blocks || blocks.length === 0) return text;

  const confidenceByToken = new Map<string, number>();
  const confidenceByRaw = new Map<string, number>();
  for (const block of blocks) {
    for (const paragraph of block.paragraphs) {
      for (const line of paragraph.lines) {
        for (const word of line.words) {
          const token = normalizeToken(word.text);
          if (token.length === 0) {
            const best = confidenceByRaw.get(word.text);
            if (best === undefined || word.confidence > best) confidenceByRaw.set(word.text, word.confidence);
            continue;
          }
          const previous = confidenceByToken.get(token);
          if (previous === undefined || word.confidence > previous) {
            confidenceByToken.set(token, word.confidence);
          }
        }
      }
    }
  }

  // The lines of the read are kept (a numbered sheet is told from its lines), and so are the list numbers
  // ('1.', '10)', '|.', '9'), which have no letters but are what numbers a word; a number the recognizer
  // is unsure of goes like any other stray.
  const keeps = (raw: string): boolean => {
    const token = normalizeToken(raw);
    if (token.length === 0) {
      if (!LIST_NUMBER.test(raw)) return false;
      const confidence = confidenceByRaw.get(raw);
      return confidence === undefined || confidence >= WORD_CONFIDENCE_FLOOR;
    }
    if (token.length >= LONG_WORD_MIN_LENGTH && WORD_SET.has(token)) return true;
    const confidence = confidenceByToken.get(token);
    return confidence === undefined || confidence >= WORD_CONFIDENCE_FLOOR;
  };
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/\s+/).filter((raw) => raw !== '' && keeps(raw)).join(' '))
    .filter((line) => line !== '')
    .join('\n');
}

/**
 * Pixel-brightness ratio below which a pixel counts as text during shadow
 * binarization. Local backgrounds are text-free (block-max), so anything
 * meaningfully darker than its surrounding paper is ink — including ink
 * inside a soft shadow, where flatten-by-division leaves too little
 * contrast for Tesseract.
 */
const SHADOW_BINARIZE_RATIO = 0.8;

/**
 * Block size (in pixels, on the ≤MAX_DIMENSION image) for the block-max
 * background estimate used by shadow binarization. Must comfortably exceed
 * letter stroke width so every block contains paper; small enough to track
 * a hand-shadow gradient across the page.
 */
const SHADOW_BACKGROUND_BLOCK = 24;

/**
 * Compute a text-free background estimate by taking the per-block MAX of
 * grayscale brightness (dark ink is never the lightest pixel of its block,
 * so strokes don't bias the estimate the way a plain blur does). Returns a
 * small RGBA image to be upscaled smoothly back to full size by the caller.
 * Exported for the sharp-based test ImageOps.
 */
export function blockMaxBackground(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  block: number = SHADOW_BACKGROUND_BLOCK,
): { data: Uint8ClampedArray; width: number; height: number } {
  const bgW = Math.max(1, Math.ceil(width / block));
  const bgH = Math.max(1, Math.ceil(height / block));
  const out = new Uint8ClampedArray(bgW * bgH * 4);
  for (let by = 0; by < bgH; by++) {
    for (let bx = 0; bx < bgW; bx++) {
      let max = 0;
      const y1 = Math.min(height, (by + 1) * block);
      const x1 = Math.min(width, (bx + 1) * block);
      for (let y = by * block; y < y1; y++) {
        for (let x = bx * block; x < x1; x++) {
          const i = (y * width + x) * 4;
          const gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (gray > max) max = gray;
        }
      }
      const o = (by * bgW + bx) * 4;
      out[o] = max;
      out[o + 1] = max;
      out[o + 2] = max;
      out[o + 3] = 255;
    }
  }
  return { data: out, width: bgW, height: bgH };
}

/**
 * Threshold an RGBA image in place against a text-free background estimate
 * of the same size: pixels darker than SHADOW_BINARIZE_RATIO of their local
 * background become black, everything else white. Shared by the browser
 * canvas implementation and the Node test implementation.
 */
export function binarizeWithBackground(
  image: Uint8ClampedArray,
  background: Uint8ClampedArray,
): void {
  for (let i = 0; i < image.length; i += 4) {
    const gray = (image[i] + image[i + 1] + image[i + 2]) / 3;
    const bg = Math.max(1, (background[i] + background[i + 1] + background[i + 2]) / 3);
    const v = gray < bg * SHADOW_BINARIZE_RATIO ? 0 : 255;
    image[i] = v;
    image[i + 1] = v;
    image[i + 2] = v;
  }
}

/**
 * Merge dictionary words recovered by the shadow-binarized second pass into
 * the main recognition text. Only dictionary words are merged — the second
 * pass exists to rescue real list words from shadowed regions, and limiting
 * the merge to WORD_SET entries means it can never add garbage tokens.
 * Exported for tests.
 */
export function mergeShadowPassText(mainText: string, shadowText: string): string {
  const have = new Set<string>();
  for (const raw of mainText.split(/\s+/)) {
    const token = normalizeToken(raw);
    if (token.length > 0) have.add(token);
  }
  const added: string[] = [];
  for (const raw of shadowText.split(/\s+/)) {
    const token = normalizeToken(raw);
    if (token.length === 0 || have.has(token) || !WORD_SET.has(token)) continue;
    have.add(token);
    added.push(token);
  }
  return added.length === 0 ? mainText : `${mainText} ${added.join(' ')}`;
}

/**
 * Divide an RGBA image by a blurred-background RGBA estimate of the same
 * size, writing a flattened grayscale result in place. This removes uneven
 * lighting (vignettes, shadows, dim rooms) that defeats Tesseract's global
 * binarization on real phone photos.
 *
 * Shared by the browser canvas implementation and the Node test
 * implementation so both paths run identical math.
 */
export function flattenWithBackground(
  image: Uint8ClampedArray,
  background: Uint8ClampedArray,
): void {
  for (let i = 0; i < image.length; i += 4) {
    const gray = (image[i] + image[i + 1] + image[i + 2]) / 3;
    const bg = (background[i] + background[i + 1] + background[i + 2]) / 3;
    const v = Math.min(255, Math.round((gray / Math.max(bg, 1)) * FLATTEN_PAPER_LEVEL));
    image[i] = v;
    image[i + 1] = v;
    image[i + 2] = v;
  }
}

/**
 * Draw `source` scaled down to (dstW, dstH) using progressive halving.
 * A single drawImage with a large shrink ratio samples only a few source
 * pixels per destination pixel (canvas 2d has no mipmapping), which aliases
 * textured photos badly and degrades both recognition and the background
 * estimate. Halving repeatedly approximates proper area averaging.
 */
function drawScaled(
  source: ImageBitmap | OffscreenCanvas,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): OffscreenCanvas | null {
  let current: ImageBitmap | OffscreenCanvas = source;
  let curW = srcW;
  let curH = srcH;

  while (curW / 2 >= dstW && curH / 2 >= dstH) {
    const nextW = Math.max(dstW, Math.round(curW / 2));
    const nextH = Math.max(dstH, Math.round(curH / 2));
    const next = new OffscreenCanvas(nextW, nextH);
    const ctx = next.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(current, 0, 0, curW, curH, 0, 0, nextW, nextH);
    current = next;
    curW = nextW;
    curH = nextH;
  }

  const out = new OffscreenCanvas(dstW, dstH);
  const ctx = out.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  // White underlay so transparent PNGs flatten correctly under JPEG encode
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dstW, dstH);
  ctx.drawImage(current, 0, 0, curW, curH, 0, 0, dstW, dstH);
  return out;
}

/**
 * Browser implementation of ImageOps using createImageBitmap + OffscreenCanvas.
 *
 * createImageBitmap applies EXIF orientation during decode (the default
 * imageOrientation is "from-image" in all modern browsers), which sidesteps
 * Tesseract.js's unreliable EXIF sniffing — its regex parser only understands
 * big-endian EXIF, while many phone cameras write little-endian, so phone
 * photos otherwise reach Tesseract sideways with no warning.
 */
export const canvasImageOps: ImageOps = {
  async normalize(image: Blob, maxDimension: number = MAX_DIMENSION): Promise<Blob | null> {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      return null;
    }
    try {
      const bitmap = await createImageBitmap(image);
      try {
        let drawWidth = bitmap.width;
        let drawHeight = bitmap.height;
        const maxSide = Math.max(drawWidth, drawHeight);
        if (maxSide > maxDimension) {
          const scale = maxDimension / maxSide;
          drawWidth = Math.round(drawWidth * scale);
          drawHeight = Math.round(drawHeight * scale);
        }

        const canvas = drawScaled(bitmap, bitmap.width, bitmap.height, drawWidth, drawHeight);
        if (!canvas) return null;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Flatten uneven lighting: estimate the background by shrinking the
        // image and scaling it back up (a cheap, portable blur), then divide.
        // Best-effort — if any canvas op fails, the unflattened image is used.
        try {
          const bgW = Math.max(1, Math.round(drawWidth / BACKGROUND_SHRINK_FACTOR));
          const bgH = Math.max(1, Math.round(drawHeight / BACKGROUND_SHRINK_FACTOR));
          const small = drawScaled(canvas, drawWidth, drawHeight, bgW, bgH);
          const bgCanvas = small
            ? drawScaled(small, bgW, bgH, drawWidth, drawHeight)
            : null;
          const bgCtx = bgCanvas?.getContext('2d');
          if (bgCtx && bgCanvas) {
            const imageData = ctx.getImageData(0, 0, drawWidth, drawHeight);
            const bgData = bgCtx.getImageData(0, 0, drawWidth, drawHeight);
            flattenWithBackground(imageData.data, bgData.data);
            ctx.putImageData(imageData, 0, 0);
          }
        } catch {
          // keep the unflattened image
        }

        const result = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
        if (result.size < MIN_BLOB_SIZE) return null;
        return result;
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  },

  async rotate(image: Blob, quarterTurns: 1 | 2 | 3): Promise<Blob | null> {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      return null;
    }
    try {
      const bitmap = await createImageBitmap(image);
      try {
        const { width: srcW, height: srcH } = bitmap;
        const swap = quarterTurns % 2 === 1;
        const dstW = swap ? srcH : srcW;
        const dstH = swap ? srcW : srcH;

        const canvas = new OffscreenCanvas(dstW, dstH);
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        ctx.translate(dstW / 2, dstH / 2);
        ctx.rotate((quarterTurns * Math.PI) / 2);
        ctx.drawImage(bitmap, -srcW / 2, -srcH / 2);

        const result = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
        if (result.size < MIN_BLOB_SIZE) return null;
        return result;
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  },

  async rotateSmall(image: Blob, degrees: number): Promise<Blob | null> {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      return null;
    }
    try {
      const bitmap = await createImageBitmap(image);
      try {
        const { width, height } = bitmap;
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Mid-gray corner fill: white fill makes Tesseract's page
        // segmentation discard the photo region (see padding note above).
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, width, height);
        ctx.translate(width / 2, height / 2);
        ctx.rotate((degrees * Math.PI) / 180);
        ctx.drawImage(bitmap, -width / 2, -height / 2);

        const result = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
        if (result.size < MIN_BLOB_SIZE) return null;
        return result;
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  },

  async crop(image: Blob, box: OcrBox, scale = 1): Promise<Blob | null> {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      return null;
    }
    try {
      const bitmap = await createImageBitmap(image);
      try {
        const x0 = Math.max(0, Math.floor(box.x0));
        const y0 = Math.max(0, Math.floor(box.y0));
        const width = Math.min(bitmap.width, Math.ceil(box.x1)) - x0;
        const height = Math.min(bitmap.height, Math.ceil(box.y1)) - y0;
        if (width < 1 || height < 1) return null;
        const outWidth = Math.max(1, Math.round(width * scale));
        const outHeight = Math.max(1, Math.round(height * scale));
        const canvas = new OffscreenCanvas(outWidth, outHeight);
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, x0, y0, width, height, 0, 0, outWidth, outHeight);
        const result = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
        return result.size > 0 ? result : null;
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  },

  async binarizeShadow(image: Blob): Promise<Blob | null> {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
      return null;
    }
    try {
      const bitmap = await createImageBitmap(image);
      try {
        const { width, height } = bitmap;
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(bitmap, 0, 0);

        const imageData = ctx.getImageData(0, 0, width, height);
        const small = blockMaxBackground(imageData.data, width, height);

        // Upscale the block-max estimate smoothly via canvas (bilinear),
        // mirroring the existing downscale-then-upscale flattening path.
        const smallCanvas = new OffscreenCanvas(small.width, small.height);
        const smallCtx = smallCanvas.getContext('2d');
        if (!smallCtx) return null;
        // Copy into a fresh ArrayBuffer-backed array (ImageData rejects
        // SharedArrayBuffer-typed views under TS strict lib types).
        smallCtx.putImageData(
          new ImageData(new Uint8ClampedArray(small.data), small.width, small.height),
          0,
          0,
        );
        const bgCanvas = drawScaled(smallCanvas, small.width, small.height, width, height);
        const bgCtx = bgCanvas?.getContext('2d');
        if (!bgCanvas || !bgCtx) return null;

        binarizeWithBackground(imageData.data, bgCtx.getImageData(0, 0, width, height).data);
        ctx.putImageData(imageData, 0, 0);

        const result = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
        if (result.size < MIN_BLOB_SIZE) return null;
        return result;
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  },
};

/**
 * Tries the four cardinal orientations of the given image and returns the
 * result that produces the most real English words.
 *
 * This is necessary because Tesseract's built-in auto-rotation (deskew) only
 * corrects small angles (~±15°), not the 90°/180°/270° rotations common in
 * phone-captured photos of spelling lists and worksheets. Small skew from a
 * handheld photo is handled by Tesseract itself on top of the cardinal
 * rotation chosen here.
 *
 * Rotation strategy:
 *  - With ImageOps available (browser, or tests injecting a Node
 *    implementation): the image is normalized once (EXIF applied, downscaled,
 *    padded, metadata stripped), then physically rotated per orientation with
 *    correct dimension swapping. Tesseract always receives an upright-encoded
 *    image and never consults its own EXIF parsing or rotation.
 *  - Without ImageOps (plain Node): falls back to Tesseract's rotateRadians.
 *
 * Scoring: dictionary-word count is the primary signal (see
 * scoreRecognizedText) — Tesseract's confidence is only a tiebreaker, since
 * it can report similar or higher confidence for a wrongly-rotated image by
 * "recognizing" garbage characters.
 *
 * Safety net: if every orientation of the preprocessed image yields nothing,
 * the original untouched blob is retried once (guards against rare canvas
 * encode failures producing blank images on specific devices).
 */
export async function recognizeWithOrientationDetection(
  worker: OcrWorker,
  image: unknown,
  imageOps: ImageOps = canvasImageOps,
): Promise<{ text: string; confidence: number }> {
  const normalized =
    image instanceof Blob ? await imageOps.normalize(image) : null;

  let best = await tryAllOrientations(worker, normalized ?? image, imageOps, normalized !== null);

  // Safety net: preprocessed image produced nothing usable — retry the raw
  // input via the Tesseract-side rotation path before giving up.
  if (best.score.plausibleWords === 0 && normalized !== null) {
    const rawBest = await tryAllOrientations(worker, image, imageOps, false);
    if (rawBest.score.score > best.score.score) {
      return {
        text: filterLowConfidenceWords(rawBest.text, rawBest.blocks),
        confidence: rawBest.confidence / 100,
      };
    }
  }

  // Deskew sweep: a low-confidence result on the winning cardinal
  // orientation usually means the photo was taken at a slight tilt, which
  // Tesseract only tolerates up to ~3-4°. Try small corrective rotations and
  // keep whichever scores best.
  if (best.confidence < DESKEW_CONFIDENCE_THRESHOLD && best.image instanceof Blob) {
    best = await trySmallRotations(worker, best, imageOps);
  }

  // Low-resolution retry: blurry photos (dim handheld shots) often become
  // readable when downscaled further, because shrinking re-sharpens soft
  // strokes relative to letter size.
  if (isLikelyGarbage(best.score) && image instanceof Blob) {
    const smaller = await imageOps.normalize(image, RETRY_DIMENSION);
    if (smaller) {
      let retryBest = await tryAllOrientations(worker, smaller, imageOps, true);
      if (retryBest.confidence < DESKEW_CONFIDENCE_THRESHOLD && retryBest.image instanceof Blob) {
        retryBest = await trySmallRotations(worker, retryBest, imageOps);
      }
      if (retryBest.score.score > best.score.score) {
        best = retryBest;
      }
    }
  }

  // Heading pass: a heading set in two fonts (a big outlined 'UNIT 2' beside a thin 'WEEK 5') comes out of the
  // whole-page read as 'UNIT | |': the unsure words are read again on their own.
  const reread = await rereadWeakHeadingWords(worker, best, imageOps);

  let text = filterLowConfidenceWords(reread.text, reread.blocks);

  // Shadow recovery pass: a hand/phone shadow leaves the flattened image with
  // too little contrast in the shadowed region, so individual words drop out
  // even though the rest of the list reads fine. Adaptive binarization against
  // a text-free background erases the shadow completely; one extra recognition
  // on the winning orientation rescues those words. Only dictionary words are
  // merged, so this pass can never introduce garbage tokens.
  if (imageOps.binarizeShadow && best.image instanceof Blob) {
    try {
      const binarized = await imageOps.binarizeShadow(best.image);
      if (binarized) {
        const bytes = new Uint8Array(await binarized.arrayBuffer());
        const { data } = await worker.recognize(bytes, {}, RECOGNIZE_OUTPUT);
        const shadowText = filterLowConfidenceWords(data.text, data.blocks);
        text = mergeShadowPassText(text, shadowText);
      }
    } catch {
      // fail open: the main-pass result stands on its own
    }
  }

  return {
    text,
    confidence: best.confidence / 100,
  };
}

/**
 * The heading re-read cuts the heading line's unsure letters out of the page and reads them alone, several ways:
 * how much paper is kept beside and above them (never a white border, see the note on padding above) and how big
 * the cut is read. Tesseract's layout reads a few pixels of difference differently (one cut drops the numeral,
 * another the word), so every way is tried and the read with the most heading words and numerals stands.
 */
const REREAD_MARGINS = [
  { across: 0.12, down: 0.02 },
  { across: 0.25, down: 0.1 },
] as const;
const REREAD_SCALES = [1, 0.5, 2] as const;

/**
 * A cut of one heading line is read as a single line (page mode 7); the worker goes back to the page mode it
 * starts with (Tesseract's own default, one block of text: 6), so the reads that follow are as they were.
 */
const SINGLE_LINE_PAGE_MODE = '7';
const WORKER_PAGE_MODE = '6';

/**
 * A letter that stands this much shorter or taller than the one before it starts a new piece of its word: a heavy
 * '2' beside a thin 'WEEK' is two things the recognizer has joined into '2witcs'.
 */
const SIZE_BREAK = 0.2;

/** Whether the whole-page filter would drop this word for its confidence. */
function isWeakWord(word: OcrWordInfo): boolean {
  const token = normalizeToken(word.text);
  if (token.length >= LONG_WORD_MIN_LENGTH && WORD_SET.has(token)) return false;
  return word.confidence < WORD_CONFIDENCE_FLOOR;
}

/** A weak word with a letter or a digit in it: a stray '|' or '=' is a border, not a word to read again. */
function isWeakReadable(word: OcrWordInfo): boolean {
  return isWeakWord(word) && /[a-z0-9]/i.test(word.text);
}

function isHeadingWord(text: string): boolean {
  return (HEADING_WORDS as readonly string[]).includes(text.toLowerCase().replace(/[^a-z]/g, ''));
}

/**
 * The heading line of a read: the topmost line that holds a sure word of three letters or more (lines above it
 * are texture and borders). Needs boxes on the line and its words.
 */
function findHeadingLine(blocks: OcrBlockInfo[]): { line: OcrLineInfo; box: OcrBox } | null {
  const lines: Array<{ line: OcrLineInfo; box: OcrBox }> = [];
  for (const block of blocks) {
    for (const paragraph of block.paragraphs) {
      for (const line of paragraph.lines) {
        if (line.bbox && line.words.every((w) => w.bbox)) lines.push({ line, box: line.bbox });
      }
    }
  }
  lines.sort((a, b) => a.box.y0 - b.box.y0);
  return (
    lines.find(({ line }) =>
      line.words.some((w) => !isWeakWord(w) && normalizeToken(w.text).length >= 3),
    ) ?? null
  );
}

/**
 * A word as pieces. A word with letter boxes is cut where the letters change size; a piece of digits the recognizer
 * was sure of, letter by letter, stays as read (the '2' of '2witcs'); the rest is left to be read again.
 */
function piecesOf(word: OcrWordInfo): Array<{ word: OcrWordInfo; weak: boolean }> {
  const symbols = (word as { symbols?: Array<{ text: string; confidence: number; bbox?: OcrBox }> }).symbols;
  if (!isWeakReadable(word) || !symbols || symbols.length < 2 || symbols.some((sy) => !sy.bbox)) {
    return [{ word, weak: isWeakReadable(word) }];
  }
  const groups: Array<typeof symbols> = [[]];
  let reference = 0;
  for (const symbol of symbols) {
    const size = symbol.bbox!.y1 - symbol.bbox!.y0;
    const group = groups[groups.length - 1];
    if (group.length > 0 && Math.abs(size - reference) > SIZE_BREAK * reference) groups.push([]);
    const current = groups[groups.length - 1];
    if (current.length === 0) reference = size;
    current.push(symbol);
  }
  if (groups.length < 2) return [{ word, weak: true }];
  return groups.map((group) => {
    const text = group.map((sy) => sy.text).join('');
    const confidence = Math.min(...group.map((sy) => sy.confidence));
    const bbox: OcrBox = {
      x0: Math.min(...group.map((sy) => sy.bbox!.x0)),
      y0: Math.min(...group.map((sy) => sy.bbox!.y0)),
      x1: Math.max(...group.map((sy) => sy.bbox!.x1)),
      y1: Math.max(...group.map((sy) => sy.bbox!.y1)),
    };
    const sureDigits = /^\d+$/.test(text) && confidence >= WORD_CONFIDENCE_FLOOR;
    return { word: { text, confidence, bbox }, weak: !sureDigits };
  });
}

/** What a read of a cut is worth to a heading: its heading words and numerals; null when it has no heading word. */
function scoreHeadingRead(words: OcrWordInfo[]): { score: number; kept: OcrWordInfo[] } | null {
  const headings = words.filter((w) => isHeadingWord(w.text));
  if (headings.length === 0) return null;
  const numerals = words.filter((w) => /^\d{1,3}$/.test(w.text));
  const kept = words
    .filter((w) => isHeadingWord(w.text) || /^\d{1,3}$/.test(w.text) || !isWeakWord(w))
    .map((w) => ({ text: w.text, confidence: Math.max(w.confidence, WORD_CONFIDENCE_FLOOR) }));
  return { score: headings.length * 10 + numerals.length * 3, kept };
}

/**
 * Re-read the unsure words of the heading line on the winning image. A run of them beside the sure ones is cut out
 * with its paper and recognized alone, so a thin 'WEEK 5' next to a heavy 'UNIT 2' is no longer read as one line of
 * two sizes. Only a read that holds a heading word (unit, week, ...) replaces them, and the numerals read beside it
 * come with it; everything else stands, and any failure leaves the read as it was.
 */
async function rereadWeakHeadingWords(
  worker: OcrWorker,
  best: OrientationResult,
  imageOps: ImageOps,
): Promise<{ text: string; blocks: OcrBlockInfo[] | null }> {
  const unchanged = { text: best.text, blocks: best.blocks };
  if (!imageOps.crop || !best.blocks || !(best.image instanceof Blob)) return unchanged;
  const setMode = async (mode: string) => {
    try {
      await worker.setParameters?.({ tessedit_pageseg_mode: mode });
    } catch {
      // the worker keeps the mode it has
    }
  };
  await setMode(SINGLE_LINE_PAGE_MODE);
  try {
    const heading = findHeadingLine(best.blocks);
    if (!heading) return unchanged;
    const { line, box } = heading;
    const height = box.y1 - box.y0;

    const pieces = line.words.flatMap(piecesOf);
    const words: OcrWordInfo[] = [];
    let changed = false;
    for (let i = 0; i < pieces.length; ) {
      if (!pieces[i].weak) {
        words.push(pieces[i++].word);
        continue;
      }
      let end = i;
      while (end < pieces.length && pieces[end].weak) end++;
      const run = pieces.slice(i, end).map((piece) => piece.word);
      i = end;

      let chosen: { score: number; kept: OcrWordInfo[] } | null = null;
      for (const margin of REREAD_MARGINS) {
        for (const scale of REREAD_SCALES) {
          const cut = await imageOps.crop(
            best.image,
            {
              x0: Math.min(...run.map((w) => w.bbox!.x0)) - height * margin.across,
              y0: box.y0 - height * margin.down,
              x1: Math.max(...run.map((w) => w.bbox!.x1)) + height * margin.across,
              y1: box.y1 + height * margin.down,
            },
            scale,
          );
          if (!cut) continue;
          const { data } = await worker.recognize(new Uint8Array(await cut.arrayBuffer()), {}, RECOGNIZE_OUTPUT);
          const read = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
          const scored = scoreHeadingRead(read);
          if (scored && (!chosen || scored.score > chosen.score)) chosen = scored;
        }
      }
      if (!chosen) {
        words.push(...run);
        continue;
      }
      words.push(...chosen.kept);
      changed = true;
    }
    if (!changed) return unchanged;

    // The same line in the read's text, the way the whole page gave it, is the one to replace.
    const collapse = (value: string) => value.trim().split(/\s+/).join(' ');
    const before = collapse(line.words.map((w) => w.text).join(' '));
    const lines = best.text.split(/\r?\n/);
    const at = lines.findIndex((l) => collapse(l) === before);
    if (at < 0) return unchanged;
    lines[at] = words.map((w) => w.text).join(' ');

    const blocks = best.blocks.map((block) => ({
      ...block,
      paragraphs: block.paragraphs.map((paragraph) => ({
        ...paragraph,
        lines: paragraph.lines.map((l) => (l === line ? { ...l, words } : l)),
      })),
    }));
    return { text: lines.join('\n'), blocks };
  } catch {
    return unchanged;
  } finally {
    await setMode(WORKER_PAGE_MODE);
  }
}

interface OrientationResult {
  text: string;
  confidence: number;
  score: OrientationScore;
  blocks: OcrBlockInfo[] | null;
  /** The (possibly rotated) image that produced this result. */
  image: unknown;
}

async function trySmallRotations(
  worker: OcrWorker,
  best: OrientationResult,
  imageOps: ImageOps,
): Promise<OrientationResult> {
  const baseImage = best.image as Blob;

  for (const degrees of DESKEW_ANGLES_DEG) {
    try {
      const rotated = await imageOps.rotateSmall(baseImage, degrees);
      if (!rotated) break; // rotation unavailable — no point trying more angles

      const bytes = new Uint8Array(await rotated.arrayBuffer());
      const { data } = await worker.recognize(bytes, {}, RECOGNIZE_OUTPUT);
      const score = scoreRecognizedText(data.text);

      if (
        score.score > best.score.score ||
        (score.score === best.score.score && data.confidence > best.confidence)
      ) {
        best = {
          text: data.text,
          confidence: data.confidence,
          score,
          blocks: data.blocks ?? null,
          image: rotated,
        };
      }

      if (best.confidence >= DESKEW_CONFIDENCE_THRESHOLD && isEarlyExit(best.score)) break;
    } catch {
      continue;
    }
  }

  return best;
}

async function tryAllOrientations(
  worker: OcrWorker,
  image: unknown,
  imageOps: ImageOps,
  useImageRotation: boolean,
): Promise<OrientationResult> {
  let best: OrientationResult = {
    text: '',
    confidence: 0,
    score: { score: -1, dictWords: 0, longDictWords: 0, plausibleWords: 0 },
    blocks: null,
    image,
  };

  for (const quarterTurns of CANDIDATE_QUARTER_TURNS) {
    try {
      let attemptImage = image;
      let recognizeImage = image;
      let opts: Record<string, unknown> = {};

      if (quarterTurns !== 0) {
        let rotated: Blob | null = null;
        if (useImageRotation && image instanceof Blob) {
          rotated = await imageOps.rotate(image, quarterTurns);
        }
        if (rotated) {
          attemptImage = rotated;
          recognizeImage = rotated;
        } else {
          opts = { rotateRadians: QUARTER_TURN_RADIANS[quarterTurns] };
        }
      }

      // Tesseract.js's Blob handling differs between its browser and Node
      // loaders (Node silently mangles Blobs) — raw bytes work in both.
      if (recognizeImage instanceof Blob) {
        recognizeImage = new Uint8Array(await recognizeImage.arrayBuffer());
      }

      const { data } = await worker.recognize(recognizeImage, opts, RECOGNIZE_OUTPUT);
      const score = scoreRecognizedText(data.text);

      if (
        score.score > best.score.score ||
        (score.score === best.score.score && data.confidence > best.confidence)
      ) {
        best = {
          text: data.text,
          confidence: data.confidence,
          score,
          blocks: data.blocks ?? null,
          image: attemptImage,
        };
      }

      if (isEarlyExit(score)) break;
    } catch {
      // Individual rotation attempt failed — keep trying the others.
      continue;
    }
  }

  return best;
}
