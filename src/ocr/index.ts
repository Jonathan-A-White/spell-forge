// src/ocr/index.ts — barrel export

export { LocalOcrProvider, OcrUnreadableError } from './local.ts';
export type { RecognizerFn } from './local.ts';
export { RemoteOcrProvider } from './remote.ts';
export { OcrManagerImpl, createOcrManager, DEFAULT_CONFIDENCE_THRESHOLD } from './manager.ts';
export type { OcrManager } from './manager.ts';
export { cleanWords, normalizeWhitespace, filterImportWords } from './utils.ts';
export { cleanImportedList } from './import-clean.ts';
export type { CleanedList, CleanOptions } from './import-clean.ts';
export { correctOcrWords } from './spell-check.ts';
export { createTesseractRecognizer, OcrEngineLoadError } from './tesseract-recognizer.ts';
export { canvasImageOps, flattenWithBackground, isLikelyGarbage, recognizeWithOrientationDetection, scoreRecognizedText } from './preprocess.ts';
export type { OcrWorker, ImageOps, OrientationScore } from './preprocess.ts';
