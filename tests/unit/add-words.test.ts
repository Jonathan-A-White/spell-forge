// A word is stored with a straight apostrophe, so the on-screen keyboard (which has one) can type it.
import { describe, it, expect } from 'vitest';
import { normalizeWords, cleanWordText } from '../../src/features/word-lists/add-words';

describe('normalizeWords', () => {
  it('keeps a curly apostrophe as a straight one', () => {
    expect(normalizeWords(['let’s'])).toEqual(["let's"]);
  });

  it('reads the other apostrophe marks as straight ones and still drops repeats', () => {
    expect(normalizeWords(['Don‘t', 'don’t', "don't", 'can´t', 'it`s', 'y’all', 'ʼtis'])).toEqual([
      "don't",
      "can't",
      "it's",
      "y'all",
      "'tis",
    ]);
  });

  it('still trims, lowercases and drops blanks', () => {
    expect(normalizeWords(['  Cat ', '', '  '])).toEqual(['cat']);
  });
});

describe('cleanWordText', () => {
  it('trims, lowercases and straightens the apostrophe', () => {
    expect(cleanWordText('  Let’s ')).toBe("let's");
  });
});
