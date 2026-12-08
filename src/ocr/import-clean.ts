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
/** The words that, with a number, name a list: 'Unit 2', 'Week 5', 'Lesson 12'. */
export const HEADING_WORDS = ['unit', 'week', 'lesson', 'chapter', 'set', 'term', 'day', 'list', 'test'] as const;
/** 'Unit 2', 'Week 5', 'Lesson 12': the part of a heading that names a list. */
const NUMBERED_HEADING = new RegExp(`\\b(${HEADING_WORDS.join('|')})\\s*[.,:]?\\s*#?(\\d{1,3})\\b`, 'gi');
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

/** A word that gives a sheet its structure ('Spelling', 'Words', 'Unit'), never one being spelled. */
export function isStructureWord(word: string): boolean {
  return STRUCTURE.has(word.toLowerCase());
}

/** A line that heads a sheet: 'Unit 2 Week 5', 'Name: ____', or structure words only ('Spelling Words'). */
export function isHeadingLine(line: string): boolean {
  NUMBERED_HEADING.lastIndex = 0;
  return NUMBERED_HEADING.test(line) || LABEL_LINE.test(line) || isStructureLine(line);
}

function titleCase(text: string): string {
  return text.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, gap: string, letter: string) => gap + letter.toUpperCase());
}

/** 'UNIT 2' and 'WEEK 5' read 'Unit 2 Week 5'; else the first heading line that is not only structure words. */
function nameFrom(headings: string[]): string | null {
  const numbered: string[] = [];
  // Joined, so a heading the recognizer split over lines ('UNIT' / '2 WEEK' / '5') still reads whole.
  for (const match of headings.join(' ').matchAll(NUMBERED_HEADING)) numbered.push(`${titleCase(match[1])} ${Number(match[2])}`);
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

// ─── A photographed sheet (ocr: true) ───────────────────────────────────────────────────────────────────────
//
// The recognizer reads a two-column sheet across: a row holds a left word and a right word, and its numerals
// are often lost or misread ('1.' dropped, '8.' read '3.'), so a row is told by its words, not by its numbers.

/** A list number with its separator, as read: '7.', '10)', '(3)', 'Il.' (11), 'lO.' (10), '|.' (1). */
const SEPARATED_NUMERAL = /^[([]?[0-9lIO|]{1,3}[.):\]]$/;
const BARE_NUMERAL = /^\d{1,3}$/;
const HEADING_KEYWORD = /^(unit|week|lesson|chapter|set|term|day|list|test)$/i;
/** Contractions whose apostrophe the reader dropped, and that are no other word without it. */
const CONTRACTIONS = new Map(
  ["i've", "you've", "we've", "they've", "couldn't", "wouldn't", "shouldn't", "didn't", "doesn't", "isn't", "aren't", "wasn't",
    "weren't", "hasn't", "haven't", "hadn't", "don't", "can't"].map((word) => [word.replace("'", ''), word] as const),
);

/** I've with its 'I' and apostrophe read as one letter: 'Tve', 'lve' (no English word is spelled so). */
const MISREAD_IVE = new Set(['tve', 'lve', "t've", "l've"]);

/** A token of a photographed sheet as the list would store it: lowercase, apostrophe kept or repaired, I've read back. */
export function asListWord(token: string): string {
  const word = normalizeToken(token);
  return MISREAD_IVE.has(word) ? "i've" : CONTRACTIONS.get(word) ?? word;
}

function numeralValue(token: string): number | null {
  const digits = token.replace(/[^0-9lIO|]/g, '').replace(/[lI|]/g, '1').replace(/O/g, '0');
  return digits === '' ? null : Number(digits);
}

interface SheetRow {
  /** The words of the row, in reading order, each with where it stood among the line's tokens. */
  words: { entry: string; at: number }[];
  /** Where the line's numerals stood among its tokens. */
  numerals: number[];
  /** The first numeral's value, as far as it can be read. */
  number: number | null;
}

/** The row a line makes: its numerals, and its words (every other token that looks like one). */
function rowOf(line: string, afterFirstNumbered: boolean): SheetRow {
  const tokens = line.split(/\s+/);
  const row: SheetRow = { words: [], numerals: [], number: null };
  tokens.forEach((token, at) => {
    const keyword = at > 0 && HEADING_KEYWORD.test(tokens[at - 1]);
    const numeral = !keyword && (SEPARATED_NUMERAL.test(token) || (afterFirstNumbered && BARE_NUMERAL.test(token)) || (at === 0 && token === '|' && tokens.length > 1));
    if (numeral) {
      row.numerals.push(at);
      if (row.number === null) row.number = numeralValue(token);
      return;
    }
    for (const entry of entriesOf(token, true)) row.words.push({ entry, at });
  });
  return row;
}

/** The side of a two-column sheet a row's words stand on: [left, right]. */
function columnsOf(row: SheetRow): [string[], string[]] {
  const entries = row.words.map((word) => word.entry);
  if (entries.length === 2) return [[entries[0]], [entries[1]]];
  if (row.numerals.length >= 2) {
    const split = row.numerals[1];
    return [row.words.filter((word) => word.at < split).map((word) => word.entry), row.words.filter((word) => word.at > split).map((word) => word.entry)];
  }
  // One numeral and one word: a numeral that opens the row belongs to its word (left); a word before the numeral is the left one.
  if (row.numerals.length === 1 && entries.length === 1 && row.numerals[0] !== 0 && row.words[0].at > row.numerals[0]) return [[], entries];
  return [entries, []];
}

/**
 * The words of a photographed sheet that has list numbers: those of its numbered rows (and, between two of them,
 * the row whose numeral was lost), in the order the sheet numbers them. null when fewer than two lines carry a
 * separated numeral: the sheet is then read as before.
 */
function numberedSheet(lines: string[]): { headings: string[]; entries: string[] } | null {
  const marked = (line: string): boolean => line.split(/\s+/).some((token, at, tokens) => (SEPARATED_NUMERAL.test(token) && !(at > 0 && HEADING_KEYWORD.test(tokens[at - 1]))) || (at === 0 && token === '|' && tokens.length > 1));
  const first = lines.findIndex(marked);
  if (first < 0 || lines.filter(marked).length < 2) return null;
  const last = lines.length - 1 - [...lines].reverse().findIndex(marked);

  const rows = lines.map((line, index) => (index < first ? null : rowOf(line, true)));
  const isMarked = (index: number): boolean => marked(lines[index]) || (index > first && /^\d{1,3}\s+\S/.test(lines[index]));
  const twoColumns = rows.filter((row, index) => row !== null && isMarked(index) && row.numerals.length >= 2).length >= 2;

  const left: string[] = [];
  const right: string[] = [];
  let previous: SheetRow | null = null;
  for (let index = first; index <= last; index++) {
    const row = rows[index] as SheetRow;
    if (isMarked(index)) {
      if (twoColumns) {
        const [a, b] = columnsOf(row);
        left.push(...a);
        right.push(...b);
      } else {
        left.push(...row.words.map((word) => word.entry));
      }
      previous = row;
      continue;
    }
    // A line with no numeral between two numbered ones: the row whose numeral was lost, when the numbers around it leave room for it.
    if (twoColumns && row.words.length === 2) {
      left.push(row.words[0].entry);
      right.push(row.words[1].entry);
    } else if (!twoColumns && row.words.length === 1 && previous?.number != null) {
      let next = index + 1;
      while (next <= last && !isMarked(next)) next++;
      const following = next <= last ? (rows[next] as SheetRow).number : null;
      if (following !== null && following - previous.number === 2) left.push(row.words[0].entry);
    }
  }
  return { headings: lines.slice(0, first), entries: [...left, ...right] };
}

function entriesOf(text: string, ocr: boolean): string[] {
  if (!ocr) return typedEntries(text);
  return text
    .split(/\s+/)
    .map(normalizeToken)
    .filter((token) => token !== '' && isPlausibleWord(token) && !(NUMERAL_ONLY.test(token) || ALWAYS_STRUCTURE.has(token)))
    .map(asListWord);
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

  // A photographed sheet with list numbers is read row by row (two columns, lost numerals); else as below.
  const sheet = ocr ? numberedSheet(lines) : null;
  const listed = lines.map(listedText);
  const numbered = listed.filter((text) => text !== null).length >= 2;

  let headings: string[];
  let bodies: string[];
  if (sheet) {
    headings = sheet.headings;
    bodies = sheet.entries;
  } else if (numbered) {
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
