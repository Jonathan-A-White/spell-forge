// tests/e2e/unit2-photo-on-device.spec.ts
//
// mw-1ycslbv: his Unit 2 Week 5 sheet, read the way his phone reads it. tests/unit/ocr-image.test.ts runs tesseract.js in
// Node with sharp standing in for the canvas; the phone runs it in the browser, on its own canvas, behind the list
// editor's 'Import from photo'. This spec is that path: the built app in real Chromium, a new list, the photo picked in
// the editor's file input, no device key (so it is 'Read on this device'), and the List Name and words the editor shows.
//
// The photo is a child's school worksheet and is never committed: it is read from the laptop that holds it
// (MW_UNIT2_PHOTO names another path) and the spec is skipped where it is absent. The scaled and re-encoded copies are
// made in a temp dir at test time and deleted after.
//
//   npm run test:e2e -- unit2-photo-on-device

import { test, expect } from '@playwright/test';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { importOnDevice, openWordLists } from './photo-on-device';
import { noTapGuard } from './tap-guard';

const UNIT2_PHOTO =
  process.env.MW_UNIT2_PHOTO ??
  join(homedir(), '.local/state/mw/postern/inbox/direct-e454a56be1f32341341a27f583b86699c1c3824af8e56170a548f842d4fee391-2.jpg');

/** The twelve words in the order the sheet numbers them (mw-3mqlpek AC2). */
const WORDS = ["i've", "let's", "can't", "aren't", "didn't", "won't", "couldn't", "wouldn't", "you've", "doesn't", 'contain', 'front'];

test.describe('his Unit 2 Week 5 photo, read on the device in the browser (mw-1ycslbv)', () => {
  test.skip(!existsSync(UNIT2_PHOTO), 'his photo is only on the laptop');

  test.beforeEach(async ({ page }) => {
    await noTapGuard(page);
    await openWordLists(page);
  });

  test('AC1: the photo as Postern brought it names the list Unit 2 Week 5 and gives the twelve words in order', async ({ page }) => {
    test.setTimeout(300_000);
    const read = await importOnDevice(page, UNIT2_PHOTO);
    expect(read).toEqual({ name: 'Unit 2 Week 5', words: WORDS });
  });

  test('AC2: scaled to 50%, 75% and 150% and re-encoded at quality 60 and 92, every copy gives the same', async ({ page }) => {
    const dir = mkdtempSync(join(tmpdir(), 'unit2-'));
    try {
      const source = readFileSync(UNIT2_PHOTO);
      const { width = 0 } = await sharp(source).metadata();
      const variants: Array<[string, Buffer]> = [
        ['scale-50', await sharp(source).resize({ width: Math.round(width * 0.5) }).jpeg({ quality: 92 }).toBuffer()],
        ['scale-75', await sharp(source).resize({ width: Math.round(width * 0.75) }).jpeg({ quality: 92 }).toBuffer()],
        ['scale-150', await sharp(source).resize({ width: Math.round(width * 1.5) }).jpeg({ quality: 92 }).toBuffer()],
        ['quality-60', await sharp(source).jpeg({ quality: 60 }).toBuffer()],
        ['quality-92', await sharp(source).jpeg({ quality: 92 }).toBuffer()],
      ];
      test.setTimeout(variants.length * 300_000);
      const reads: Record<string, { name: string; words: string[] }> = {};
      for (const [label, bytes] of variants) {
        const path = join(dir, `${label}.jpg`);
        writeFileSync(path, bytes);
        reads[label] = await importOnDevice(page, path);
      }
      const want = Object.fromEntries(variants.map(([label]) => [label, { name: 'Unit 2 Week 5', words: WORDS }]));
      expect(reads).toEqual(want);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
