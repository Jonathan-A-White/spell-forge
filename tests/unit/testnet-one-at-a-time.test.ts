// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The testnet files all spend from the same harness addresses. vitest.testnet.config.ts
// says `fileParallelism: false`, but VITEST_MAX_WORKERS in the environment overrides
// that, so the script has to set the variable itself.
describe('npm run test:bsv:testnet', () => {
  it('runs one file at a time whatever VITEST_MAX_WORKERS the shell holds', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };

    expect(pkg.scripts['test:bsv:testnet']).toMatch(/^VITEST_MAX_WORKERS=1 vitest run /);
  });
});
