#!/usr/bin/env node
// A change to the photo reader can break reading on a phone and still land: the gate reads the real photos only in Node
// (tests/unit/ocr-image.test.ts, sharp standing in for the canvas), and the path a phone uses, the built app in Chromium
// (tests/e2e/ocr-real-photos-on-device.spec.ts), ran only in `npm run test:nightly` (mw-y5jw6dw).
//
//   npm run test:ocr-changed
//
// Reads the files changed since the merge-base with origin/main (committed, uncommitted and new). When one is under
// src/ocr/, is a photo in tests/fixtures/, or is the spec or its helper, it runs that spec in Chromium against the
// built app and exits with its status. Otherwise it prints 'no photo-reading file changed' and exits 0, building
// nothing. With no origin/main to compare with it says so and runs the spec: it never skips on a doubt.
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const SPEC = 'tests/e2e/ocr-real-photos-on-device.spec.ts';
const HELPER = 'tests/e2e/photo-on-device.ts';
const PHOTO = /^tests\/fixtures\/[^/]+\.(jpe?g|png|webp|heic|heif|gif|bmp|tiff?)$/i;

/** True for a path (from the repo root) that can change how a photo is read. */
export function isPhotoReadingFile(path) {
  const file = path.replace(/\\/g, '/').replace(/^\.\//, '');
  return file.startsWith('src/ocr/') || PHOTO.test(file) || file === SPEC || file === HELPER;
}

/** Whether to run the spec: null (no merge-base to compare with) runs it. */
export function shouldRunPhotoSpec(changed) {
  return changed === null || changed.some(isPhotoReadingFile);
}

/** The files changed since the merge-base with origin/main, or null when there is none. `git` runs git with the arguments and gives its output. */
export function changedFiles(git) {
  let base;
  try {
    base = git(['merge-base', 'HEAD', 'origin/main']).trim();
  } catch {
    return null;
  }
  if (!base) return null;
  const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
  // diff against the base names committed and uncommitted changes to tracked files; ls-files adds the files not yet tracked
  const diff = lines(git(['diff', '--name-only', base]));
  const untracked = lines(git(['ls-files', '--others', '--exclude-standard']));
  return [...new Set([...diff, ...untracked])];
}

function main() {
  const git = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const changed = changedFiles(git);
  if (changed === null) console.log('no merge-base with origin/main to compare with: running the real-photo spec');
  else if (!shouldRunPhotoSpec(changed)) {
    console.log('no photo-reading file changed');
    return 0;
  } else console.log(`a photo-reading file changed (${changed.filter(isPhotoReadingFile).join(', ')}): running the real-photo spec`);
  const bin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const run = spawnSync(bin, ['playwright', 'test', '--project=chromium', SPEC], { stdio: 'inherit' });
  return run.status ?? 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main());
