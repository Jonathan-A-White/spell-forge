// npm run test:ocr-changed (mw-y5jw6dw): which changed files make the real-photo browser spec run before a landing.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { changedFiles, isPhotoReadingFile, photoSpecs, shouldRunPhotoSpec } from '../../scripts/test-ocr-changed.mjs';

describe('shouldRunPhotoSpec', () => {
  it('says run for a file under src/ocr/', () => {
    expect(shouldRunPhotoSpec(['src/ocr/local.ts'])).toBe(true);
    expect(shouldRunPhotoSpec(['README.md', 'src/ocr/deep/helper.ts'])).toBe(true);
  });

  it('says run for a photo in tests/fixtures/', () => {
    expect(shouldRunPhotoSpec(['tests/fixtures/real-photo-upright.jpg'])).toBe(true);
    expect(shouldRunPhotoSpec(['tests/fixtures/spelling-list-unit3-wk6.jpg'])).toBe(true);
    expect(shouldRunPhotoSpec(['tests/fixtures/photo.PNG'])).toBe(true);
  });

  it('says run for the spec and its helper', () => {
    expect(shouldRunPhotoSpec(['tests/e2e/ocr-real-photos-on-device.spec.ts'])).toBe(true);
    expect(shouldRunPhotoSpec(['tests/e2e/photo-on-device.ts'])).toBe(true);
  });

  it('says run for the Unit 2 photo spec alone (mw-5uuyivo)', () => {
    expect(shouldRunPhotoSpec(['tests/e2e/unit2-photo-on-device.spec.ts'])).toBe(true);
  });

  it('says skip for files that are not the photo reader', () => {
    expect(shouldRunPhotoSpec(['src/App.tsx'])).toBe(false);
    expect(shouldRunPhotoSpec(['src/ocrish/x.ts', 'tests/fixtures/maths/kept.json', 'tests/e2e/tutor.spec.ts'])).toBe(false);
  });

  it('says skip for an empty list', () => {
    expect(shouldRunPhotoSpec([])).toBe(false);
  });

  it('says run when there is no merge-base (null): it never skips on a doubt', () => {
    expect(shouldRunPhotoSpec(null)).toBe(true);
  });
});

describe('photoSpecs', () => {
  it('holds every spec that imports the photo-on-device helper, read from tests/e2e', () => {
    const importing = readdirSync('tests/e2e')
      .filter((name) => name.endsWith('.spec.ts'))
      .filter((name) => /from\s+['"]\.\/photo-on-device(\.ts)?['"]/.test(readFileSync(`tests/e2e/${name}`, 'utf8')))
      .map((name) => `tests/e2e/${name}`)
      .sort();
    expect(importing.length).toBeGreaterThanOrEqual(2);
    expect(photoSpecs()).toEqual(importing);
    expect(photoSpecs()).toContain('tests/e2e/ocr-real-photos-on-device.spec.ts');
    expect(photoSpecs()).toContain('tests/e2e/unit2-photo-on-device.spec.ts');
  });

  it('leaves out the word-list photo import spec: its photo goes to a faked factory, not src/ocr', () => {
    expect(photoSpecs()).not.toContain('tests/e2e/word-list-photo-import.spec.ts');
  });
});

describe('isPhotoReadingFile', () => {
  it('reads paths written with backslashes or a leading ./', () => {
    expect(isPhotoReadingFile('./src/ocr/local.ts')).toBe(true);
    expect(isPhotoReadingFile('src\\ocr\\local.ts')).toBe(true);
  });
});

describe('changedFiles', () => {
  it('gives null with no origin/main to compare with', () => {
    const git = (args: string[]) => {
      if (args[0] === 'merge-base') throw new Error('fatal: Not a valid object name origin/main');
      return '';
    };
    expect(changedFiles(git)).toBeNull();
  });

  it('joins the diff against the merge-base with the untracked files, without repeats', () => {
    const git = (args: string[]) => {
      if (args[0] === 'merge-base') return 'abc123\n';
      if (args[0] === 'diff') return 'src/App.tsx\nsrc/ocr/local.ts\n';
      if (args[0] === 'ls-files') return 'src/ocr/local.ts\nsrc/ocr/new.ts\n';
      return '';
    };
    expect(changedFiles(git)).toEqual(['src/App.tsx', 'src/ocr/local.ts', 'src/ocr/new.ts']);
  });
});
