// The Kestrel kit is generic UI that could move to pwa-kit (docs/kestrel-home.md section 5): src/kit imports React and nothing of the app.
// A file there imports only 'react' (and its jsx runtime) and other files of src/kit.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const KIT = join(__dirname, '..', '..', 'src', 'kit');
const ALLOWED = new Set(['react', 'react/jsx-runtime', 'react/jsx-dev-runtime']);

function filesOf(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesOf(path) : [path];
  });
}

/** Every module specifier a source file names: import ... from 'x', import 'x', export ... from 'x', import('x'), require('x'). */
export function specifiersOf(source: string): string[] {
  const found: string[] = [];
  const patterns = [/\b(?:import|export)\s[^'";]*?\sfrom\s*['"]([^'"]+)['"]/g, /\bimport\s*['"]([^'"]+)['"]/g, /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g, /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g];
  for (const pattern of patterns) for (const match of source.matchAll(pattern)) found.push(match[1]);
  return found;
}

describe('src/kit imports React and nothing of the app (mw-9m54psq.9)', () => {
  const files = filesOf(KIT);

  it('holds the four pieces and a barrel', () => {
    const names = files.map((file) => relative(KIT, file)).sort();
    expect(names).toEqual(expect.arrayContaining(['DoorCard.tsx', 'RowLink.tsx', 'ScreenHeader.tsx', 'StatTile.tsx', 'index.ts']));
  });

  it('the reader sees a bad import', () => {
    expect(specifiersOf(`import { a } from '../shell/x';\nimport React from "react";\nexport * from './Y';\nimport './z.css';`)).toEqual(['../shell/x', 'react', './Y', './z.css']);
  });

  it.each(files.map((file) => [relative(KIT, file), file]))('%s imports only react and files of src/kit', (_name, file) => {
    for (const specifier of specifiersOf(readFileSync(file, 'utf-8'))) {
      if (ALLOWED.has(specifier)) continue;
      expect(specifier.startsWith('.'), `${specifier} is not react or a relative file`).toBe(true);
      const target = resolve(dirname(file), specifier);
      expect(relative(KIT, target).startsWith('..'), `${specifier} leaves src/kit`).toBe(false);
    }
  });
});
