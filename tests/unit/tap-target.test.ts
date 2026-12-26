// mw-r3lxnc9.79: every <button> is at least the app's tap target high (--sf-tap-target-size). jsdom has no layout, so this reads src: a button wears one of
// the tap classes of src/index.css, or takes its least height from the token, or its own classes give it room. The rest are named in SMALL_BY_DESIGN with
// the reason (mw-r3lxnc9.80). tests/e2e/phone/phone-width.spec.ts measures the boxes in a real browser.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const TAP_CLASSES = ['sf-tap-both', 'sf-tap-high'];
const TOKEN = '--sf-tap-target-size';
/** A least height that reads the token, as a class (min-h-[var(...)]) or a style (minHeight: 'max(4rem, var(...))'). */
const FROM_CLASS = new RegExp(`(^|[\\s"'\`{])min-h-\\[[^\\]\\s]*${TOKEN}`);
const FROM_STYLE = new RegExp(`minHeight:\\s*(["'\`])(?:(?!\\1).)*${TOKEN}`);

/** The buttons left under the tap target on purpose, each found by words its tag holds: its size is its grid's, or he never taps it. */
const SMALL_BY_DESIGN: { file: string; holds: string; button: string; why: string }[] = [
  { file: 'src/features/practice/custom-keyboard.tsx', holds: 'max-w-[14%]', button: 'an accented letter key', why: 'a key in the accent row of the keyboard' },
  { file: 'src/features/practice/custom-keyboard.tsx', holds: 'max-w-[10%]', button: 'a letter key', why: 'ten to a row of the keyboard' },
  { file: 'src/features/practice/custom-keyboard.tsx', holds: 'aria-label="Backspace"', button: 'Backspace', why: "a key in the keyboard's bottom letter row" },
  { file: 'src/features/practice/custom-keyboard.tsx', holds: 'aria-label="Space"', button: 'Space', why: "a key of the keyboard, the keys' height" },
  { file: 'src/features/practice/letter-bank.tsx', holds: 'handleLetterTap', button: 'a letter tile', why: 'sized to fit all the letters in the tile grid' },
  { file: 'src/features/practice/unscramble-drag-drop.tsx', holds: 'handleTileClick', button: 'a letter tile', why: 'sized to fit all the letters in the tile grid' },
  { file: 'src/features/dashboard/practice-calendar.tsx', holds: 'aspect-square', button: 'a calendar day', why: "seven to a week of the month's grid" },
  { file: 'src/worlds/maths/playground/Playground.tsx', holds: 'playground-fact', button: 'the fact in the playground', why: '48 px and the whole width; Hear it above does the same, and a taller line pushes the board off the screen' },
  { file: 'src/worlds/maths/fact-square.tsx', holds: 'fact-square-cursor', button: 'the keyboard cursor of the fact square', why: 'unseen; a finger taps the square itself' },
];

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(dir, entry.name)) : entry.name.endsWith('.tsx') ? [join(dir, entry.name)] : [],
  );
}

