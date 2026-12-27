// mw-r3lxnc9.99: code that lost its caller is taken away, not left as a second, stale copy of what the app does: a screen or
// shell file that no file of src imports, a name src/audio exports that nothing uses, and the module map's old words for
// code that is gone.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '../..');
const SRC = join(ROOT, 'src');

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(dir, entry.name)) : /\.tsx?$/.test(entry.name) ? [join(dir, entry.name)] : [],
  );

/** A file's text without its comment lines: a name in a comment is not a use. */
const code = (file: string): string =>
  readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
    .join('\n');

const all = sources(SRC);

/** The files a file's relative imports (static or lazy) lead to. */
const imported = (file: string): string[] =>
  [...code(file).matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"](\.[^'"]+)['"]/g)].flatMap(([, specifier]) => {
    const path = resolve(dirname(file), specifier);
    return [path, `${path}.ts`, `${path}.tsx`, join(path, 'index.ts')].filter((p) => /\.tsx?$/.test(p) && existsSync(p)).slice(0, 1);
  });

describe('dead code stays gone', () => {
  // a module's barrel index.ts is its door by the rig's rule (CLAUDE.md), imported or not
  it('every file of src/features and src/shell but a barrel is imported by a file of src', () => {
    const used = new Set(all.flatMap(imported));
    const unused = all.map((f) => relative(ROOT, f)).filter((f) => /^src\/(features|shell)\//.test(f) && !f.endsWith('/index.ts') && !used.has(join(ROOT, f)));
    expect(unused).toEqual([]);
  });

  it('every value src/audio exports is used by something', () => {
    const barrel = join(SRC, 'audio/index.ts');
    const names = [...code(barrel).matchAll(/^export \{([^}]+)\} from/gm)].flatMap(([, list]) => list.split(',').map((n) => n.trim()));
    const text = all.filter((f) => f !== barrel).map(code).join('\n');
    // one mention is the declaration itself
    const unused = names.filter((name) => (text.match(new RegExp(`\\b${name}\\b`, 'g'))?.length ?? 0) < 2);
    expect(unused).toEqual([]);
  });

  it('the module map gives speech.ts no line count and names no function that is gone', () => {
    const map = readFileSync(join(ROOT, 'docs/module-map.md'), 'utf8');
    expect(map).not.toMatch(/speech\.ts`? \(\d+ lines|buildStrategies/);
  });
});
