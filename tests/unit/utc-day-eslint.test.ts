// Lint refuses a UTC day in src: a day key cut from toISOString(), or a Date made from a bare 'YYYY-MM-DD'
// (pwa-kit/day's no-utc-day, mw-mr4xgrw.246).
import { describe, it, expect } from 'vitest';
import { ESLint } from 'eslint';
import { join } from 'node:path';

const RULE = 'pwa-kit-day/no-utc-day';

async function refusals(source: string, file: string): Promise<number> {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [result] = await eslint.lintText(source, { filePath: join(process.cwd(), file) });
  return result.messages.filter((m) => m.ruleId === RULE).length;
}

describe('the UTC day in src', () => {
  it('refuses a day key cut from toISOString()', async () => {
    expect(await refusals('export const today = new Date().toISOString().slice(0, 10);\n', 'src/core/utc-day-fixture.ts')).toBe(1);
  });

  it('refuses a Date made from a bare day, in a component too', async () => {
    expect(await refusals("export const due = new Date('2026-12-26');\n", 'src/features/dashboard/utc-day-fixture.tsx')).toBe(1);
  });

  it('leaves tests out', async () => {
    expect(await refusals('export const today = new Date().toISOString().slice(0, 10);\n', 'tests/unit/utc-day-fixture.test.ts')).toBe(0);
  });
});
