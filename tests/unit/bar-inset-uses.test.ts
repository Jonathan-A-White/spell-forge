// mw-r3lxnc9.65: the 48 px floor under a foot of the screen holds only where the phone's own bar covers the window, so every place that keeps it
// takes it from --sf-bar-inset (set by src/shell/bar-inset.ts) and names it only as the value that holds until the property is set.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const sources = readdirSync('src', { recursive: true, encoding: 'utf-8' })
  .filter((file) => /\.(tsx?|css)$/.test(file) && file !== join('shell', 'bar-inset.ts'));

describe('the floor at the foot of the screen', () => {
  it('is never written as a fixed 48 px outside the fallback of --sf-bar-inset', () => {
    const fixed = sources.filter((file) => {
      const text = readFileSync(join('src', file), 'utf-8').replaceAll('var(--sf-bar-inset, max(env(safe-area-inset-bottom), 48px))', '');
      return /env\(safe-area-inset-bottom\)\s*,\s*48px/.test(text);
    });
    expect(fixed).toEqual([]);
  });
});
