import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanWords, normalizeWhitespace, filterImportWords } from '../../src/ocr/utils.ts';
import { cleanImportedList } from '../../src/ocr/import-clean.ts';
import { DEVICE_READ_TEXT, DEVICE_READ_WORDS } from '../fixtures/ocr/unit-2-week-5-device-read';
import { SHEET_NAME, SHEET_TEXT, SHEET_WORDS } from '../fixtures/ocr/unit-2-week-5-sheet';
import { correctOcrWords } from '../../src/ocr/spell-check.ts';
import { LocalOcrProvider } from '../../src/ocr/local.ts';
import { RemoteOcrProvider } from '../../src/ocr/remote.ts';
import { OcrManagerImpl } from '../../src/ocr/manager.ts';
import { createTesseractRecognizer, OcrEngineLoadError } from '../../src/ocr/tesseract-recognizer.ts';
import { binarizeWithBackground, blockMaxBackground, canvasImageOps, filterLowConfidenceWords, flattenWithBackground, isLikelyGarbage, mergeShadowPassText, recognizeWithOrientationDetection, scoreRecognizedText } from '../../src/ocr/preprocess.ts';
import type { ImageOps, OcrBlockInfo, OcrWorker } from '../../src/ocr/preprocess.ts';
import type { RecognizerFn } from '../../src/ocr/local.ts';

// ─── Word Cleaning ───────────────────────────────────────────

describe('cleanWords', () => {
  it('splits on whitespace and newlines', () => {
    expect(cleanWords('cat  dog\nfish\t\tbird')).toEqual(['cat', 'dog', 'fish', 'bird']);
  });

  it('lowercases all words', () => {
    expect(cleanWords('Apple BANANA Cherry')).toEqual(['apple', 'banana', 'cherry']);
  });

  it('removes non-alphabetic characters', () => {
    expect(cleanWords('hello! world? 123test foo#bar')).toEqual(['hello', 'world', 'test', 'foobar']);
  });

  it('filters short tokens after stripping non-alpha chars', () => {
    // "b!!" → "b" (too short), "x9" → "x" (too short)
    expect(cleanWords('apple b!! x9 nice')).toEqual(['apple', 'nice']);
  });

  it('preserves internal hyphens and strips leading/trailing ones', () => {
    expect(cleanWords('well-known -hello- -world ice-cream')).toEqual([
      'well-known',
      'hello',
      'world',
      'ice-cream',
    ]);
  });

  it('removes duplicates', () => {
    expect(cleanWords('cat dog cat DOG fish')).toEqual(['cat', 'dog', 'fish']);
  });

  it('filters short tokens except allowed words like "a" and "i"', () => {
    expect(cleanWords('a I b c the x go by')).toEqual(['a', 'i', 'the']);
  });

  it('handles empty / whitespace-only input', () => {
    expect(cleanWords('')).toEqual([]);
    expect(cleanWords('   \n\t  ')).toEqual([]);
  });

  it('handles messy OCR output and filters noise', () => {
    const messy = '  The  qu1ck  brown  f0x!!  jumps\n\nover the... LAZY d0g. the ';
    const result = cleanWords(messy);
    // "fx" → too short (2 chars), "dg" → too short and no vowel
    // "quck" has vowel "u" so it passes
    expect(result).toEqual(['the', 'quck', 'brown', 'jumps', 'over', 'lazy']);
  });

  it('filters consonant-only noise tokens', () => {
    expect(cleanWords('str nrl srnr badge')).toEqual(['badge']);
  });

  it('filters repeated-character tokens', () => {
    expect(cleanWords('aaa eee rrr hello')).toEqual(['hello']);
  });

  it('filters tokens with excessive consonant clusters', () => {
    // "strengths" has "ngths" (5 consonants in a row) → filtered
    // "srnrle" has "srnrl" (5 consonants) → filtered
    expect(cleanWords('strengths srnrle apple price')).toEqual(['apple', 'price']);
  });

  it('keeps hyphenated words that are plausible', () => {
    expect(cleanWords('well-known ice-cream')).toEqual(['well-known', 'ice-cream']);
  });

  it('handles typical OCR garbage from word list photos', () => {
    const garbage = 'func tt ci lr te mens sal beta bi bn rt thad rs sa pha om';
    const result = cleanWords(garbage);
    // Most short/vowel-less fragments should be filtered
    expect(result).toEqual(['func', 'mens', 'sal', 'beta', 'thad', 'pha']);
  });
});

describe('normalizeWhitespace', () => {
  it('collapses runs of whitespace', () => {
    expect(normalizeWhitespace('  hello   world  ')).toBe('hello world');
  });

  it('normalizes newlines and tabs', () => {
    expect(normalizeWhitespace('a\n\nb\t\tc')).toBe('a b c');
  });
});

// ─── filterImportWords ──────────────────────────────────────

describe('filterImportWords', () => {
  it('returns all words when filter list is empty', () => {
    expect(filterImportWords(['badge', 'edge', 'judge'], [])).toEqual(['badge', 'edge', 'judge']);
  });

  it('filters individual words from a phrase', () => {
    const words = ['unit', 'badge', 'edge', 'challenge', 'words', 'celebrate'];
    const filters = ['Challenge Words'];
    expect(filterImportWords(words, filters)).toEqual(['unit', 'badge', 'edge', 'celebrate']);
  });

  it('filters words from multiple phrases', () => {
    const words = ['unit', 'badge', 'challenge', 'words', 'high', 'frequency', 'celebrate', 'group'];
    const filters = ['Challenge Words', 'High Frequency Words'];
    // "words" appears in both phrases but the result is the same
    expect(filterImportWords(words, filters)).toEqual(['unit', 'badge', 'celebrate', 'group']);
  });

  it('is case-insensitive', () => {
    const words = ['unit', 'badge', 'challenge'];
    const filters = ['CHALLENGE'];
    expect(filterImportWords(words, filters)).toEqual(['unit', 'badge']);
  });

  it('strips non-alpha chars from filter phrases', () => {
    const words = ['unit', 'badge'];
    const filters = ['Unit 3, WK 6'];
    // "3" and "6" stripped, "unit" matches, "wk" not in words list
    expect(filterImportWords(words, filters)).toEqual(['badge']);
  });

  it('handles empty words list', () => {
    expect(filterImportWords([], ['Challenge Words'])).toEqual([]);
  });

  it('handles whitespace-only filter phrases gracefully', () => {
    const words = ['badge', 'edge'];
    expect(filterImportWords(words, ['  ', ''])).toEqual(['badge', 'edge']);
  });

  it('filters single-character OCR artifacts', () => {
    const words = ['badge', 'a', 'edge', 'i', 'judge'];
    const filters = ['Challenge Words'];
    expect(filterImportWords(words, filters)).toEqual(['badge', 'edge', 'judge']);
  });

  it('filters realistic OCR output from a spelling list photo', () => {
    // Simulates OCR output from the photo in the issue — includes "a" artifact
    // from OCR fragmenting the "Challenge Words" heading
    const ocrWords = [
      'unit', 'badge', 'edge', 'judge', 'pace', 'mice', 'peace', 'huge',
      'giraffe', 'gems', 'price', 'a', 'challenge', 'words', 'celebrate',
      'emergency', 'message', 'high', 'frequency', 'group', 'almost',
    ];
    const filters = ['Unit', 'Challenge Words', 'High Frequency Words'];
    const result = filterImportWords(ocrWords, filters);
    expect(result).toEqual([
      'badge', 'edge', 'judge', 'pace', 'mice', 'peace', 'huge',
      'giraffe', 'gems', 'price', 'celebrate',
      'emergency', 'message', 'group', 'almost',
    ]);
  });
});

// ─── correctOcrWords (spell-check post-processing) ──────────

