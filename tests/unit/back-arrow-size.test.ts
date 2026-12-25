// mw-r3lxnc9.62, mw-r3lxnc9.69: every "Go back" and "Back to" button is at least the app's tap target wide and high. jsdom has no layout, so this
// reads src: each button named "Go back..." or "Back to..." wears the one class of src/index.css that says so (tests/e2e/phone/phone-width.spec.ts measures the boxes in a real browser).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const CLASS = 'sf-tap-both';

interface Arrow {
  where: string;
  className: string;
}

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(dir, entry.name)) : entry.name.endsWith('.tsx') ? [join(dir, entry.name)] : [],
  );
}

/** The buttons of a file whose aria-label starts "Go back" or "Back to", or is ScreenHeader's backLabel (which is "Go back" unless a caller says otherwise). */
function arrows(file: string): Arrow[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: Arrow[] = [];
  const visit = (node: ts.Node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText() === 'button') {
      const attribute = (name: string) =>
        node.attributes.properties.find((one): one is ts.JsxAttribute => ts.isJsxAttribute(one) && one.name.getText() === name)?.initializer?.getText() ?? '';
      const label = attribute('aria-label');
      if (/^\{?\s*["'`](Go back|Back to)/.test(label) || label === '{backLabel}') {
        found.push({ where: `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`, className: attribute('className') });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('the back arrow (mw-r3lxnc9.62)', () => {
  const all = sources('src').flatMap(arrows);

  it('is found on every screen that has one', () => {
    expect(all.length).toBeGreaterThanOrEqual(18);
  });

  it('wears the tap-target class on every screen', () => {
    const small = all.filter((arrow) => !new RegExp(`(^|[\\s"'\`])${CLASS}($|[\\s"'\`])`).test(arrow.className)).map((arrow) => arrow.where);
    expect(small).toEqual([]);
  });

  it('gets the tap target both ways from that class', () => {
    const rule = new RegExp(`\\.${CLASS}\\s*\\{([^}]*)\\}`).exec(readFileSync('src/index.css', 'utf8'))?.[1] ?? '';
    expect(rule).toMatch(/min-width:\s*var\(--sf-tap-target-size, 48px\)/);
    expect(rule).toMatch(/min-height:\s*var\(--sf-tap-target-size, 48px\)/);
  });
});
