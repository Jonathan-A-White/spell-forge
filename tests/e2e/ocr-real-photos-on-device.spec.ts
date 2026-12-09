// tests/e2e/ocr-real-photos-on-device.spec.ts
//
// The sweep of mw-1ycslbv: every real photo tests/unit/ocr-image.test.ts reads in Node (tesseract.js with sharp standing
// in for the canvas) is read here too, the way a phone reads it: the built app in real Chromium, the list editor's
// 'Import from photo', 'Read on this device'. The expectations are the Node test's, through the app's own clean-up, so
// the structure words of a heading ('unit', 'words') are not in the list. His Unit 2 Week 5 photo is
// unit2-photo-on-device.spec.ts.
//
//   npm run test:e2e -- ocr-real-photos-on-device

import { test, expect } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importOnDevice, openWordLists } from './photo-on-device';
import { noTapGuard } from './tap-guard';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

const REAL_PHOTO_WORDS = [
  'action', 'fraction', 'motion', 'addition', 'vision', 'tension', 'turtle',
  'angle', 'purple', 'sparkle', 'rectangle', 'triangle', 'condition',
  'toward', 'against',
];
const VISIBLE = REAL_PHOTO_WORDS.slice(0, 13);
const HEADER_WORDS = ['unit', 'challenge', 'words', 'high', 'frequency'];

interface Case {
  photo: string;
  /** Every one of these is in the list. */
  words: string[];
  /** Words also allowed (a heading's), and how many others may come through as strays. */
  known: string[];
  strays: number;
  /**
   * Known to fail in the browser, found by this sweep (mw-1ycslbv) and not fixed here: a border '|' at a line's start
   * or a stray texture digit ('4 vision') makes cleanImportedList take the sheet as numbered and keep only those lines.
   */
  fails?: true;
}

const CASES: Case[] = [
  {
    // the Node test wants exactly these (its list keeps 'unit' and 'words', which the app drops as structure)
    photo: 'spelling-list-unit3-wk6.jpg',
    words: ['badge', 'edge', 'judge', 'pace', 'mice', 'peace', 'huge', 'giraffe', 'gems', 'price', 'celebrate', 'emergency', 'message', 'group', 'almost'],
    known: ['challenge', 'high', 'frequency'],
    strays: 0,
  },
  ...['upright', '90cw', '90ccw', '180', 'skew7', 'exif6'].map((variant) => ({
    photo: `real-photo-${variant}.jpg`,
    words: REAL_PHOTO_WORDS,
    known: HEADER_WORDS,
    strays: 4,
  })),
  { photo: 'real-photo-dim-blurry-90ccw.jpg', fails: true, words: VISIBLE, known: [...REAL_PHOTO_WORDS, ...HEADER_WORDS], strays: Infinity },
  { photo: 'real-photo-dim-upright.jpg', fails: true, words: VISIBLE, known: ['challenge', 'words'], strays: 5 },
  { photo: 'real-photo-shadow-90ccw.jpg', fails: true, words: REAL_PHOTO_WORDS, known: HEADER_WORDS, strays: 4 },
  { photo: 'real-photo-printed-page.jpg', fails: true, words: [...VISIBLE, 'high', 'frequency'], known: ['challenge', 'words'], strays: 3 },
];

test.describe('the real photos of the Node OCR suite, read on the device in the browser (mw-1ycslbv)', () => {
  test.beforeEach(async ({ page }) => {
    await noTapGuard(page);
    await openWordLists(page);
  });

  for (const { photo, words, known, strays, fails } of CASES) {
    test(`reads ${photo}`, async ({ page }) => {
      test.fail(fails === true, "known to fail (mw-1ycslbv): a line-start '|' or stray digit makes the clean-up keep only those lines");
      test.setTimeout(300_000);
      const read = await importOnDevice(page, join(FIXTURES, photo));
      for (const word of words) expect(read.words, `missing "${word}" in ${photo}: ${read.words.join(' ')}`).toContain(word);
      const allowed = new Set([...words, ...known]);
      const others = read.words.filter((word) => !allowed.has(word));
      expect(others.length, `strays in ${photo}: ${others.join(' ')}`).toBeLessThanOrEqual(strays);
    });
  }
});