describe('correctOcrWords', () => {
  it('leaves correctly spelled words unchanged', () => {
    expect(correctOcrWords(['badge', 'edge', 'judge'])).toEqual(['badge', 'edge', 'judge']);
  });

  it('corrects d→a substitution (dlmost → almost)', () => {
    expect(correctOcrWords(['dlmost'])).toEqual(['almost']);
  });

  it('corrects d→a substitution (pedce → peace)', () => {
    expect(correctOcrWords(['pedce'])).toEqual(['peace']);
  });

  it('corrects rn→m substitution (cornputer → computer)', () => {
    expect(correctOcrWords(['cornputer'])).toEqual(['computer']);
  });

  it('corrects l→i substitution (prlce → price)', () => {
    expect(correctOcrWords(['prlce'])).toEqual(['price']);
  });

  it('corrects a→e substitution (ractangle → rectangle)', () => {
    expect(correctOcrWords(['ractangle'])).toEqual(['rectangle']);
  });

  it('corrects o→c substitution (frequenoy → frequency)', () => {
    expect(correctOcrWords(['frequenoy'])).toEqual(['frequency']);
  });

  it('corrects g→a plus a→e double misread (gngla → angle)', () => {
    // Rounded print fonts on worksheets: 'a' misread as 'g', 'e' as 'a'
    expect(correctOcrWords(['gngla'])).toEqual(['angle']);
  });

  it('leaves unknown words unchanged when no correction found', () => {
    expect(correctOcrWords(['xyzqwk'])).toEqual(['xyzqwk']);
  });

  it('handles mixed correct and incorrect words', () => {
    const input = ['badge', 'dlmost', 'edge', 'pedce', 'huge'];
    const result = correctOcrWords(input);
    expect(result).toEqual(['badge', 'almost', 'edge', 'peace', 'huge']);
  });

  it('handles empty input', () => {
    expect(correctOcrWords([])).toEqual([]);
  });
});

// ─── recognizeWithOrientationDetection ──────────────────────

describe('recognizeWithOrientationDetection', () => {
  it('picks the rotation that produces the most plausible words', async () => {
    // Simulate: 0° returns garbage, 180° returns real words
    const calls: number[] = [];
    const fakeWorker: OcrWorker = {
      recognize: async (_image, opts) => {
        const angle = (opts?.rotateRadians as number) ?? 0;
        calls.push(angle);
        if (Math.abs(angle - Math.PI) < 0.01) {
          // 180° — correct orientation
          return { data: { text: 'badge edge judge pace mice', confidence: 85 } };
        }
        // All other orientations — garbage
        return { data: { text: 'xqz rrr ttt bbb nnn', confidence: 70 } };
      },
    };

    const result = await recognizeWithOrientationDetection(fakeWorker, 'fake-image');

    expect(result.text).toBe('badge edge judge pace mice');
    expect(result.confidence).toBeCloseTo(0.85);
  });

  it('short-circuits when enough words with high confidence are found', async () => {
    const calls: number[] = [];
    const fakeWorker: OcrWorker = {
      recognize: async (_image, opts) => {
        const angle = (opts?.rotateRadians as number) ?? 0;
        calls.push(angle);
        if (angle === 0) {
          // Upright — lots of real words with high confidence
          return {
            data: {
              text: 'badge edge judge pace mice peace huge giraffe gems price',
              confidence: 90,
            },
          };
        }
        return { data: { text: 'garbage noise', confidence: 50 } };
      },
    };

    const result = await recognizeWithOrientationDetection(fakeWorker, 'fake-image');

    // Should short-circuit after 0° (≥5 words and ≥80 confidence)
    expect(calls).toHaveLength(1);
    expect(result.text).toContain('badge');
    expect(result.confidence).toBeCloseTo(0.90);
  });

  it('does not pass rotateRadians for 0° angle', async () => {
    const receivedOpts: Array<Record<string, unknown> | undefined> = [];
    const fakeWorker: OcrWorker = {
      recognize: async (_image, opts) => {
        receivedOpts.push(opts as Record<string, unknown> | undefined);
        // Return high-quality result for all rotations to prevent short-circuit issues
        return { data: { text: 'badge edge judge pace mice peace huge', confidence: 90 } };
      },
    };

    await recognizeWithOrientationDetection(fakeWorker, 'fake-image');

    // First call (0°) should have no rotateRadians
    expect(receivedOpts[0]).toEqual({});
  });

  it('uses confidence as tiebreaker when word counts are equal', async () => {
    const fakeWorker: OcrWorker = {
      recognize: async (_image, opts) => {
        const angle = (opts?.rotateRadians as number) ?? 0;
        if (angle === 0) {
          return { data: { text: 'apple banana cherry', confidence: 60 } };
        }
        if (Math.abs(angle - Math.PI) < 0.01) {
          // Same word count but higher confidence
          return { data: { text: 'edge badge judge', confidence: 80 } };
        }
        return { data: { text: 'xxx yyy zzz', confidence: 40 } };
      },
    };

    const result = await recognizeWithOrientationDetection(fakeWorker, 'fake-image');

    // Both 0° and 180° produce 3 words, but 180° has higher confidence
    expect(result.text).toBe('edge badge judge');
    expect(result.confidence).toBeCloseTo(0.80);
  });

  it('prefers real dictionary words over plausible-looking garbage', async () => {
    const fakeWorker: OcrWorker = {
      recognize: async (_image, opts) => {
        const angle = (opts?.rotateRadians as number) ?? 0;
        if (Math.abs(angle - Math.PI) < 0.01) {
          // Correct orientation: fewer tokens, but all real words
          return { data: { text: 'badge edge judge', confidence: 60 } };
        }
        // Wrong orientation: more tokens that pass plausibility heuristics
        // but are not English words (typical sideways-text OCR output)
        return { data: { text: 'oqe nire bame welo veno', confidence: 75 } };
      },
    };

    const result = await recognizeWithOrientationDetection(fakeWorker, 'fake-image');

    expect(result.text).toBe('badge edge judge');
  });

  it('rotates via ImageOps when available instead of rotateRadians', async () => {
    const rotateCalls: number[] = [];
    const fakeOps: ImageOps = {
      normalize: async () => new Blob(['normalized'], { type: 'image/jpeg' }),
      rotate: async (_image, quarterTurns) => {
        rotateCalls.push(quarterTurns);
        return new Blob([`rotated-${quarterTurns}`], { type: 'image/jpeg' });
      },
      rotateSmall: async () => null,
    };
    const receivedOpts: Array<Record<string, unknown> | undefined> = [];
    const fakeWorker: OcrWorker = {
      recognize: async (_image, opts) => {
        receivedOpts.push(opts as Record<string, unknown>);
        if (receivedOpts.length === 3) {
          // third attempt (180°) is the correct orientation
          return { data: { text: 'badge edge judge pace mice peace', confidence: 80 } };
        }
        return { data: { text: '', confidence: 10 } };
      },
    };

    const input = new Blob(['photo'], { type: 'image/jpeg' });
    const result = await recognizeWithOrientationDetection(fakeWorker, input, fakeOps);

    expect(result.text).toBe('badge edge judge pace mice peace');
    // Rotations were performed by ImageOps (90°, 180°), and early exit
    // stopped before 270°
    expect(rotateCalls).toEqual([1, 2]);
    // rotateRadians must never be passed when ImageOps rotation succeeds
    for (const opts of receivedOpts) {
      expect(opts).toEqual({});
    }
  });

  it('retries the raw image when the normalized image yields nothing', async () => {
    const normalized = new Blob(['blank-normalized'], { type: 'image/jpeg' });
    const fakeOps: ImageOps = {
      normalize: async () => normalized,
      rotate: async () => new Blob(['blank-rotated'], { type: 'image/jpeg' }),
      rotateSmall: async () => null,
    };
    const original = new Blob(['original-photo'], { type: 'image/jpeg' });
    const originalBytes = new Uint8Array(await original.arrayBuffer());

    const fakeWorker: OcrWorker = {
      recognize: async (image) => {
        // Simulate a device where canvas re-encoding produces blank images:
        // only the untouched original yields text
        const bytes = image as Uint8Array;
        const isOriginal =
          bytes.length === originalBytes.length &&
          bytes.every((b, i) => b === originalBytes[i]);
        if (isOriginal) {
          return { data: { text: 'badge edge judge pace mice', confidence: 70 } };
        }
        return { data: { text: '', confidence: 0 } };
      },
    };

    const result = await recognizeWithOrientationDetection(fakeWorker, original, fakeOps);

    expect(result.text).toBe('badge edge judge pace mice');
    expect(result.confidence).toBeCloseTo(0.70);
  });
});

