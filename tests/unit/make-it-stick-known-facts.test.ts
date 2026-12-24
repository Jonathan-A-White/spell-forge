// tests/unit/make-it-stick-known-facts.test.ts: the design says what follows when the known facts are short (mw-r3lxnc9.37; docs/make-it-stick.md,
// decision 2, 'Known facts mixed in'). The rule itself is tested over knownBetween in meet-pick.test.ts; this holds the design's paragraph to it.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const doc = readFileSync(resolve(__dirname, '../../docs/make-it-stick.md'), 'utf8');
const paragraph = doc.split('\n').find((line) => line.startsWith('**Known facts mixed in.**')) ?? '';

describe("the design's 'Known facts mixed in'", () => {
  it("says that the other open tables' probably-known facts follow when the list is short", () => {
    expect(paragraph).toContain('the probably-known facts of the other open tables follow');
  });
});
