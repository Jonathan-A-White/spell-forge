// src/ocr/import-clean.ts — The one clean-up of an imported or pasted word list (mw-coyi5b9).
//
// A sheet is a heading (Unit 2, Week 5, Spelling Words), usually numbered words, and sometimes scraps of
// the next page at the edge. Every way a list comes in goes through cleanImportedList: the photo read on the
// device (local.ts, remote.ts), the words the factory answers (photo-import.ts), and text pasted into the
// editor's words (list-editor.tsx). It gives the words, and the name the heading says.
//
// Not a caller, on purpose: a QR code is a Kestrel list already (name and words as the app wrote them), and
// the tutor fills the editor's fields from what the child's grown-up said.

import { isPlausibleWord, normalizeToken } from './utils.ts';

export interface CleanedList {
  /** The heading read as a name ('Unit 2 Week 5'), or null when the sheet has none. */
  name: string | null;
  /** The words, lowercase, in the order written, apostrophes kept, each once. */
  words: string[];
}

export interface CleanOptions {
  /**
   * The text is a recognizer's read of a photo: each token of a line is a word and must look like one, so
   * noise is dropped. Without it the text is typed, pasted or answered: a line (or a comma part) is one entry,
   * short words and phrases included.
   */
  ocr?: boolean;
}

/** Words that give a sheet its structure and are never what is being spelled, wherever they stand. */
const STRUCTURE = new Set(['spelling', 'words', 'word', 'unit', 'week', 'lesson', 'name', 'date', 'list', 'test']);
/** Of those, the ones that are dropped even alone on a line (a lone 'list' or 'test' may be a word to spell). */
const ALWAYS_STRUCTURE = new Set(['spelling', 'words', 'unit', 'lesson']);

const NUMBERED = /^[([]?\d{1,3}\s*[.):\]-]\s*(\S.*)$|^\d{1,3}\s+(\S.*)$/;
/**
 * A number the recognizer read as letters: '1.' as 'l.' or 'I.', '10.' as 'lO.', '1' as '|'. It needs the
 * separator and a space after it, so a word that starts with those letters ('lion', 'Island') is not one.
 */
const MISREAD_NUMBER = /^[([]?(?=[0-9lIO|]{1,3}\s*[.):\]])[0-9lIO|]{1,3}\s*[.):\]]\s+(\S.*)$|^\|\s+(\S.*)$/;
const BULLETED = /^(?:[•·●▪◦]\s*|[*–—-]\s+)(\S.*)$/;
const NUMERAL_ONLY = /^[([]?\d{1,3}[.):\])]?$|^[([]?[lIO|]{1,3}[.):\])]$|^\|$/;
/** 'Unit 2', 'Week 5', 'Lesson 12': the part of a heading that names a list. */
const NUMBERED_HEADING = /\b(unit|week|lesson|chapter|set|term|day|list|test)\s*\.?\s*#?(\d{1,3})\b/gi;
/** 'Name: ____', 'Date: 8 Dec': a label the child fills in, not a title (a lone 'name' is a word). */
const LABEL_LINE = /^(name|date|class|teacher|score|grade)\b\s*(:|_{2,}|\.{3,})/i;
const MAX_NAME = 60;

/** The text of a numbered or bulleted line without its number or bullet; null for a line that has none. */
function listedText(line: string): string | null {
  const match = NUMBERED.exec(line) ?? MISREAD_NUMBER.exec(line) ?? BULLETED.exec(line);
  return match ? (match[1] ?? match[2]).trim() : null;
}

function tokensOf(line: string): string[] {
  return line.toLowerCase().split(/[^a-z’']+/).filter(Boolean);
}

/** A line of structure words only ('Spelling Words', 'Word List'), or a lone word that is only ever structure. */
function isStructureLine(line: string): boolean {
  const words = tokensOf(line);
  if (words.length === 0) return false;
  if (words.length === 1) return ALWAYS_STRUCTURE.has(words[0]);
  return words.every((word) => STRUCTURE.has(word));
}

function isHeadingLine(line: string): boolean {
  NUMBERED_HEADING.lastIndex = 0;
  return NUMBERED_HEADING.test(line) || LABEL_LINE.test(line) || isStructureLine(line);
}

function titleCase(text: string): string {
  return text.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, gap: string, letter: string) => gap + letter.toUpperCase());
}

/** 'UNIT 2' and 'WEEK 5' read 'Unit 2 Week 5'; else the first heading line that is not only structure words. */
function nameFrom(headings: string[]): string | null {
  const numbered: string[] = [];
  for (const line of headings) {
    for (const match of line.matchAll(NUMBERED_HEADING)) numbered.push(`${titleCase(match[1])} ${Number(match[2])}`);
  }
  if (numbered.length > 0) return numbered.join(' ').slice(0, MAX_NAME);
  for (const line of headings) {
    if (LABEL_LINE.test(line) || isStructureLine(line)) continue;
    const letters = line.replace(/[^A-Za-z]/g, '');
    if (letters.length >= 5 && line.trim().length <= MAX_NAME && !/\d/.test(line) && tokensOf(line).every((token) => token.length >= 2)) return titleCase(line.trim().replace(/\s+/g, ' '));
  }
  return null;
}

/** The entries one typed line holds: its comma parts, each trimmed to its letters, apostrophes and inner spaces. */
function typedEntries(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.toLowerCase().replace(/[‘’ʼ´`]/g, "'").replace(/[^\p{L}'\- ]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s'-]+|[\s'-]+$/g, ''))
    .filter((entry) => /\p{L}/u.test(entry) && !isStructureLine(entry));
}

function entriesOf(text: string, ocr: boolean): string[] {
  if (!ocr) return typedEntries(text);
  return text
    .split(/\s+/)
    .map(normalizeToken)
    .filter((token) => token !== '' && isPlausibleWord(token) && !(NUMERAL_ONLY.test(token) || ALWAYS_STRUCTURE.has(token)));
}

/**
 * Cleans an imported list: `input` is the text (lines kept) or the list of entries the factory answered.
 *  - A sheet with two or more numbered (or bulleted) lines keeps only those: the heading lines above them name
 *    the list and everything else (edge scraps, footers) is dropped.
 *  - A sheet that is not numbered loses its heading lines (a Unit or Week number, 'Spelling Words', Name:, Date:)
 *    and the rest is the words.
 *  - Numerals are never words, and an apostrophe inside a word stays (aren't, won't).
 */
export function cleanImportedList(input: string | readonly string[], options: CleanOptions = {}): CleanedList {
  const ocr = options.ocr === true;
  const lines = (typeof input === 'string' ? input.split(/\r?\n/) : [...input]).map((line) => line.trim()).filter((line) => line !== '');

  const listed = lines.map(listedText);
  const numbered = listed.filter((text) => text !== null).length >= 2;

  let headings: string[];
  let bodies: string[];
  if (numbered) {
    const first = listed.findIndex((text) => text !== null);
    headings = lines.slice(0, first);
    bodies = listed.filter((text): text is string => text !== null);
  } else {
    headings = lines.filter(isHeadingLine);
    bodies = lines.filter((line) => !isHeadingLine(line)).map((line) => listedText(line) ?? line).filter((line) => !NUMERAL_ONLY.test(line));
  }

  const seen = new Set<string>();
  const words: string[] = [];
  for (const body of bodies) {
    for (const entry of entriesOf(body, ocr)) {
      if (seen.has(entry)) continue;
      seen.add(entry);
      words.push(entry);
    }
  }
  return { name: nameFrom(headings), words };
}