// ─── the heading re-read (mw-coowtsp) ───────────────────────

describe('recognizeWithOrientationDetection: the heading read again', () => {
  const box = (x0: number, y0: number, x1: number, y1: number) => ({ x0, y0, x1, y1 });
  const symbol = (text: string, x0: number, y0: number, x1: number, y1: number, confidence = 95) => ({
    text, confidence, bbox: box(x0, y0, x1, y1),
  });
  // His page as the whole-page read gave it: 'UNIT' sure, then '2witcs' at confidence 0 (a heavy '2' joined to a thin
  // 'WEEK 5' the recognizer read as letters), then a stray '|'; and a list below.
  const pageBlocks = (): OcrBlockInfo[] => {
    const heading = {
      bbox: box(241, 273, 1118, 411),
      words: [
        { text: 'UNIT', confidence: 93, bbox: box(241, 273, 590, 406) },
        {
          text: '2witcs', confidence: 0, bbox: box(638, 278, 988, 411),
          symbols: [
            symbol('2', 638, 278, 721, 411, 98), symbol('w', 742, 298, 789, 396, 90), symbol('i', 797, 301, 826, 398),
            symbol('t', 836, 302, 865, 399), symbol('c', 872, 302, 908, 400), symbol('s', 951, 302, 988, 400),
          ],
        },
        { text: '|', confidence: 21, bbox: box(1049, 313, 1118, 387) },
      ],
    };
    const list = {
      bbox: box(300, 700, 1000, 760),
      words: ['badge', 'edge', 'judge', 'pace', 'mice'].map((text, n) => ({
        text, confidence: 90, bbox: box(300 + n * 120, 700, 400 + n * 120, 760),
      })),
    };
    return [{ paragraphs: [{ lines: [heading, list] }] }];
  };
  const PAGE_TEXT = 'UNIT 2witcs |\nbadge edge judge pace mice\n';

  /** A recognizer that gives the page, then reads each cut as `reads[n]` (the cut is its box as JSON). */
  function setup(cutRead: (cut: { x0: number; x1: number; scale: number }) => string | null) {
    const modes: string[] = [];
    const cuts: Array<{ x0: number; x1: number; scale: number }> = [];
    const ops: ImageOps = {
      normalize: async () => new Blob(['page'], { type: 'image/jpeg' }),
      rotate: async () => null,
      rotateSmall: async () => null,
      crop: async (_image, b, scale = 1) => {
        const cut = { x0: b.x0, x1: b.x1, scale };
        cuts.push(cut);
        return new Blob([JSON.stringify(cut)], { type: 'image/jpeg' });
      },
    };
    const worker: OcrWorker = {
      setParameters: async (params) => {
        modes.push(params.tessedit_pageseg_mode);
      },
      recognize: async (image) => {
        const body = new TextDecoder().decode(image as Uint8Array);
        if (!body.startsWith('{')) return { data: { text: PAGE_TEXT, confidence: 85, blocks: pageBlocks() } };
        const read = cutRead(JSON.parse(body));
        if (read === null) return { data: { text: '', confidence: 0, blocks: [] } };
        const words = read.split(' ').map((text) => ({ text, confidence: 45 }));
        return { data: { text: read, confidence: 45, blocks: [{ paragraphs: [{ lines: [{ words }] }] }] } };
      },
    };
    return { ops, worker, modes, cuts };
  }
  const photo = () => new Blob(['photo'], { type: 'image/jpeg' });

  it('reads the unsure part of the heading on its own and names the list from it', async () => {
    const { ops, worker, modes, cuts } = setup(() => 'WEEK 5');
    const result = await recognizeWithOrientationDetection(worker, photo(), ops);

    expect(result.text).toBe('UNIT 2 WEEK 5\nbadge edge judge pace mice');
    expect(cleanImportedList(result.text, { ocr: true }).name).toBe('Unit 2 Week 5');
    // The cut is the thin 'WEEK 5' (from x 742), not the whole word from the heavy '2' (x 638): only a margin of
    // paper reaches back toward it.
    expect(cuts.length).toBeGreaterThan(0);
    for (const cut of cuts) expect(cut.x0).toBeGreaterThan(690);
    // Read as one line, then the worker goes back to the page mode it starts with.
    expect(modes).toEqual(['7', '6']);
  });

  it('keeps the read with the most heading words and numerals of the ways it tries', async () => {
    const { ops, worker } = setup((cut) => (cut.scale === 2 ? 'WEEK 5' : cut.scale === 1 ? 'WEEK §' : 'EEL ©'));
    const result = await recognizeWithOrientationDetection(worker, photo(), ops);
    expect(result.text.split('\n')[0]).toBe('UNIT 2 WEEK 5');
  });

  it('leaves the read as it was when the second read holds no heading word', async () => {
    const { ops, worker } = setup(() => 'EEL ©');
    const result = await recognizeWithOrientationDetection(worker, photo(), ops);
    expect(result.text).toBe('UNIT\nbadge edge judge pace mice');
  });

  it('leaves the read as it was when the cut gives nothing or ImageOps cannot cut', async () => {
    const silent = setup(() => null);
    expect((await recognizeWithOrientationDetection(silent.worker, photo(), silent.ops)).text).toBe('UNIT\nbadge edge judge pace mice');

    const noCrop = setup(() => 'WEEK 5');
    delete noCrop.ops.crop;
    expect((await recognizeWithOrientationDetection(noCrop.worker, photo(), noCrop.ops)).text).toBe('UNIT\nbadge edge judge pace mice');
    expect(noCrop.modes).toEqual([]);
  });

  it('does not read again a page whose boxes are not given', async () => {
    const { ops, worker, cuts } = setup(() => 'WEEK 5');
    const plain: OcrWorker = {
      ...worker,
      recognize: async (image) => {
        const result = await worker.recognize(image);
        return { data: { ...result.data, blocks: result.data.blocks?.map((b) => ({ paragraphs: b.paragraphs.map((p) => ({ lines: p.lines.map((l) => ({ words: l.words.map(({ text, confidence }) => ({ text, confidence })) })) })) })) } };
      },
    };
    const result = await recognizeWithOrientationDetection(plain, photo(), ops);
    expect(cuts).toEqual([]);
    expect(result.text).toBe('UNIT\nbadge edge judge pace mice');
  });
});

// ─── scoreRecognizedText ────────────────────────────────────

describe('scoreRecognizedText', () => {
  it('weights dictionary words above merely plausible tokens', () => {
    const dict = scoreRecognizedText('badge edge judge');
    const garbage = scoreRecognizedText('oqe nire bame welo veno');
    expect(dict.dictWords).toBe(3);
    expect(garbage.dictWords).toBe(0);
    expect(dict.score).toBeGreaterThan(garbage.score);
  });

  it('returns zero score for empty or noise-only text', () => {
    expect(scoreRecognizedText('').score).toBe(0);
    expect(scoreRecognizedText('xq zz !!').score).toBe(0);
  });

  it('counts plausible non-dictionary words with low weight', () => {
    const s = scoreRecognizedText('badge wuggle');
    expect(s.dictWords).toBe(1);
    expect(s.plausibleWords).toBe(2);
    expect(s.score).toBe(7); // 6 × 1 long dictionary + 1 capped non-dict
  });

  it('never lets a wall of short hallucinated words outvote a clean list', () => {
    // Texture noise from wood grain / graph paper: many short real words
    const noise = scoreRecognizedText(
      'eat eye her one pan his all fat lot and red out end ill did etc ' +
      'tin oho gang corn need leaf here bull earn seta atr exd inra rit ' +
      'die hil hel eit enr fii fil ete rey ree esd tai bal lit dort cata',
    );
    // A clean read of an actual spelling list
    const clean = scoreRecognizedText(
      'action fraction motion addition vision tension turtle angle purple ' +
      'sparkle challenge words rectangle triangle condition high frequency',
    );
    expect(clean.score).toBeGreaterThan(noise.score);
  });
});

// ─── filterLowConfidenceWords ───────────────────────────────

