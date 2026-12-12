// src/data/word-text.ts — How a word's text is kept. A leaf module (it imports nothing), so the database
// upgrade and the backup restore can use it without a cycle; the editor reaches it through add-words.ts.

/** One word as it is kept: trimmed, lowercase, any curly or slanted apostrophe made the straight one the on-screen keyboard types. */
export function cleanWordText(word: string): string {
  return word.trim().toLowerCase().replace(/[‘’ʼ´`]/g, "'");
}