/** The text of an expression, with every const of the file it names written out after it (so `${SECONDARY} w-full` and `style={TAP}` can be read). */
function written(node: ts.Node | undefined, consts: Map<string, ts.Expression>, seen = new Set<string>()): string {
  if (!node) return '';
  let text = node.getText();
  const visit = (child: ts.Node) => {
    if (ts.isIdentifier(child) && consts.has(child.text) && !seen.has(child.text)) {
      seen.add(child.text);
      text += ` ${written(consts.get(child.text), consts, seen)}`;
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  return text;
}

/** A height class of 12 (3rem, 48px) or more: h-12, min-h-14, size-16, min-h-[3.5rem]. */
function isTall(token: string): boolean {
  const height = /^(?:h|min-h|size)-(?:(\d+)|\[(\d+(?:\.\d+)?)(rem|px)\])$/.exec(token);
  if (!height) return false;
  if (height[1]) return Number(height[1]) >= 12;
  return Number(height[2]) >= (height[3] === 'rem' ? 3 : 48);
}

/** Whether a button's own classes give it the height: a tall class, or vertical padding (py-, else p-) of 3 or more in every place it is set. */
function roomy(classes: string): boolean {
  const tokens = classes.split(/[\s"'`{}()?:]+/);
  if (tokens.some(isTall)) return true;
  const padding = (prefix: string) =>
    tokens.flatMap((token) => {
      const found = new RegExp(`^!?${prefix}-(\\d+(?:\\.\\d+)?)!?$`).exec(token);
      return found ? [Number(found[1])] : [];
    });
  const vertical = padding('py').length > 0 ? padding('py') : padding('p');
  return vertical.length > 0 && vertical.every((size) => size >= 3);
}

/** A file's buttons that are under the tap target: the line of each and the words of its tag. */
function small(file: string, code: string = readFileSync(file, 'utf8')): { line: number; tag: string }[] {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const consts = new Map<string, ts.Expression>();
  const gather = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) consts.set(node.name.text, node.initializer);
    ts.forEachChild(node, gather);
  };
  gather(source);
  const found: { line: number; tag: string }[] = [];
  const visit = (node: ts.Node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText() === 'button') {
      const attribute = (name: string) =>
        node.attributes.properties.find((one): one is ts.JsxAttribute => ts.isJsxAttribute(one) && one.name.getText() === name)?.initializer;
      const classes = written(attribute('className'), consts);
      const worn = classes.split(/[\s"'`{}]+/).some((token) => TAP_CLASSES.includes(token));
      const fromToken = FROM_CLASS.test(classes) || FROM_STYLE.test(written(attribute('style'), consts));
      if (!worn && !fromToken && !roomy(classes)) found.push({ line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, tag: node.getText() });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('the tap target of every button (mw-r3lxnc9.79)', () => {
  const found = sources('src').flatMap((file) => small(file).map((button) => ({ file, ...button })));
  const named = (button: { file: string; tag: string }) => SMALL_BY_DESIGN.filter((one) => one.file === button.file && button.tag.includes(one.holds));

  it('is met by every button that is not named as small by design', () => {
    expect(found.filter((button) => named(button).length === 0).map(({ file, line }) => `${file}:${line}`)).toEqual([]);
  });

  it('names no button as small by design that is not one button under the tap target', () => {
    for (const one of SMALL_BY_DESIGN) {
      expect(found.filter((button) => named(button).includes(one)), `${one.file}: ${one.button}`).toHaveLength(1);
      expect(one.why, one.button).not.toBe('');
    }
  });

  const refused = (jsx: string, before = '') => small('one.tsx', `${before}\nexport const One = () => ${jsx};`).length === 1;

  it('refuses a button with little padding or none', () => {
    expect(refused('<button className="p-2 rounded-lg">x</button>')).toBe(true);
    expect(refused('<button className="text-sf-muted">x</button>')).toBe(true);
    expect(refused('<button>x</button>')).toBe(true);
    expect(refused('<button className="px-3 py-1.5">x</button>')).toBe(true);
    expect(refused('<button className={`px-3 ${a ? "py-3" : "py-1"}`}>x</button>')).toBe(true);
    expect(refused('<button className={SMALL}>x</button>', "const SMALL = 'py-2';")).toBe(true);
  });

  it('passes a button that wears a tap class, takes its height from the token or has room of its own', () => {
    expect(refused('<button className="sf-tap-high py-1">x</button>')).toBe(false);
    expect(refused('<button className="sf-tap-both p-1.5">x</button>')).toBe(false);
    expect(refused('<button className={`${BASE} w-full`}>x</button>', "const BASE = 'sf-tap-high px-2';")).toBe(false);
    expect(refused('<button style={TAP}>x</button>', `const TAP = { minHeight: 'var(${TOKEN})' } as const;`)).toBe(false);
    expect(refused('<button style={{ ...TAP, width: 1 }}>x</button>', `const TAP = { minHeight: 'var(${TOKEN})' };`)).toBe(false);
    expect(refused(`<button className="min-h-[var(${TOKEN},48px)]">x</button>`)).toBe(false);
    expect(refused(`<button style={{ minHeight: 'max(4rem, var(${TOKEN}))' }}>x</button>`)).toBe(false);
    expect(refused('<button className="py-3">x</button>')).toBe(false);
    expect(refused('<button className="h-12">x</button>')).toBe(false);
  });

  it('gets the least height from the token in each tap class', () => {
    const css = readFileSync('src/index.css', 'utf8');
    for (const name of TAP_CLASSES) {
      const rule = new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
      expect(rule, name).toMatch(/min-height:\s*var\(--sf-tap-target-size, 48px\)/);
    }
  });
});