describe('filterLowConfidenceWords', () => {
  const blocksFor = (words: Array<[string, number]>): OcrBlockInfo[] => [
    {
      paragraphs: [
        { lines: [{ words: words.map(([text, confidence]) => ({ text, confidence })) }] },
      ],
    },
  ];

  it('drops low-confidence stray tokens', () => {
    const blocks = blocksFor([['turtle', 91], ['faia', 12], ['erna', 8]]);
    expect(filterLowConfidenceWords('turtle faia erna', blocks)).toBe('turtle');
  });

  it('keeps long dictionary words regardless of confidence', () => {
    // Real list words on hard photos can come back very low ("purple" at 18)
    const blocks = blocksFor([['purple', 18], ['tension', 57]]);
    expect(filterLowConfidenceWords('purple tension', blocks)).toBe('purple tension');
  });

  it('keeps confident non-dictionary words (pseudoword lists)', () => {
    const blocks = blocksFor([['wuggle', 85], ['blarn', 78]]);
    expect(filterLowConfidenceWords('wuggle blarn', blocks)).toBe('wuggle blarn');
  });

  it('fails open when a token cannot be matched to a block word', () => {
    // Tokenization differences: blocks may join what text splits
    const blocks = blocksFor([['challengewords', 86]]);
    expect(filterLowConfidenceWords('challenge words', blocks)).toBe('challenge words');
  });

  it('fails open without blocks output', () => {
    expect(filterLowConfidenceWords('turtle faia', null)).toBe('turtle faia');
    expect(filterLowConfidenceWords('turtle faia', [])).toBe('turtle faia');
  });

  it('drops short low-confidence dictionary words from texture noise', () => {
    const blocks = blocksFor([['i', 27], ['his', 31], ['action', 95]]);
    expect(filterLowConfidenceWords('i his action', blocks)).toBe('action');
  });

  it('matches tokens case- and punctuation-insensitively', () => {
    const blocks = blocksFor([['Turtle,', 91], ['xqzt.', 5]]);
    expect(filterLowConfidenceWords('Turtle, xqzt.', blocks)).toBe('Turtle,');
  });
});

// ─── isLikelyGarbage ────────────────────────────────────────

describe('isLikelyGarbage', () => {
  it('flags empty results', () => {
    expect(isLikelyGarbage(scoreRecognizedText(''))).toBe(true);
  });

  it('flags letter-run fragments from blurry photos', () => {
    // Actual output observed from a dim, blurry word-list photo
    expect(isLikelyGarbage(scoreRecognizedText('a fat fis alia erg wri serge ing'))).toBe(true);
  });

  it('accepts a real word list', () => {
    expect(
      isLikelyGarbage(scoreRecognizedText('action fraction motion addition vision tension')),
    ).toBe(false);
  });

  it('accepts a list with some unusual words as long as most are real', () => {
    expect(
      isLikelyGarbage(scoreRecognizedText('badge edge judge wuggle blagic')),
    ).toBe(false);
  });
});

// ─── flattenWithBackground ──────────────────────────────────

describe('flattenWithBackground', () => {
  function rgba(...pixels: Array<[number, number, number]>): Uint8ClampedArray {
    const out = new Uint8ClampedArray(pixels.length * 4);
    pixels.forEach(([r, g, b], i) => {
      out[i * 4] = r;
      out[i * 4 + 1] = g;
      out[i * 4 + 2] = b;
      out[i * 4 + 3] = 255;
    });
    return out;
  }

  it('lifts dim paper to the target level and keeps text dark', () => {
    // Dim photo: paper at 120, text at 60; background estimate ≈ paper
    const image = rgba([120, 120, 120], [60, 60, 60]);
    const background = rgba([120, 120, 120], [120, 120, 120]);

    flattenWithBackground(image, background);

    expect(image[0]).toBe(230); // paper → target level
    expect(image[4]).toBe(115); // text stays proportionally dark
  });

  it('evens out a brightness gradient across the image', () => {
    // Same paper photographed bright on the left, dim on the right
    const image = rgba([200, 200, 200], [100, 100, 100]);
    const background = rgba([200, 200, 200], [100, 100, 100]);

    flattenWithBackground(image, background);

    expect(image[0]).toBe(230);
    expect(image[4]).toBe(230);
  });

  it('writes grayscale output and preserves alpha', () => {
    const image = rgba([90, 120, 150]);
    const background = rgba([130, 130, 130]);

    flattenWithBackground(image, background);

    expect(image[0]).toBe(image[1]);
    expect(image[1]).toBe(image[2]);
    expect(image[3]).toBe(255);
  });
});

// ─── Shadow binarization helpers ────────────────────────────

describe('blockMaxBackground', () => {
  function grayRow(...values: number[]): Uint8ClampedArray {
    const out = new Uint8ClampedArray(values.length * 4);
    values.forEach((v, i) => {
      out[i * 4] = v;
      out[i * 4 + 1] = v;
      out[i * 4 + 2] = v;
      out[i * 4 + 3] = 255;
    });
    return out;
  }

  it('takes the per-block maximum, ignoring dark text strokes', () => {
    // 8×1 image, block size 4: each block holds paper plus a dark stroke
    const image = grayRow(40, 200, 190, 35, 120, 30, 110, 25);
    const bg = blockMaxBackground(image, 8, 1, 4);

    expect(bg.width).toBe(2);
    expect(bg.height).toBe(1);
    expect(bg.data[0]).toBe(200); // lightest pixel of block 1 (paper)
    expect(bg.data[4]).toBe(120); // lightest pixel of block 2 (shadowed paper)
    expect(bg.data[3]).toBe(255); // opaque alpha
  });
});

describe('binarizeWithBackground', () => {
  function gray(...values: number[]): Uint8ClampedArray {
    const out = new Uint8ClampedArray(values.length * 4);
    values.forEach((v, i) => {
      out[i * 4] = v;
      out[i * 4 + 1] = v;
      out[i * 4 + 2] = v;
      out[i * 4 + 3] = 255;
    });
    return out;
  }

  it('thresholds against the local background, erasing shadow gradients', () => {
    // Bright region: paper 220, ink 80. Shadowed region: paper 120, ink 50.
    const image = gray(220, 80, 120, 50);
    const background = gray(220, 220, 120, 120);

    binarizeWithBackground(image, background);

    expect(image[0]).toBe(255); // bright paper → white
    expect(image[4]).toBe(0); // ink → black
    expect(image[8]).toBe(255); // shadowed paper → white too
    expect(image[12]).toBe(0); // shadowed ink → black
  });
});

describe('mergeShadowPassText', () => {
  it('appends dictionary words the main pass missed', () => {
    expect(mergeShadowPassText('action purple', 'rectangle sparkle')).toBe(
      'action purple rectangle sparkle',
    );
  });

  it('never merges non-dictionary tokens', () => {
    expect(mergeShadowPassText('action', 'nzan rectangle xqzt')).toBe(
      'action rectangle',
    );
  });

  it('skips words the main pass already found, ignoring case and punctuation', () => {
    expect(mergeShadowPassText('Action, purple.', 'action PURPLE rectangle')).toBe(
      'Action, purple. rectangle',
    );
  });

  it('returns the main text untouched when the shadow pass adds nothing', () => {
    expect(mergeShadowPassText('action purple', 'action zzqx')).toBe('action purple');
  });
});

