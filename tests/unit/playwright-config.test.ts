// The phone Playwright project finds its specs by a name convention, never a hand-kept list (mw-g2cslw4.34): two stories that each add a
// phone spec used to edit the same two lines of playwright.config.ts and conflict at landing. A phone spec is `tests/e2e/<name>.phone.spec.ts`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');
const config = readFileSync(join(root, 'playwright.config.ts'), 'utf-8');
// the config without its comments: a comment may name a spec, the code may not
const code = config.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');
const e2e = readdirSync(join(root, 'tests', 'e2e'));

describe('the Playwright config finds the phone specs by convention (mw-g2cslw4.34)', () => {
  it('names no spec file: a spec in the config is a glob, never one file', () => {
    // a file name is a run of name characters, then .spec., right after a slash or a quote; a glob has a * or a ( there
    const named = code.match(/(^|[/'"`])[\w-]+(\.[\w-]+)*\.spec\.[cm]?[jt]sx?/gm) ?? [];
    expect(named).toEqual([]);
  });

  it('the phone project matches *.phone.spec.ts and the chromium project ignores it', () => {
    expect(config).toMatch(/PHONE_SPEC\s*=\s*'\*\*\/\*\.phone\.spec\.ts'/);
    expect(code).toMatch(/testMatch:\s*\[?PHONE_SPEC\b/);
    expect(code).toMatch(/testIgnore:\s*\[?PHONE_SPEC\b/);
  });

  it('every spec the phone project ran before is a phone spec by name, and none else is', () => {
    const phone = e2e.filter((name) => name.endsWith('.phone.spec.ts'));
    expect(phone).toEqual(
      expect.arrayContaining([
        'phone-width.phone.spec.ts',
        'times-tables.phone.spec.ts',
        'times-tables-demo.phone.spec.ts',
        'answer-pad-fits.phone.spec.ts',
        'fill-tray-pinned.phone.spec.ts',
      ]),
    );
    for (const old of ['phone-width', 'times-tables', 'times-tables-demo', 'answer-pad-fits', 'fill-tray-pinned']) {
      expect(e2e).not.toContain(`${old}.spec.ts`);
    }
  });

  it('docs/testing.md says where a new phone spec goes', () => {
    expect(readFileSync(join(root, 'docs', 'testing.md'), 'utf-8')).toContain('Where a new phone spec goes');
  });
});
