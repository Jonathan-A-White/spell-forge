// mw-r3lxnc9.79: every <button> is at least the app's tap target high (--sf-tap-target-size). jsdom has no layout, so this reads src: a button wears one of
// the tap classes of src/index.css, or takes its least height from the token, or its own classes give it room. The rest stand in STILL_TO_MEND, by file and
// count, which may only get shorter (tests/e2e/phone/phone-width.spec.ts measures the boxes in a real browser).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const TAP_CLASSES = ['sf-tap-both', 'sf-tap-high'];
const TOKEN = '--sf-tap-target-size';
/** A least height that reads the token, as a class (min-h-[var(...)]) or a style (minHeight: 'max(4rem, var(...))'). */
const FROM_CLASS = new RegExp(`(^|[\\s"'\`{])min-h-\\[[^\\]\\s]*${TOKEN}`);
const FROM_STYLE = new RegExp(`minHeight:\\s*(["'\`])(?:(?!\\1).)*${TOKEN}`);

/** Buttons of the screens not yet mended: a file's count only goes down, and a file leaves the list at none. */
const STILL_TO_MEND: Record<string, number> = {
  'src/debug/debug-overlay.tsx': 2,
  'src/error-boundary.tsx': 2,
  'src/features/about/WhatsNewSection.tsx': 2,
  'src/features/dashboard/coin-history.tsx': 2,
  'src/features/dashboard/day-detail-view.tsx': 1,
  'src/features/dashboard/home-screen.tsx': 7,
  'src/features/dashboard/practice-calendar.tsx': 4,
  'src/features/dashboard/progress-view.tsx': 6,
  'src/features/dashboard/word-detail-view.tsx': 2,
  'src/features/front-door/FrontDoor.tsx': 1,
  'src/features/learning/learning-screen.tsx': 5,
  'src/features/learning/memory-aid-display.tsx': 1,
  'src/features/practice/custom-keyboard.tsx': 4,
  'src/features/practice/letter-bank.tsx': 2,
  'src/features/practice/letter-invasion.tsx': 2,
  'src/features/practice/practice-games.tsx': 6,
  'src/features/practice/practice-screen.tsx': 3,
  'src/features/practice/quiz-screen.tsx': 2,
  'src/features/practice/spell-catcher.tsx': 1,
  'src/features/practice/spelling-input.tsx': 1,
  'src/features/practice/spelling-quiz.tsx': 1,
  'src/features/practice/unscramble-drag-drop.tsx': 1,
  'src/features/practice/word-relay-race.tsx': 1,
  'src/features/practice/word-volcano.tsx': 2,
  'src/features/rewards/pack-opening.tsx': 3,
  'src/features/settings/import-filter-settings.tsx': 2,
  'src/features/talks/Conversations.tsx': 1,
  'src/features/tutor/pictures.tsx': 1,
  'src/features/tutor/shared-picture.tsx': 2,
  'src/worlds/grown-ups/WhoIsLearning.tsx': 1,
  'src/worlds/maths/fact-square.tsx': 1,
  'src/worlds/maths/playground/Playground.tsx': 1,
};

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

/** The lines of a file's buttons that are under the tap target. */
function small(file: string, code: string = readFileSync(file, 'utf8')): number[] {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const consts = new Map<string, ts.Expression>();
  const gather = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) consts.set(node.name.text, node.initializer);
    ts.forEachChild(node, gather);
  };
  gather(source);
  const found: number[] = [];
  const visit = (node: ts.Node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText() === 'button') {
      const attribute = (name: string) =>
        node.attributes.properties.find((one): one is ts.JsxAttribute => ts.isJsxAttribute(one) && one.name.getText() === name)?.initializer;
      const classes = written(attribute('className'), consts);
      const worn = classes.split(/[\s"'`{}]+/).some((token) => TAP_CLASSES.includes(token));
      const fromToken = FROM_CLASS.test(classes) || FROM_STYLE.test(written(attribute('style'), consts));
      if (!worn && !fromToken && !roomy(classes)) found.push(source.getLineAndCharacterOfPosition(node.getStart()).line + 1);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('the tap target of every button (mw-r3lxnc9.79)', () => {
  const found = sources('src')
    .map((file) => ({ file, lines: small(file) }))
    .filter(({ lines }) => lines.length > 0);

  it('is met by every button, or its file stands in the list still to mend with its count', () => {
    const counts = Object.fromEntries(found.map(({ file, lines }) => [file, lines.length]));
    const where = found.filter(({ file, lines }) => lines.length !== STILL_TO_MEND[file]).map(({ file, lines }) => `${file}:${lines.join(',')}`);
    expect(counts, `under the tap target: ${where.join(' ')}`).toEqual(STILL_TO_MEND);
  });

  it('has no word-list screen in the list still to mend', () => {
    expect(Object.keys(STILL_TO_MEND).filter((file) => file.startsWith('src/features/word-lists/'))).toEqual([]);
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