describe('recognizeWithOrientationDetection shadow pass', () => {
  it('merges dictionary words recovered from the binarized image', async () => {
    const mainBlob = new Blob(['MAIN'], { type: 'image/jpeg' });
    const binarizedBlob = new Blob(['BINARIZED'], { type: 'image/jpeg' });
    const fakeOps: ImageOps = {
      normalize: async () => mainBlob,
      rotate: async () => null,
      rotateSmall: async () => null,
      binarizeShadow: async () => binarizedBlob,
    };
    const fakeWorker: OcrWorker = {
      recognize: async (image) => {
        const marker = new TextDecoder().decode(image as Uint8Array);
        if (marker === 'BINARIZED') {
          // Shadow pass: recovers two real words, hallucinates one garbage token
          return { data: { text: 'rectangle nzan sparkle action', confidence: 70 } };
        }
        return {
          data: {
            text: 'action fraction motion addition vision purple',
            confidence: 90,
          },
        };
      },
    };

    const result = await recognizeWithOrientationDetection(
      fakeWorker,
      new Blob(['raw'], { type: 'image/jpeg' }),
      fakeOps,
    );

    expect(result.text).toBe(
      'action fraction motion addition vision purple rectangle sparkle',
    );
  });

  it('keeps the main result when binarization is unavailable', async () => {
    const mainBlob = new Blob(['MAIN'], { type: 'image/jpeg' });
    const fakeOps: ImageOps = {
      normalize: async () => mainBlob,
      rotate: async () => null,
      rotateSmall: async () => null,
      binarizeShadow: async () => null,
    };
    const recognize = vi.fn(async () => ({
      data: { text: 'action fraction motion addition vision purple', confidence: 90 },
    }));
    const fakeWorker: OcrWorker = { recognize };

    const result = await recognizeWithOrientationDetection(
      fakeWorker,
      new Blob(['raw'], { type: 'image/jpeg' }),
      fakeOps,
    );

    expect(result.text).toBe('action fraction motion addition vision purple');
    // Early exit on 0° plus no shadow pass: exactly one recognition
    expect(recognize).toHaveBeenCalledTimes(1);
  });
});

// ─── LocalOcrProvider ────────────────────────────────────────

describe('LocalOcrProvider', () => {
  it('isAvailable() returns false when no recognizer', () => {
    const provider = new LocalOcrProvider();
    expect(provider.isAvailable()).toBe(false);
  });

  it('isAvailable() returns true when recognizer is set', () => {
    const recognizer: RecognizerFn = async () => ({ text: '', confidence: 0 });
    const provider = new LocalOcrProvider(recognizer);
    expect(provider.isAvailable()).toBe(true);
  });

  it('throws when extractWords called without recognizer', async () => {
    const provider = new LocalOcrProvider();
    await expect(provider.extractWords(new Blob())).rejects.toThrow('not available');
  });

  it('returns cleaned words from recognizer', async () => {
    const recognizer: RecognizerFn = async () => ({
      text: '  Hello  WORLD  hello apple ',
      confidence: 0.95,
    });
    const provider = new LocalOcrProvider(recognizer);
    const result = await provider.extractWords(new Blob());

    expect(result.source).toBe('local');
    expect(result.confidence).toBe(0.95);
    expect(result.words).toEqual(['hello', 'world', 'apple']);
    expect(result.rawText).toBe('Hello WORLD hello apple');
  });

  it('throws OcrUnreadableError when output is noise rather than words', async () => {
    const recognizer: RecognizerFn = async () => ({
      // Stray letter-run fragments typical of a blurry/dim photo — these
      // pass the plausibility filters but are not English words
      text: 'a fat fis alia erg wri serge ing',
      confidence: 0.45,
    });
    const provider = new LocalOcrProvider(recognizer);

    await expect(provider.extractWords(new Blob())).rejects.toThrow(
      /couldn't read the words/i,
    );
  });

  it('applies spell-check correction to OCR output', async () => {
    const recognizer: RecognizerFn = async () => ({
      text: 'badge edge dlmost pedce',
      confidence: 0.9,
    });
    const provider = new LocalOcrProvider(recognizer);
    const result = await provider.extractWords(new Blob());

    expect(result.words).toContain('almost');
    expect(result.words).toContain('peace');
    expect(result.words).toContain('badge');
    expect(result.words).toContain('edge');
  });
});

// ─── RemoteOcrProvider ───────────────────────────────────────

describe('RemoteOcrProvider', () => {
  it('isAvailable() returns false without endpoint', () => {
    const provider = new RemoteOcrProvider();
    expect(provider.isAvailable()).toBe(false);
  });

  it('isAvailable() returns true with endpoint', () => {
    const provider = new RemoteOcrProvider('https://ocr.example.com/api');
    expect(provider.isAvailable()).toBe(true);
  });

  it('throws when extractWords called without endpoint', async () => {
    const provider = new RemoteOcrProvider();
    await expect(provider.extractWords(new Blob())).rejects.toThrow('not configured');
  });

  it('posts image to endpoint and returns cleaned result', async () => {
    const provider = new RemoteOcrProvider('https://ocr.example.com/api');

    const mockResponse = { text: 'apple banana', confidence: 0.88 };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(mockResponse), { status: 200 }),
    );

    const result = await provider.extractWords(new Blob(['img']));

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(result.source).toBe('remote');
    expect(result.confidence).toBe(0.88);
    expect(result.words).toEqual(['apple', 'banana']);
    expect(result.rawText).toBe('apple banana');

    fetchSpy.mockRestore();
  });

  it('applies spell-check correction to remote OCR output', async () => {
    const provider = new RemoteOcrProvider('https://ocr.example.com/api');

    const mockResponse = { text: 'dlmost pedce badge', confidence: 0.9 };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(mockResponse), { status: 200 }),
    );

    const result = await provider.extractWords(new Blob(['img']));

    expect(result.words).toContain('almost');
    expect(result.words).toContain('peace');
    expect(result.words).toContain('badge');

    fetchSpy.mockRestore();
  });

  it('throws on non-OK response', async () => {
    const provider = new RemoteOcrProvider('https://ocr.example.com/api');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('error', { status: 500, statusText: 'Internal Server Error' }),
    );

    await expect(provider.extractWords(new Blob())).rejects.toThrow('500');

    fetchSpy.mockRestore();
  });
});

describe('RemoteOcrProvider: a server that goes silent (mw-svm3a3g)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const silent = () => new Promise<Response>(() => {});
  const endlessBody = () => Promise.resolve(new Response(new ReadableStream(), { status: 200 }));

  it.each([
    ['a fetch that never answers', silent],
    ['a 200 whose body never ends', endlessBody],
  ])('rejects after 30 s on %s, and aborts the request', async (_name, answer) => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(answer);
    const provider = new RemoteOcrProvider('https://ocr.example.com/api');

    let failure: unknown;
    provider.extractWords(new Blob(['img'])).catch((error: unknown) => {
      failure = error;
    });
    await vi.advanceTimersByTimeAsync(29_999);
    expect(failure).toBeUndefined();

    await vi.advanceTimersByTimeAsync(1);
    expect(failure).toEqual(new Error('Remote OCR server did not answer in 30 s'));
    expect(fetchSpy.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ['a fetch that never answers', silent],
    ['a 200 whose body never ends', endlessBody],
  ])('lets the manager give the low-confidence local words after %s', async (_name, answer) => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockImplementation(answer);
    const local = new LocalOcrProvider(async () => ({ text: 'badge edge judge', confidence: 0.24 }));
    const manager = new OcrManagerImpl(local, new RemoteOcrProvider('https://ocr.example.com/api'), {
      confidenceThreshold: 0.5,
    });

    let result: unknown;
    void manager.extractWords(new Blob(['img'])).then((read) => {
      result = read;
    });
    await vi.advanceTimersByTimeAsync(30_000);

    expect(result).toMatchObject({ source: 'local', words: ['badge', 'edge', 'judge'] });
  });

  it('leaves no timer pending after an answer in time', async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ text: 'apple', confidence: 0.9 }), { status: 200 }),
    );

    await new RemoteOcrProvider('https://ocr.example.com/api').extractWords(new Blob(['img']));

    expect(vi.getTimerCount()).toBe(0);
  });
});

// ─── OcrManager ──────────────────────────────────────────────

function makeLocalProvider(opts?: {
  available?: boolean;
  text?: string;
  confidence?: number;
  shouldThrow?: boolean;
}): LocalOcrProvider {
  const { available = true, text = 'hello world apple', confidence = 0.9, shouldThrow = false } = opts ?? {};

  if (!available) {
    return new LocalOcrProvider(); // no recognizer → unavailable
  }

  const recognizer: RecognizerFn = async () => {
    if (shouldThrow) throw new Error('local engine crashed');
    return { text, confidence };
  };

  return new LocalOcrProvider(recognizer);
}

