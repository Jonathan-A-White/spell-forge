// src/i18n/spelling-fold.ts — How a typed answer is compared with a word (mw-bpzej7m).
//
// A word list can hold a letter the child's keyboard has no key for ("café" on the English
// keyboard, which has a to z). Such a letter is graded as its base letter ("cafe" is right),
// while the word is still shown with its accent. A letter the keyboard HAS is graded exactly
// (Spanish "niño" typed "nino" is wrong, because the Spanish keyboard has ñ).
// Every typed-answer grading path compares through sameSpelling.

import { getLanguageConfig } from './language-registry';

/** Every character the language's on-screen and physical keyboard can type. */
function keysOf(language: string): Set<string> {
  const config = getLanguageConfig(language);
  return new Set([
    ...config.alphabet.split(''),
    ...config.extraCharacters,
    ...(config.accentRow ?? []),
    ...(config.keyboardRows?.flat() ?? []),
  ]);
}

/** A letter's base: "é" -> "e", "ñ" -> "n"; a letter with no accent comes back as it was. */
function baseLetter(ch: string): string {
  return ch.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Trimmed, lower-cased text with each letter the language's keyboard has no key for folded to its base letter. */
export function foldForKeyboard(text: string, language = 'en'): string {
  const keys = keysOf(language);
  let out = '';
  for (const ch of text.trim().toLowerCase().normalize('NFC')) {
    out += keys.has(ch) ? ch : baseLetter(ch);
  }
  return out;
}

/** Whether a typed answer spells the word, on the keyboard the child typed it on. */
export function sameSpelling(attempt: string, word: string, language = 'en'): boolean {
  return foldForKeyboard(attempt, language) === foldForKeyboard(word, language);
}
