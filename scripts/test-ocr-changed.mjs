#!/usr/bin/env node
// A change to the photo reader can break reading on a phone and still land: the gate reads the real photos only in Node
// (tests/unit/ocr-image.test.ts, sharp standing in for the canvas), and the path a phone uses, the built app in Chromium
// (tests/e2e/ocr-real-photos-on-device.spec.ts), ran only in `npm run test:nightly` (mw-y5jw6dw).
//
//   npm run test:ocr-changed
//
// Reads the files changed since the merge-base with origin/main (committed, uncommitted and new). When one is under
// src/ocr/, is a photo in tests/fixtures/, or is a photo spec (any tests/e2e/*.spec.ts importing ./photo-on-device) or
// its helper, it runs every photo spec in Chromium in one playwright call (the app is built and served once) and exits
// with its status. Otherwise it prints 'no photo-reading file changed' and exits 0, building nothing. With no
// origin/main to compare with it says so and runs the specs: it never skips on a doubt.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const E2E = 'tests/e2e';
const HELPER = 'tests/e2e/photo-on-device.ts';
const IMPORTS_HELPER = /from\s+['"]\.\/photo-on-device(\.ts)?['"]/;
const PHOTO = /^tests\/fixtures\/[^/]+\.(jpe?g|png|webp|heic|heif|gif|bmp|tiff?)$/i;

/** The specs that read a photo in the built app: every tests/e2e/*.spec.ts that imports the helper, read from the folder so a new one is not forgotten. */
export function photoSpecs(root = ROOT) {
  return readdirSync(join(root, E2E))
    .filter((name) => name.endsWith('.spec.ts'))
    .filter((name) => IMPORTS_HELPER.test(readFileSync(join(root, E2E, name), 'utf8')))
    .sort()
    .map((name) => `${E2E}/${name}`);
}

/** True for a path (from the repo root) that can change how a photo is read. `specs` are the photo specs (read from tests/e2e by default). */
export function isPhotoReadingFile(path, specs = photoSpecs()) {
  const file = path.replace(/\\/g, '/').replace(/^\.\//, '');
  return file.startsWith('src/ocr/') || PHOTO.test(file) || file === HELPER || specs.includes(file);
}

/** Whether to run the specs: null (no merge-base to compare with) runs them. */
export function shouldRunPhotoSpec(changed, specs = photoSpecs()) {
  return changed === null || changed.some((file) => isPhotoReadingFile(file, specs));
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
  const specs = photoSpecs();
  const git = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const changed = changedFiles(git);
  if (changed === null) console.log('no merge-base with origin/main to compare with: running the real-photo specs');
  else if (!shouldRunPhotoSpec(changed, specs)) {
    console.log('no photo-reading file changed');
    return 0;
  } else console.log(`a photo-reading file changed (${changed.filter((file) => isPhotoReadingFile(file, specs)).join(', ')}): running the real-photo specs`);
  const bin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const run = spawnSync(bin, ['playwright', 'test', '--project=chromium', ...specs], { stdio: 'inherit' });
  return run.status ?? 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main());