function makeRemoteProvider(opts?: {
  endpoint?: string;
  text?: string;
  confidence?: number;
  shouldThrow?: boolean;
}): RemoteOcrProvider {
  const {
    endpoint = 'https://ocr.example.com',
    text = 'remote result',
    confidence = 0.85,
    shouldThrow = false,
  } = opts ?? {};

  const provider = new RemoteOcrProvider(endpoint);

  // Mock fetch for tests that use the remote provider
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    if (shouldThrow) throw new Error('network error');
    return new Response(JSON.stringify({ text, confidence }), { status: 200 });
  });

  return provider;
}

describe('createTesseractRecognizer', () => {
  it('maps a failed engine load to OcrEngineLoadError', async () => {
    const loader = vi.fn(async () => {
      throw new TypeError('Failed to fetch dynamically imported module');
    });
    const recognizer = createTesseractRecognizer(loader as never);

    await expect(recognizer(new Blob())).rejects.toBeInstanceOf(OcrEngineLoadError);
  });

  it('retries the engine load on the next call instead of caching the failure', async () => {
    const worker = {
      recognize: async () => ({
        data: { text: 'badge edge judge pace mice', confidence: 90 },
      }),
    };
    let calls = 0;
    const loader = vi.fn(async () => {
      calls++;
      if (calls === 1) throw new TypeError('Failed to fetch dynamically imported module');
      return { createWorker: async () => worker };
    });
    const recognizer = createTesseractRecognizer(loader as never);

    await expect(recognizer(new Blob())).rejects.toBeInstanceOf(OcrEngineLoadError);

    // Second attempt (e.g. after the user reconnects) must reload the engine
    const result = await recognizer(new Blob());
    expect(loader).toHaveBeenCalledTimes(2);
    expect(result.text).toBe('badge edge judge pace mice');
  });

  it('maps a failed worker creation to OcrEngineLoadError', async () => {
    const loader = vi.fn(async () => ({
      createWorker: async () => {
        throw new Error('traineddata fetch failed');
      },
    }));
    const recognizer = createTesseractRecognizer(loader as never);

    await expect(recognizer(new Blob())).rejects.toBeInstanceOf(OcrEngineLoadError);
  });
});

