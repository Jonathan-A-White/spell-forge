// His Unit 2 Week 5 sheet as the on-device reader gives it (mw-3mqlpek): the text recognizeWithOrientationDetection
// returns for the photo Postern brought on 2026-12-08, run with the same tesseract.js recognizer and preprocess
// steps the app uses (Node stand-in for the canvas, tests/unit/ocr-image.test.ts). Only this text is kept, never
// the photo. Lines are kept. Two columns (1-6 left, 7-12 right) read across, so a row holds two words; some
// numerals are lost or misread (1. dropped, 8. read '3.', 5. read '4', 10. dropped, 12. read '2.', 11. read
// 'Il.'), the apostrophe of I've is lost, and the heading's '2' and 'WEEK 5' are not read at all.

export const DEVICE_READ_TEXT = [
  'UNIT | |',
  'Spelling Words',
  "Ive 7. couldn't",
  "2 let's 3. wouldn't",
  "3. can't 9 you've",
  "4 aren't doesn’t",
  "4 didn't Il. contain",
  "6. won't 2. front",
  '{|e E',
  'E',
].join('\n');

/** The twelve words in the order the sheet numbers them, as the app stores them. */
export const DEVICE_READ_WORDS = [
  "i've", "let's", "can't", "aren't", "didn't", "won't", "couldn't", "wouldn't", "you've", "doesn't", 'contain', 'front',
];
