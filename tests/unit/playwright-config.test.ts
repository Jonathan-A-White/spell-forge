// The phone project finds its specs by a folder, not by a hand-kept list (mw-g2cslw4.34): two stories that each add a phone spec used to
// edit the same two lines of playwright.config.ts and conflict at landing. A phone spec is a file in tests/e2e/phone/; the config names none.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');
const config = readFileSync(join(root, 'playwright.config.ts'), 'utf-8');
const PHONE_DIR = join(root, 'tests', 'e2e', 'phone');
const phoneSpecs = (): string[] => readdirSync(PHONE_DIR).filter((name) => name.endsWith('.spec.ts'));

describe('playwright.config.ts names no spec file (mw-g2cslw4.34)', () => {
  it('has no *.spec.ts file name, in a string or a comment-free line, so adding a spec never edits it', () => {
    const code = config
      .split('\n')
      .filter((line) => !/^\s*\/\//.test(line))
      .join('\n');
    const named = code.match(/[\w@()|!*-]+\.spec\b/g) ?? [];
    expect(named).toEqual([]);
  });

  it('keeps no hand list of phone specs', () => {
    expect(config).not.toMatch(/PHONE_SPECS|NOT_PHONE_SPEC/);
  });

  it('the phone project runs the folder tests/e2e/phone and the chromium project leaves it out', () => {
    expect(config).toMatch(/testDir:\s*'\.\/tests\/e2e\/phone'/);
    expect(config).toMatch(/testIgnore:\s*\[?\s*'\*\*\/phone\/\*\*'/);
  });

  it('the phone folder holds the phone specs, and each one joins the phone project by being there', () => {
    const names = phoneSpecs();
    for (const name of ['phone-width.spec.ts', 'times-tables.spec.ts', 'times-tables-demo.spec.ts']) {
      expect(names).toContain(name);
    }
  });

  it('no phone spec is left in tests/e2e itself', () => {
    const top = readdirSync(join(root, 'tests', 'e2e'));
    for (const name of phoneSpecs()) expect(top).not.toContain(name);
  });
});

describe('the guides describe how a phone spec joins now (mw-g2cslw4.86)', () => {
  const guides = (): string[] => {
    const docs = readdirSync(join(root, 'docs'))
      .filter((name) => name.endsWith('.md'))
      .map((name) => join('docs', name));
    return ['CLAUDE.md', ...docs];
  };

  it('no guide names the old hand list PHONE_SPECS or NOT_PHONE_SPEC', () => {
    const found = guides().filter((file) => /PHONE_SPECS|NOT_PHONE_SPEC/.test(readFileSync(join(root, file), 'utf-8')));
    expect(found).toEqual([]);
  });

  it('CLAUDE.md names a phone spec by the folder it is in now, tests/e2e/phone/', () => {
    const text = readFileSync(join(root, 'CLAUDE.md'), 'utf-8');
    const moved = phoneSpecs().filter((name) => text.includes(`tests/e2e/${name}`));
    expect(moved).toEqual([]);
  });

  it('no guide names phone-width.spec.ts at its old path in tests/e2e itself (mw-g2cslw4.88)', () => {
    const found = guides().filter((file) => readFileSync(join(root, file), 'utf-8').includes('tests/e2e/phone-width'));
    expect(found).toEqual([]);
  });
});

describe('no guide names a times tables phone spec at the old path (mw-g2cslw4.90)', () => {
  const docs = (): string[] =>
    readdirSync(join(root, 'docs'))
      .filter((name) => name.endsWith('.md'))
      .map((name) => join('docs', name));

  it('the times tables specs are named tests/e2e/phone/..., never tests/e2e/times-tables...', () => {
    const found = docs().filter((file) => readFileSync(join(root, file), 'utf-8').includes('tests/e2e/times-tables'));
    expect(found).toEqual([]);
  });

  it('no guide names any phone spec that exists at its old path in tests/e2e itself', () => {
    const found: string[] = [];
    for (const file of ['CLAUDE.md', ...docs()]) {
      const text = readFileSync(join(root, file), 'utf-8');
      for (const name of phoneSpecs()) if (text.includes(`tests/e2e/${name}`)) found.push(`${file}: ${name}`);
    }
    expect(found).toEqual([]);
  });
});