describe('OcrManager', () => {
  it('surfaces OcrEngineLoadError instead of the provider error dump', async () => {
    const local = new LocalOcrProvider(async () => {
      throw new OcrEngineLoadError();
    });
    const remote = new RemoteOcrProvider(); // no endpoint — unavailable

    const manager = new OcrManagerImpl(local, remote);

    await expect(manager.extractWords(new Blob())).rejects.toThrow(
      "Couldn't load the photo reader",
    );
  });

  it('tries local first and returns result', async () => {
    const local = makeLocalProvider({ text: 'apple banana orange', confidence: 0.92 });
    const remote = new RemoteOcrProvider(); // no endpoint — unavailable

    const manager = new OcrManagerImpl(local, remote);
    const result = await manager.extractWords(new Blob());

    expect(result.source).toBe('local');
    expect(result.words).toEqual(['apple', 'banana', 'orange']);
  });

  it('falls back to remote when local is unavailable', async () => {
    const local = makeLocalProvider({ available: false });
    const remote = makeRemoteProvider({ text: 'cherry date', confidence: 0.8 });

    const manager = new OcrManagerImpl(local, remote);
    const result = await manager.extractWords(new Blob());

    expect(result.source).toBe('remote');
    expect(result.words).toEqual(['cherry', 'date']);

    vi.restoreAllMocks();
  });

  it('falls back to remote when local throws', async () => {
    const local = makeLocalProvider({ shouldThrow: true });
    const remote = makeRemoteProvider({ text: 'elderberry fig', confidence: 0.75 });

    const manager = new OcrManagerImpl(local, remote);
    const result = await manager.extractWords(new Blob());

    expect(result.source).toBe('remote');
    expect(result.words).toEqual(['elderberry', 'fig']);

    vi.restoreAllMocks();
  });

  it('falls back to remote when local confidence is below threshold', async () => {
    const local = makeLocalProvider({ text: 'low conf', confidence: 0.1 });
    const remote = makeRemoteProvider({ text: 'grape honeydew', confidence: 0.88 });

    const manager = new OcrManagerImpl(local, remote, { confidenceThreshold: 0.5 });
    const result = await manager.extractWords(new Blob());

    expect(result.source).toBe('remote');
    expect(result.words).toEqual(['grape', 'honeydew']);

    vi.restoreAllMocks();
  });

  it('throws when both providers fail', async () => {
    const local = makeLocalProvider({ shouldThrow: true });
    const remote = makeRemoteProvider({ shouldThrow: true });

    const manager = new OcrManagerImpl(local, remote);

    await expect(manager.extractWords(new Blob())).rejects.toThrow('All OCR providers failed');

    vi.restoreAllMocks();
  });

  it('throws when both providers are unavailable', async () => {
    const local = new LocalOcrProvider();
    const remote = new RemoteOcrProvider();

    const manager = new OcrManagerImpl(local, remote);

    await expect(manager.extractWords(new Blob())).rejects.toThrow('All OCR providers failed');
  });

  it('setRemoteEndpoint configures the remote provider', () => {
    const local = new LocalOcrProvider();
    const remote = new RemoteOcrProvider();

    const manager = new OcrManagerImpl(local, remote);
    expect(remote.isAvailable()).toBe(false);

    manager.setRemoteEndpoint('https://new-endpoint.example.com');
    expect(remote.isAvailable()).toBe(true);
    expect(remote.getEndpoint()).toBe('https://new-endpoint.example.com');
  });

  it('returns low-confidence local result when remote is unavailable and words were found', async () => {
    const local = makeLocalProvider({ text: 'badge edge judge', confidence: 0.24 });
    const remote = new RemoteOcrProvider(); // not configured

    const manager = new OcrManagerImpl(local, remote, { confidenceThreshold: 0.5 });
    const result = await manager.extractWords(new Blob());

    expect(result.source).toBe('local');
    expect(result.confidence).toBe(0.24);
    expect(result.words).toEqual(['badge', 'edge', 'judge']);
  });

  it('surfaces the unreadable-photo message when output is noise and remote is unavailable', async () => {
    const local = makeLocalProvider({ text: '  ', confidence: 0.1 });
    const remote = new RemoteOcrProvider(); // not configured

    const manager = new OcrManagerImpl(local, remote, { confidenceThreshold: 0.5 });

    await expect(manager.extractWords(new Blob())).rejects.toThrow(/couldn't read the words/i);
  });

  it('returns local result when confidence equals threshold', async () => {
    const local = makeLocalProvider({ text: 'badge edge judge', confidence: 0.5 });
    const remote = new RemoteOcrProvider();

    const manager = new OcrManagerImpl(local, remote, { confidenceThreshold: 0.5 });
    const result = await manager.extractWords(new Blob());

    expect(result.source).toBe('local');
    expect(result.confidence).toBe(0.5);
  });
});

// ─── canvasImageOps.normalize ───────────────────────────────

describe('canvasImageOps.normalize', () => {
  it('returns null when OffscreenCanvas is unavailable', async () => {
    // jsdom does not provide OffscreenCanvas, so normalize gracefully falls back
    const blob = new Blob(['test'], { type: 'image/png' });
    const result = await canvasImageOps.normalize(blob);
    expect(result).toBeNull();
  });

  /**
   * Helper: set up OffscreenCanvas + createImageBitmap mocks and run normalize.
   * Returns the captured draw calls and result for assertions.
   */
  async function runWithMockCanvas(bitmapWidth: number, bitmapHeight: number) {
    const drawImageCalls: unknown[][] = [];
    const fillRectCalls: unknown[][] = [];

    const fakeCtx = {
      fillStyle: '',
      fillRect: (...args: unknown[]) => fillRectCalls.push(args),
      drawImage: (...args: unknown[]) => drawImageCalls.push(args),
    };

    // Output blob must exceed MIN_BLOB_SIZE (1024 bytes) to pass validation
    const outputBlob = new Blob([new Uint8Array(2048)], { type: 'image/png' });

    const canvasSizes: string[] = [];
    class MockOffscreenCanvas {
      width: number;
      height: number;
      constructor(w: number, h: number) {
        this.width = w;
        this.height = h;
        canvasSizes.push(`${w}x${h}`);
      }
      getContext() { return fakeCtx; }
      convertToBlob() { return Promise.resolve(outputBlob); }
    }

    const fakeBitmap = { width: bitmapWidth, height: bitmapHeight, close: vi.fn() };

    vi.stubGlobal('OffscreenCanvas', MockOffscreenCanvas);
    vi.stubGlobal('createImageBitmap', () => Promise.resolve(fakeBitmap));

    const blob = new Blob(['test'], { type: 'image/png' });
    try {
      const result = await canvasImageOps.normalize(blob);
      return { result, blob, outputBlob, fakeBitmap, drawImageCalls, fillRectCalls, canvasSizes };
    } finally {
      vi.unstubAllGlobals();
    }
  }

  it('re-encodes a small image at original size without any border', async () => {
    const { result, outputBlob, fakeBitmap, drawImageCalls, fillRectCalls, canvasSizes } =
      await runWithMockCanvas(200, 100);

    expect(result).toBe(outputBlob);

    // No downscaling and — critically — no padding: a solid white border
    // makes Tesseract's page segmentation discard the photo as a picture.
    // The main canvas keeps the original size; later canvases belong to the
    // illumination-flattening background estimate.
    expect(canvasSizes[0]).toBe('200x100');
    expect(fillRectCalls[0]).toEqual([0, 0, 200, 100]);

    // First drawImage call places the bitmap with 9-arg form:
    // (bitmap, sx, sy, sw, sh, dx, dy, dw, dh)
    expect(drawImageCalls[0]).toEqual([fakeBitmap, 0, 0, 200, 100, 0, 0, 200, 100]);

    // Bitmap should be cleaned up
    expect(fakeBitmap.close).toHaveBeenCalled();
  });

  it('downscales large images with progressive halving', async () => {
    // Simulate a 4000x3000 phone photo (exceeds MAX_DIMENSION of 1800)
    const { result, outputBlob, fakeBitmap, drawImageCalls, canvasSizes } =
      await runWithMockCanvas(4000, 3000);

    expect(result).toBe(outputBlob);

    // Scale factor = 1800/4000 = 0.45. A single large-ratio drawImage
    // aliases (canvas 2d has no mipmaps), so the image is halved to
    // 2000x1500 first, then drawn to the final 1800x1350 — no border.
    expect(canvasSizes[0]).toBe('2000x1500');
    expect(canvasSizes[1]).toBe('1800x1350');

    // First draw consumes the full-resolution bitmap
    expect(drawImageCalls[0]).toEqual([fakeBitmap, 0, 0, 4000, 3000, 0, 0, 2000, 1500]);

    expect(fakeBitmap.close).toHaveBeenCalled();
  });

  it('returns null when convertToBlob produces a tiny blob', async () => {
    const fakeCtx = {
      fillStyle: '',
      fillRect: () => {},
      drawImage: () => {},
    };

    // Tiny output blob (below MIN_BLOB_SIZE) simulates a blank/corrupt canvas
    const tinyBlob = new Blob(['x'], { type: 'image/png' });

    class MockOffscreenCanvas {
      width: number;
      height: number;
      constructor(w: number, h: number) { this.width = w; this.height = h; }
      getContext() { return fakeCtx; }
      convertToBlob() { return Promise.resolve(tinyBlob); }
    }

    const fakeBitmap = { width: 200, height: 100, close: vi.fn() };
    vi.stubGlobal('OffscreenCanvas', MockOffscreenCanvas);
    vi.stubGlobal('createImageBitmap', () => Promise.resolve(fakeBitmap));

    try {
      const original = new Blob(['original'], { type: 'image/png' });
      const result = await canvasImageOps.normalize(original);
      // A suspiciously small output blob means a blank/corrupt canvas export
      expect(result).toBeNull();
      expect(fakeBitmap.close).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('returns null when createImageBitmap throws (OOM)', async () => {
    vi.stubGlobal('OffscreenCanvas', class { constructor() {} });
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('OOM')));

    try {
      const original = new Blob(['original'], { type: 'image/png' });
      const result = await canvasImageOps.normalize(original);
      expect(result).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});


// ─── One clean-up for every imported list (mw-coyi5b9) ───────

describe('cleanImportedList: his Unit 2 Week 5 sheet', () => {
  it('keeps the twelve numbered words, apostrophes and all, and names the list from the heading', () => {
    const cleaned = cleanImportedList(SHEET_TEXT, { ocr: true });
    expect(cleaned.words).toEqual(SHEET_WORDS);
    expect(cleaned.name).toBe(SHEET_NAME);
  });

  it('reads curly apostrophes as straight ones', () => {
    expect(cleanImportedList('1. can\u2019t\n2. won\u2019t', { ocr: true }).words).toEqual(["can't", "won't"]);
  });

  it('has no name for a sheet with no heading', () => {
    expect(cleanImportedList('1. cat\n2. dog\n3. bird', { ocr: true })).toEqual({ name: null, words: ['cat', 'dog', 'bird'] });
    expect(cleanImportedList('cat\ndog\nbird', { ocr: true })).toEqual({ name: null, words: ['cat', 'dog', 'bird'] });
  });

  it('drops heading lines and structure words from a sheet that is not numbered', () => {
    const cleaned = cleanImportedList('Week 3\nSpelling Words\nbadge\nedge\njudge', { ocr: true });
    expect(cleaned).toEqual({ name: 'Week 3', words: ['badge', 'edge', 'judge'] });
  });

  it('names a sheet from a title that is not a unit or a week', () => {
    expect(cleanImportedList('Silent letters\n1. knight\n2. gnome', { ocr: true })).toEqual({ name: 'Silent Letters', words: ['knight', 'gnome'] });
  });

  it('keeps short words, phrases and numbered entries when the text is typed or pasted', () => {
    expect(cleanImportedList('Unit 4\n1. go\n2. ice cream\n3. is, at')).toEqual({ name: 'Unit 4', words: ['go', 'ice cream', 'is', 'at'] });
    expect(cleanImportedList('go\nis\nat')).toEqual({ name: null, words: ['go', 'is', 'at'] });
  });

  it('takes a list of answered words the same way', () => {
    expect(cleanImportedList(['Spelling Words', '1', "aren't", '2. spelling', 'words', "won't"])).toEqual({ name: null, words: ["aren't", "won't"] });
  });
});

describe('cleanImportedList: numerals the recognizer read as letters (mw-4pwcuzl)', () => {
  it('reads "l." as the first number and drops the edge scrap', () => {
    expect(cleanImportedList('l. cat\n2. dog\n3. bird\nils', { ocr: true }).words).toEqual(['cat', 'dog', 'bird']);
    expect(cleanImportedList('l. cat\n2. dog\n3. bird\nils').words).toEqual(['cat', 'dog', 'bird']);
  });

  it('reads I, l, | and O at the start of a numbered line', () => {
    expect(cleanImportedList('I. cat\n2. dog\nils', { ocr: true }).words).toEqual(['cat', 'dog']);
    expect(cleanImportedList('| cat\n2. dog\nils', { ocr: true }).words).toEqual(['cat', 'dog']);
    expect(cleanImportedList('1. cat\nl) dog\nI: bird\nils', { ocr: true }).words).toEqual(['cat', 'dog', 'bird']);
    expect(cleanImportedList('1. cat\n2. dog\n3. bird\n4. fish\n5. frog\n6. toad\n7. crab\n8. moth\n9. lamb\nlO. seal\nils', { ocr: true }).words)
      .toEqual(['cat', 'dog', 'bird', 'fish', 'frog', 'toad', 'crab', 'moth', 'lamb', 'seal']);
  });

  it('names the sheet from its heading when the numerals are mis-read', () => {
    expect(cleanImportedList('Unit 2\nWeek 5\nl. cat\n2. dog\nils', { ocr: true })).toEqual({ name: 'Unit 2 Week 5', words: ['cat', 'dog'] });
  });

  it('does not take a word that starts with those letters for a numeral', () => {
    expect(cleanImportedList('lion\nIsland\nold\nit\n', { ocr: true }).words).toEqual(['lion', 'island', 'old']);
    expect(cleanImportedList('1. lion\n2. island\n3. old').words).toEqual(['lion', 'island', 'old']);
  });

  it('drops a lone mis-read numeral in a sheet that is not numbered', () => {
    expect(cleanImportedList('l.\ncat\ndog').words).toEqual(['cat', 'dog']);
  });
});

describe('the spell check never turns a contraction into another word (mw-coyi5b9)', () => {
  it('reads arent as aren\'t, never grant, and wont as won\'t, never want', () => {
    expect(correctOcrWords(['arent', 'wont'])).toEqual(["aren't", "won't"]);
  });

  it('leaves a contraction as read', () => {
    expect(correctOcrWords(["aren't", "won't", "couldn't", "i've"])).toEqual(["aren't", "won't", "couldn't", "i've"]);
  });
});

describe('cleanWords keeps an apostrophe inside a word (mw-coyi5b9)', () => {
  it("keeps can't and drops a leading or trailing one", () => {
    expect(cleanWords("can't 'quoted' dogs'")).toEqual(["can't", 'quoted', 'dogs']);
  });
});

describe('the on-device read of his sheet (mw-coyi5b9)', () => {
  it('gives the twelve words and the heading name', async () => {
    const provider = new LocalOcrProvider(async () => ({ text: SHEET_TEXT, confidence: 0.9 }));
    const result = await provider.extractWords(new Blob(['x']));
    expect(result.words).toEqual(SHEET_WORDS);
    expect(result.name).toBe(SHEET_NAME);
    for (const bad of ['a', 'spelling', 'words', 'i', 'ils', 'grant', 'want', 'ing']) expect(result.words).not.toContain(bad);
  });
});

// ─── His real Unit 2 Week 5 photo, as the device reader gives it (mw-3mqlpek) ───

describe('the device read of his real Unit 2 Week 5 photo (mw-3mqlpek)', () => {
  it('gives exactly the twelve words, in the sheet\'s order, across the two columns, and no scrap', () => {
    const cleaned = cleanImportedList(DEVICE_READ_TEXT, { ocr: true });
    expect(cleaned.words).toEqual(DEVICE_READ_WORDS);
    for (const bad of ['i', 'ils', 'ing', 'e', 'unit', 'spelling', 'words']) expect(cleaned.words).not.toContain(bad);
  });

  it('gives no name when the reader did not read the heading\'s numbers', () => {
    // The reader gave 'UNIT | |': the 2, WEEK and 5 are not in its text, so the list keeps its default name.
    expect(cleanImportedList(DEVICE_READ_TEXT, { ocr: true }).name).toBeNull();
  });

  it("names the list 'Unit 2 Week 5' when the reader gives the heading", () => {
    const withHeading = DEVICE_READ_TEXT.replace('UNIT | |', 'UNIT 2 WEEK 5');
    expect(cleanImportedList(withHeading, { ocr: true })).toEqual({ name: SHEET_NAME, words: DEVICE_READ_WORDS });
  });

  it('is what the on-device provider lands', async () => {
    const provider = new LocalOcrProvider(async () => ({ text: DEVICE_READ_TEXT, confidence: 0.6 }));
    const result = await provider.extractWords(new Blob(['x']));
    expect(result.words).toEqual(DEVICE_READ_WORDS);
  });
});

describe('the recognizer text keeps its lines and its list numbers (mw-3mqlpek)', () => {
  const blocksFor = (lines: Array<Array<[string, number]>>): OcrBlockInfo[] => [
    { paragraphs: [{ lines: lines.map((words) => ({ words: words.map(([text, confidence]) => ({ text, confidence })) })) }] },
  ];

  it('keeps a numbered line whole: the line breaks and the numerals', () => {
    const blocks = blocksFor([[['1.', 90], ["I've", 90]], [['2.', 90], ["let's", 90], ['8.', 90], ["wouldn't", 90]]]);
    expect(filterLowConfidenceWords("1. I've\n2. let's 8. wouldn't", blocks)).toBe("1. I've\n2. let's 8. wouldn't");
  });

  it('keeps a numeral of any shape the sheet uses, and drops one the recognizer is unsure of', () => {
    const blocks = blocksFor([[['|.', 63], ['cat', 90], ['9', 20], ['dog', 90]]]);
    expect(filterLowConfidenceWords('|. cat 9 dog', blocks)).toBe('|. cat dog');
  });

  it('still drops letterless noise that is not a list number', () => {
    const blocks = blocksFor([[['cat', 90], ['=', 96], ['§', 91]]]);
    expect(filterLowConfidenceWords('cat = §', blocks)).toBe('cat');
  });
});

describe('cleanImportedList: the shapes the device reader gives a numbered sheet (mw-3mqlpek)', () => {
  const clean = (text: string) => cleanImportedList(text, { ocr: true });

  it('a numeral dropped: the unnumbered line between two numbers that skip one is that word', () => {
    expect(clean("UNIT 2\nWEEK 5\n1. cat\n2. dog\naren't\n4. fish\n5. frog\nils")).toEqual({
      name: 'Unit 2 Week 5',
      words: ['cat', 'dog', "aren't", 'fish', 'frog'],
    });
  });

  it('a scrap between two numbers that do not skip one is not a word', () => {
    expect(clean('1. cat\n2. dog\nfe\n3. fish').words).toEqual(['cat', 'dog', 'fish']);
  });

  it('a numeral misread as other digits or letters still starts its word', () => {
    expect(clean('1. cat\n2. dog\n3. bird\n4. fish\n5. frog\n6. toad\n7. crab\n8. moth\n9. lamb\nIO. seal\nIl. newt\nl2. crow').words)
      .toEqual(['cat', 'dog', 'bird', 'fish', 'frog', 'toad', 'crab', 'moth', 'lamb', 'seal', 'newt', 'crow']);
  });

  it('a numeral with no separator (the dot lost) still starts its word', () => {
    expect(clean('1. cat\n2 dog\n3 bird\nils').words).toEqual(['cat', 'dog', 'bird']);
  });

  it('a heading split across lines still names the list', () => {
    expect(clean('UNIT\n2 WEEK\n5\nSpelling Words\n1. cat\n2. dog')).toEqual({ name: 'Unit 2 Week 5', words: ['cat', 'dog'] });
  });

  it('a heading with full stops does not make an unnumbered sheet a numbered one', () => {
    expect(clean('Unit 2.\nWeek 5.\nbadge\nedge\njudge')).toEqual({ name: 'Unit 2 Week 5', words: ['badge', 'edge', 'judge'] });
  });

  it('edge scraps on lines of their own, before, after and between, are dropped', () => {
    expect(clean('ing.\ni\nUNIT 2\nWEEK 5\n1. cat\n2. dog\n3. bird\nils\nE\n{|e')).toEqual({ name: 'Unit 2 Week 5', words: ['cat', 'dog', 'bird'] });
  });

  it('two columns read across a row: the left column, then the right', () => {
    expect(clean('1. cat 4. fish\n2. dog 5. frog\n3. bird 6. toad').words).toEqual(['cat', 'dog', 'bird', 'fish', 'frog', 'toad']);
  });

  it('two columns with a lost numeral keep the row\'s two words apart', () => {
    expect(clean('1. cat 4. fish\ndog frog\n3. bird 6. toad').words).toEqual(['cat', 'dog', 'bird', 'fish', 'frog', 'toad']);
  });

  it('two columns where a row has one word say which side it is on by its numerals', () => {
    expect(clean('1. cat 4. fish\n2. dog 5.\n3. bird 6. toad').words).toEqual(['cat', 'dog', 'bird', 'fish', 'toad']);
    expect(clean('1. cat 4. fish\n2. 5. frog\n3. bird 6. toad').words).toEqual(['cat', 'bird', 'fish', 'frog', 'toad']);
  });

  it('a contraction whose apostrophe the reader lost gets it back', () => {
    expect(clean('1. ive\n2. youve\n3. couldnt\n4. doesnt').words).toEqual(["i've", "you've", "couldn't", "doesn't"]);
  });

  it('a phrase on a numbered line of a single column keeps its words in order', () => {
    expect(clean('1. ice cream\n2. dog\n3. cat').words).toEqual(['ice', 'cream', 'dog', 'cat']);
  });
});
