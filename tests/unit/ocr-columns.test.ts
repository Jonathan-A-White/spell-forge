// A sheet in columns, laid out from the recognizer's word boxes (mw-1ycslbv). His phone read his Unit 2 Week 5 sheet
// in the browser, where tesseract.js grouped the tilted two-column sheet into lines that cross rows; the order and a
// stray 'i' came from those lines. These tests hold the layout on the browser's own boxes for that photo
// (tests/fixtures/ocr/unit-2-week-5-browser-blocks.ts) and on small sheets made here.
import { describe, expect, it } from 'vitest';
import { cleanImportedList } from '../../src/ocr/import-clean.ts';
import { filterLowConfidenceWords, layoutColumns } from '../../src/ocr/preprocess.ts';
import type { OcrBlockInfo, OcrWordInfo } from '../../src/ocr/preprocess.ts';
import { BROWSER_MAIN_BLOCKS, BROWSER_SHADOW_BLOCKS } from '../fixtures/ocr/unit-2-week-5-browser-blocks.ts';
import { DEVICE_READ_WORDS } from '../fixtures/ocr/unit-2-week-5-device-read.ts';

/** The text of a read, its lines as the recognizer grouped them. */
const textOf = (blocks: OcrBlockInfo[]): string =>
  blocks.flatMap((b) => b.paragraphs.flatMap((p) => p.lines.map((l) => l.words.map((w) => w.text).join(' ')))).join('\n');

/** A word at (x, y), 40 px tall, 20 px a letter. */
const at = (text: string, x: number, y: number, confidence = 90): OcrWordInfo => ({
  text,
  confidence,
  bbox: { x0: x, y0: y, x1: x + 20 * text.length, y1: y + 40 },
});

/** One block, one line per row given. */
const sheet = (rows: OcrWordInfo[][]): OcrBlockInfo[] => [
  {
    paragraphs: [
      {
        lines: rows.map((words) => ({
          words,
          bbox: {
            x0: Math.min(...words.map((w) => w.bbox!.x0)),
            y0: Math.min(...words.map((w) => w.bbox!.y0)),
            x1: Math.max(...words.map((w) => w.bbox!.x1)),
            y1: Math.max(...words.map((w) => w.bbox!.y1)),
          },
        })),
      },
    ],
  },
];

describe("his Unit 2 Week 5 sheet as the browser reads it (mw-1ycslbv)", () => {
  it("the recognizer's lines give his phone's list: a stray 'i' and the words out of order", () => {
    const words = cleanImportedList(filterLowConfidenceWords(textOf(BROWSER_MAIN_BLOCKS), BROWSER_MAIN_BLOCKS), { ocr: true }).words;
    expect(words).toContain('i');
    expect(words).not.toEqual(DEVICE_READ_WORDS);
  });

  it('laid out from the boxes, it gives the twelve words in the order the sheet numbers them', () => {
    const text = layoutColumns(BROWSER_MAIN_BLOCKS);
    expect(text, 'the sheet is two columns').not.toBeNull();
    expect(cleanImportedList(text as string, { ocr: true }).words).toEqual(DEVICE_READ_WORDS);
  });

  it('with the shadow read mending in place, it still gives the twelve words and nothing else', () => {
    const text = layoutColumns(BROWSER_MAIN_BLOCKS, BROWSER_SHADOW_BLOCKS) as string;
    expect(cleanImportedList(text, { ocr: true }).words).toEqual(DEVICE_READ_WORDS);
  });

  it("keeps the heading lines above the list for the name, and drops the 'i' read at confidence 13", () => {
    const lines = (layoutColumns(BROWSER_MAIN_BLOCKS) as string).split('\n');
    const firstItem = lines.findIndex((line) => line.startsWith('• '));
    expect(lines.slice(0, firstItem).join(' ')).toContain('UNIT');
    expect(lines.slice(firstItem).every((line) => line.startsWith('• '))).toBe(true);
    expect(lines).not.toContain('• i');
  });
});

describe('layoutColumns on small sheets (mw-1ycslbv)', () => {
  const left = ['badge', 'fudge', 'ledge'];
  const right = ['night', 'light', 'might'];
  const twoColumns = (rightWords = right, extra: OcrWordInfo[][] = []): OcrBlockInfo[] =>
    sheet([
      [at('Spelling', 100, 0), at('Words', 300, 0)],
      ...left.map((word, i) => [at(`${i + 1}.`, 60, 100 + i * 80), at(word, 100, 100 + i * 80), at(`${i + 4}.`, 560, 90 + i * 80), at(rightWords[i], 600, 90 + i * 80)]),
      ...extra,
    ]);

  it('reads the left column down, then the right, and drops the list numbers', () => {
    expect(layoutColumns(twoColumns())).toBe(['Spelling Words', ...[...left, ...right].map((word) => `• ${word}`)].join('\n'));
  });

  it('leaves a one-column list to its lines', () => {
    const oneColumn = sheet([...left, ...right].map((word, i) => [at(`${i + 1}.`, 60, i * 80), at(word, 100, i * 80)]));
    expect(layoutColumns(oneColumn)).toBeNull();
  });

  it('leaves a read with no boxes to its lines', () => {
    expect(layoutColumns([{ paragraphs: [{ lines: [{ words: [{ text: 'badge', confidence: 90 }] }] }] }])).toBeNull();
    expect(layoutColumns(null)).toBeNull();
  });

  it('takes a word the second read made out where the first read none, and nothing else of it', () => {
    const first = twoColumns(['night', 'ff', 'might']);
    const second = sheet([[at('light', 600, 170)], [at('zzqx', 600, 400)], [at('a', 900, 100)]]);
    expect(layoutColumns(first, second)).toBe(['Spelling Words', ...[...left, ...right].map((word) => `• ${word}`)].join('\n'));
  });

  it('never lets the second read replace a word the first read made out', () => {
    const second = sheet([[at('lighter', 600, 170)]]);
    expect(layoutColumns(twoColumns(), second)).toContain('• light\n');
  });

  it('drops a lone mark away from where the words start, and keeps a one-letter word that stands there', () => {
    const extra = [[at('I', 100, 340)], [at('I', 900, 260)]];
    const lines = (layoutColumns(twoColumns(right, extra)) as string).split('\n');
    expect(lines.filter((line) => line === '• I')).toHaveLength(1);
    expect(lines.indexOf('• I')).toBe(lines.indexOf('• ledge') + 1);
  });
});
