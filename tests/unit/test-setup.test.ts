// mw-r3lxnc9.114: jsdom has no ResizeObserver, and the Word Search grid makes one in an effect. A describe's afterEach runs before the file's (the one
// that unmounts the page), so a test that took its own stub away left a pending effect with no ResizeObserver at all. tests/setup.ts gives every test
// one, so that taking a stub away puts that one back.
import { describe, expect, it, vi } from 'vitest';

describe('tests/setup.ts', () => {
  it('leaves a ResizeObserver behind when a test takes its own stub away', () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    vi.unstubAllGlobals();
    expect(() => new ResizeObserver(() => undefined).observe(document.body)).not.toThrow();
  });
});
