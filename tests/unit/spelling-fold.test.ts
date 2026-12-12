import { describe, it, expect } from 'vitest';
import { foldForKeyboard, sameSpelling } from '../../src/i18n/spelling-fold';

describe('spelling fold (mw-bpzej7m)', () => {
  it('folds a letter the English keyboard has no key for to its base letter', () => {
    expect(foldForKeyboard('Café')).toBe('cafe');
    expect(sameSpelling('cafe', 'café')).toBe(true);
    expect(sameSpelling('café', 'cafe')).toBe(true);
    expect(sameSpelling('cafs', 'café')).toBe(false);
  });

  it('reads a decomposed accent the same as a composed one', () => {
    expect(sameSpelling('cafe', 'café')).toBe(true);
  });

  it('keeps a letter the keyboard has: Spanish ñ and the accent row', () => {
    expect(sameSpelling('nino', 'niño', 'es')).toBe(false);
    expect(sameSpelling('niño', 'niño', 'es')).toBe(true);
    expect(sameSpelling('cafe', 'café', 'es')).toBe(false);
  });

  it('keeps the apostrophe and the hyphen the English keyboard has', () => {
    expect(foldForKeyboard("let's well-known")).toBe("let's well-known");
  });
});
