// tests/e2e/phone/times-tables-playground.spec.ts: the times tables playground (docs/times-tables-playground.md, Story 3, mw-g2cslw4.55) at a phone's 390x844, in a real
// browser, on the built app (the config's preview, the phone project). The walk reaches a wrong 2 × 4 in Math the way times-tables-demo.spec.ts does, taps "Visualize it" and holds:
//   - the playground is inside the window with nothing to scroll, at 390x844 and again at 360x740 (shots/playground-open.png is the first);
//   - the two quiet buttons and Next of the feedback are each inside the window's width;
//   - a mouse drag from the corner down one row and then left one dot changes the fact as his example does (2 × 4 > 3 × 4 > 3 × 3);
//   - a touch drag sent through a CDP session (hasTouch on) moves the corner, scrolls nothing and meets no pointercancel (shots/playground-dragged.png);
//   - no node is added to or taken from the board during the drags;
//   - Escape closes it and the button has the focus again; no page error.
//   - the rulers sit over their pegs (the top ruler number n within 2 px of column n), no ruler digit, gutter count or outline name is cut by the board's edge, at 390x844, 360x740 and 412x892 (shots/playground-rulers.png; mw-g2cslw4.93);
//   - the outline's name is drawn after the pegs, with a halo, and the grip, held and let go, is whole inside the board at 12 x 12 (mw-g2cslw4.94).
// A second run with less motion emulated finds no transition or animation of the playground longer than 1 ms and no transition delay (the way look.spec.ts reads them).
//
// Run: npm run test:phone -- times-tables-playground (it builds the app and serves it on this worktree's own port).
import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';
import { TIMES_TABLES, mathsGraph } from '../../../src/learn/maths';
import { MAX_SIDE, VIEW_WIDTH, pegCenter, type Fact } from '../../../src/worlds/maths/playground/array-board';
import { pictureWords } from '../../../src/worlds/maths/playground/playground-words';

// hasTouch is on for the whole spec so that the CDP session's touch events reach the page as touch pointers; the mouse still sends mouse pointers.
test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true });

const PIN = '2468';
const pin = async (page: Page, digits: string): Promise<void> => {
  for (const digit of digits) await page.getByRole('button', { name: digit, exact: true }).click();
};

/** Leaves times-tables the one topic Math is learning (see times-tables-demo.spec.ts), so 2 × 4 comes within a few questions. */
async function onlyTheTablesLeft(page: Page, others: readonly string[]): Promise<void> {
  await page.evaluate(async (ids) => {
    const profileId = await new Promise<string>((resolve, reject) => {
      const open = indexedDB.open('SpellForgeDB');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const all = open.result.transaction('profiles').objectStore('profiles').getAll();
        all.onerror = () => reject(all.error);
        all.onsuccess = () => resolve((all.result[0] as { id: string }).id);
      };
    });
    const states = ids.map((id) => [id, { level: 'solid', since: Date.now(), how: 'e2e' }]);
    localStorage.setItem(`sf-maths-graph:${profileId}`, JSON.stringify(states));
  }, others);
}

/** Answers by the number tiles of the do form: one tap for each digit. */
async function byTiles(form: Locator, answer: string): Promise<void> {
  for (const digit of answer) await form.getByRole('button', { name: digit, exact: true }).click();
}

/** A new child, the ×4 table opened, then Math asked until 2 × 4 comes, answered 9: the feedback of a wrong times fact is on the screen. */
async function aWrongTwoByFour(page: Page): Promise<void> {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  // Grown-ups (the PIN gate, set the first time) > Math: where to start (so Math asks the tables) > Math: Times tables, tick x4
  await fromHome(page, 'homework-tutor');
  await expect(page.getByRole('heading', { name: 'Tutor', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByRole('heading', { name: 'Choose a 4-digit PIN' })).toBeVisible();
  await pin(page, PIN);
  await expect(page.getByRole('heading', { name: 'Type it again' })).toBeVisible();
  await pin(page, PIN);
  await expect(page.getByRole('heading', { name: 'Pick a question' })).toBeVisible();
  await page.getByLabel('Your answer').fill('pasta');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Grown-ups', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Math: where to start' }).click();
  await page.getByRole('searchbox', { name: 'Search the topics' }).fill('Times tables');
  await page.getByRole('button', { name: 'Times tables', exact: true }).click();
  await page.getByRole('button', { name: 'Start here' }).click();
  await expect(page.getByTestId('where-to-start-message')).toHaveText('Rowan will start at Times tables.');
  await page.getByRole('button', { name: 'Math: where to start' }).click();

  await page.getByRole('button', { name: 'Math: Times tables' }).click();
  const x1 = page.getByRole('checkbox', { name: '×1 table' });
  const x4 = page.getByRole('checkbox', { name: '×4 table' });
  await expect(x1).toBeChecked();
  await x4.check();
  await x1.uncheck();
  await expect(x1).not.toBeChecked();
  await expect(x4).toBeChecked();
  await onlyTheTablesLeft(page, mathsGraph.nodes.map((node) => node.id).filter((id) => id !== TIMES_TABLES));

  // back to Home, then Math
  await page.getByRole('button', { name: /Back/ }).click();
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await fromHome(page, 'math');
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();

  // every question but 2 × 4 is passed with "Not sure"; 2 × 4 is answered 9
  const problem = (text: string) => page.getByText(text, { exact: true }).or(page.getByRole('img', { name: text, exact: true })).first();
  const notSure = page.getByRole('button', { name: 'Not sure' });
  for (let asks = 0; asks < 80; asks += 1) {
    await expect(notSure).toBeVisible();
    if ((await problem('2 × 4 = ?').count()) > 0) break;
    await notSure.click();
    await page.getByRole('button', { name: 'Next' }).click();
  }
  await expect(problem('2 × 4 = ?')).toBeVisible();
  const box = page.getByRole('textbox', { name: 'Your answer' });
  if ((await box.count()) > 0) await box.fill('9');
  else await byTiles(page.locator('form'), '9');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Not quite yet' })).toBeVisible();
}

/** The playground, open and at rest (its rows have arrived). */
async function opened(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Visualize it' }).click();
  const dialog = page.getByRole('dialog', { name: /Playground: 2 × 4/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-arrival', 'done');
  return dialog;
}

/** The dialog covers the window and there is nothing to scroll in it or in the page; every part of it is inside the window's width. */
async function fitsTheWindow(page: Page, dialog: Locator, size: { width: number; height: number }): Promise<void> {
  const measured = await dialog.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const parts = [...el.querySelectorAll('button, svg')].map((part) => {
      const r = part.getBoundingClientRect();
      return { name: part.getAttribute('aria-label') ?? part.textContent ?? part.tagName, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    });
    return {
      rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
      scroll: { x: el.scrollWidth - el.clientWidth, y: el.scrollHeight - el.clientHeight },
      page: { x: document.documentElement.scrollWidth - window.innerWidth, y: document.documentElement.scrollHeight - window.innerHeight },
      parts,
      window: { width: window.innerWidth, height: window.innerHeight },
    };
  });
  expect(measured.window).toEqual(size);
  expect(measured.rect.left).toBeGreaterThanOrEqual(0);
  expect(measured.rect.top).toBeGreaterThanOrEqual(0);
  expect(measured.rect.right).toBeLessThanOrEqual(size.width);
  expect(measured.rect.bottom).toBeLessThanOrEqual(size.height);
  expect(measured.scroll, 'nothing to scroll inside the playground').toEqual({ x: 0, y: 0 });
  expect(measured.page.x, 'nothing to scroll sideways on the page').toBeLessThanOrEqual(0);
  for (const part of measured.parts) {
    expect(part.left, `${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.right, `${part.name} inside the window`).toBeLessThanOrEqual(size.width);
    expect(part.top, `${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.bottom, `${part.name} inside the window`).toBeLessThanOrEqual(size.height);
  }
}

/** Where the corner peg of a fact is on the screen, in CSS pixels. */
async function pegOn(page: Page, fact: Fact): Promise<{ x: number; y: number }> {
  const box = (await page.getByRole('dialog').getByRole('img').first().boundingBox())!;
  const at = pegCenter(fact, box.width / VIEW_WIDTH);
  return { x: box.x + at.x, y: box.y + at.y };
}

const factShown = (page: Page) => page.getByTestId('playground-fact');

test('the playground after a wrong 2 × 4 in Math fits the phone and its drags work, at 390x844 and 360x740', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await aWrongTwoByFour(page);

  // --- the feedback: the two quiet buttons and Next, each inside the window's width, Visualize it first ---
  const visualize = page.getByRole('button', { name: 'Visualize it' });
  const practice = page.getByRole('button', { name: 'Practice the x4 table' });
  const next = page.getByRole('button', { name: 'Next' });
  for (const button of [visualize, practice, next]) {
    await expect(button).toBeVisible();
    const where = (await button.boundingBox())!;
    expect(where.x).toBeGreaterThanOrEqual(0);
    expect(where.x + where.width).toBeLessThanOrEqual(390);
  }
  const [first, second, last] = await Promise.all([visualize.boundingBox(), practice.boundingBox(), next.boundingBox()]);
  expect(first!.y).toBeLessThanOrEqual(second!.y);
  expect(second!.y + second!.height).toBeLessThanOrEqual(last!.y + 1);
  expect(first!.x, 'Visualize it is first in its row').toBeLessThan(second!.x + (first!.y === second!.y ? 0 : 1));

  // --- opened: inside the window, nothing to scroll ---
  const dialog = await opened(page);
  await expect(factShown(page)).toHaveText('2 × 4 = 8');
  await fitsTheWindow(page, dialog, { width: 390, height: 844 });
  await shot(page, 'playground-open');

  // nothing is added to or taken from the board from here on (the pegs are lit by an attribute); the drags below are counted against this
  const board = dialog.getByRole('img').first();
  const nodes = await board.evaluate((svg) => svg.querySelectorAll('*').length);
  await board.evaluate((svg) => {
    const seen = { added: 0, removed: 0 };
    (window as unknown as { boardChanges: typeof seen }).boardChanges = seen;
    new MutationObserver((records) => {
      for (const record of records) {
        seen.added += record.addedNodes.length;
        seen.removed += record.removedNodes.length;
      }
    }).observe(svg, { childList: true, subtree: true });
  });

  // --- a mouse drag from the corner down one row and then left one dot: 2 × 4 > 3 × 4 > 3 × 3 ---
  const corner = await pegOn(page, { rows: 2, cols: 4 });
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  const down = await pegOn(page, { rows: 3, cols: 4 });
  await page.mouse.move(down.x, down.y, { steps: 6 });
  await expect(factShown(page)).toHaveText('3 × 4 = 12');
  await expect(page.getByTestId('playground-words')).toHaveText('3 rows of 4');
  const left = await pegOn(page, { rows: 3, cols: 3 });
  await page.mouse.move(left.x, left.y, { steps: 6 });
  await expect(factShown(page)).toHaveText('3 × 3 = 9');
  await page.mouse.up();
  await expect(factShown(page)).toHaveText('3 × 3 = 9');
  await expect(board).toHaveAttribute('aria-label', '3 rows of 3 dots, 9 in all');

  // --- a touch drag through a CDP session: from the corner down one row and left one dot (3 × 3 > 4 × 3 > 4 × 2) ---
  await page.evaluate(() => {
    const seen = { cancels: 0, scrolls: 0, touches: 0 };
    (window as unknown as { touchSeen: typeof seen }).touchSeen = seen;
    window.addEventListener('pointercancel', () => (seen.cancels += 1), true);
    window.addEventListener('scroll', () => (seen.scrolls += 1), true);
    window.addEventListener('pointerdown', (event) => (seen.touches += event.pointerType === 'touch' ? 1 : 0), true);
  });
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at.x, y: at.y, id: 1 }] : [] });
  const start = await pegOn(page, { rows: 3, cols: 3 });
  await touch('touchStart', start);
  const touchedDown = await pegOn(page, { rows: 4, cols: 3 });
  for (let step = 1; step <= 6; step += 1) await touch('touchMove', { x: start.x + ((touchedDown.x - start.x) * step) / 6, y: start.y + ((touchedDown.y - start.y) * step) / 6 });
  await expect(factShown(page)).toHaveText('4 × 3 = 12');
  const touchedLeft = await pegOn(page, { rows: 4, cols: 2 });
  for (let step = 1; step <= 6; step += 1) await touch('touchMove', { x: touchedDown.x + ((touchedLeft.x - touchedDown.x) * step) / 6, y: touchedDown.y + ((touchedLeft.y - touchedDown.y) * step) / 6 });
  await expect(factShown(page)).toHaveText('4 × 2 = 8');
  await touch('touchEnd');
  await expect(factShown(page)).toHaveText('4 × 2 = 8');
  const seen = await page.evaluate(() => ({
    ...(window as unknown as { touchSeen: { cancels: number; scrolls: number; touches: number } }).touchSeen,
    scrollY: window.scrollY,
    dialogTop: document.querySelector('dialog')!.scrollTop,
    changes: (window as unknown as { boardChanges: { added: number; removed: number } }).boardChanges,
    nodes: document.querySelector('dialog svg[role="img"]')!.querySelectorAll('*').length,
    touchAction: getComputedStyle(document.querySelector('dialog svg[role="img"]')!).touchAction,
  }));
  expect(seen.touches, 'the page met touch pointers').toBeGreaterThan(0);
  expect(seen.cancels, 'no pointercancel').toBe(0);
  expect(seen.scrolls, 'nothing scrolled').toBe(0);
  expect(seen.scrollY).toBe(0);
  expect(seen.dialogTop).toBe(0);
  expect(seen.touchAction).toBe('none');
  expect(seen.changes, 'no node added to or taken from the board by the drags').toEqual({ added: 0, removed: 0 });
  expect(seen.nodes).toBe(nodes);
  await shot(page, 'playground-dragged');

  // --- Escape closes it and the button has the focus again ---
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(visualize).toBeFocused();
  // the feedback is as it was
  await expect(page.getByRole('status').filter({ hasText: 'Not quite yet' })).toBeVisible();
  await expect(next).toBeVisible();

  // --- again at 360x740 ---
  await page.setViewportSize({ width: 360, height: 740 });
  for (const button of [visualize, practice, next]) {
    const where = (await button.boundingBox())!;
    expect(where.x).toBeGreaterThanOrEqual(0);
    expect(where.x + where.width).toBeLessThanOrEqual(360);
  }
  const small = await opened(page);
  await fitsTheWindow(page, small, { width: 360, height: 740 });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(visualize).toBeFocused();

  expect(pageErrors).toEqual([]);
});

test('with less motion the playground has no transition or animation longer than 1 ms and no transition delay', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await aWrongTwoByFour(page);
  const dialog = await opened(page);

  const worst = await dialog.evaluate((root) => {
    const seconds = (list: string): number[] => list.split(',').map((one) => (one.trim().endsWith('ms') ? parseFloat(one) / 1000 : parseFloat(one)));
    const found: string[] = [];
    let longest = 0;
    for (const el of [root, ...root.querySelectorAll('*')]) {
      for (const pseudo of [null, '::before', '::after']) {
        const style = getComputedStyle(el, pseudo);
        const where = `${el.tagName.toLowerCase()}${pseudo ?? ''}${el.getAttribute('data-peg') !== null ? '[peg]' : ''}`;
        for (const value of [style.transitionDuration, style.animationDuration]) {
          for (const s of seconds(value || '0s')) longest = Math.max(longest, s * 1000);
        }
        for (const s of seconds(style.transitionDelay || '0s')) if (s !== 0) found.push(`${where} transition-delay ${s}s`);
      }
    }
    return { longest, delays: [...new Set(found)] };
  });
  expect(worst.longest, 'the longest transition or animation, in ms').toBeLessThanOrEqual(1);
  expect(worst.delays, 'no transition delay').toEqual([]);

  expect(pageErrors).toEqual([]);
});

/** The rulers, the gutter and the outline's name measured on the screen against the pegs of the same board (mw-g2cslw4.93). */
async function rulersMeasured(board: Locator) {
  return board.evaluate((svg) => {
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2 };
    };
    const edge = box(svg);
    const text = (el: Element) => (el.textContent ?? '').trim();
    const top = [...svg.querySelectorAll('[data-ruler="top"]')].map((el) => ({ n: Number(text(el)), box: box(el), peg: box(svg.querySelector(`[data-peg][data-row="1"][data-col="${text(el)}"]`) ?? el) }));
    const rows = [...svg.querySelectorAll('[data-ruler="left"]')].map((el) => ({ n: Number(text(el)), box: box(el), peg: box(svg.querySelector(`[data-peg][data-col="1"][data-row="${text(el)}"]`) ?? el) }));
    const gutter = [...svg.querySelectorAll('[data-gutter]')].map((el) => ({ n: text(el), on: el.getAttribute('data-on'), box: box(el) }));
    const name = svg.querySelector('[data-outline-name]');
    // the outline's name is drawn above every peg when no peg comes after it in the document, and it has a halo (a stroke painted first) to be read over a lit one
    const pegs = [...svg.querySelectorAll('[data-peg]')];
    const nameStyle = name ? getComputedStyle(name) : null;
    const nameInfo = name
      ? {
          text: text(name),
          visible: name.getAttribute('visibility'),
          box: box(name),
          pegsAfterIt: pegs.filter((peg) => (name.compareDocumentPosition(peg) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0).length,
          stroke: nameStyle!.stroke,
          paintOrder: nameStyle!.paintOrder,
        }
      : null;
    const grip = svg.querySelector('[data-grip]');
    return { edge, top, rows, gutter, name: nameInfo, grip: grip ? box(grip) : null, held: svg.getAttribute('data-held') };
  });
}

test('the rulers sit over their pegs and nothing of the board is cut by its edge, at 390x844, 360x740 and 412x892', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await aWrongTwoByFour(page);

  for (const size of [{ width: 390, height: 844 }, { width: 360, height: 740 }, { width: 412, height: 892 }]) {
    await page.setViewportSize(size);
    const dialog = await opened(page);
    const board = dialog.getByRole('img').first();

    // a drag from 2 × 4 to the 12 × 12 corner shows the widest numbers and, the picture being another fact, the outline of where he started
    const corner = await pegOn(page, { rows: 2, cols: 4 });
    await page.mouse.move(corner.x, corner.y);
    await page.mouse.down();
    const far = await pegOn(page, { rows: 12, cols: 12 });
    await page.mouse.move(far.x, far.y, { steps: 10 });
    await expect(factShown(page)).toHaveText('12 × 12 = 144');
    const where = `at ${size.width}x${size.height}`;
    // the grip is whole inside the board's edge at 12 × 12 while he holds it (it is larger then) and once he lets go (mw-g2cslw4.94)
    await expect(board).toHaveAttribute('data-held', 'true');
    // the grip glides to its peg in the instant duration, so each is read once it has arrived
    const inside = async (sides: 'bottom' | 'right') => {
      const m = await rulersMeasured(board);
      return m.edge[sides] - m.grip![sides];
    };
    await expect.poll(() => inside('bottom'), { message: `the held grip inside the board's bottom edge ${where}` }).toBeGreaterThanOrEqual(0.5);
    await expect.poll(() => inside('right'), { message: `the held grip inside the board's right edge ${where}` }).toBeGreaterThanOrEqual(0.5);
    await page.mouse.up();
    await expect(board).toHaveAttribute('data-held', 'false');
    if (size.width === 390) await shot(page, 'playground-rulers');

    await expect.poll(() => inside('bottom'), { message: `the grip at rest inside the board's bottom edge ${where}` }).toBeGreaterThanOrEqual(0.5);
    await expect.poll(() => inside('right'), { message: `the grip at rest inside the board's right edge ${where}` }).toBeGreaterThanOrEqual(0.5);
    const m = await rulersMeasured(board);
    for (const { n, box, peg } of m.top.filter((one) => one.n >= 1)) {
      expect(Math.abs(box.cx - peg.cx), `top ruler ${n} is over column ${n} ${where}`).toBeLessThanOrEqual(2);
    }
    for (const { n, box, peg } of m.rows.filter((one) => one.n >= 1)) {
      expect(Math.abs(box.cy - peg.cy), `left ruler ${n} is level with row ${n} ${where}`).toBeLessThanOrEqual(2);
    }
    for (const { n, box } of [...m.top, ...m.rows]) {
      expect(box.left, `ruler ${n} inside the board's left edge ${where}`).toBeGreaterThanOrEqual(m.edge.left - 0.5);
      expect(box.right, `ruler ${n} inside the board's right edge ${where}`).toBeLessThanOrEqual(m.edge.right + 0.5);
      expect(box.top, `ruler ${n} inside the board's top edge ${where}`).toBeGreaterThanOrEqual(m.edge.top - 0.5);
    }
    // each ruler digit is read whole: the left ruler's 10, 11 and 12 are as wide as two digits
    const wide = m.rows.find((one) => one.n === 12)!;
    const narrow = m.rows.find((one) => one.n === 2)!;
    expect(wide.box.right - wide.box.left, `left ruler 12 is two digits wide ${where}`).toBeGreaterThan((narrow.box.right - narrow.box.left) * 1.5);
    for (const { n, box, on } of m.gutter.filter((one) => one.on === 'true')) {
      expect(box.right, `gutter ${n} inside the board's right edge ${where}`).toBeLessThanOrEqual(m.edge.right + 0.5);
      expect(on).toBe('true');
    }
    expect(m.name?.visible, 'the outline shows its name').toBe('visible');
    expect(m.name!.text).toBe('2 × 4');
    expect(m.name!.box.left, `the outline's name inside the board ${where}`).toBeGreaterThanOrEqual(m.edge.left - 0.5);
    expect(m.name!.box.right, `the outline's name inside the board ${where}`).toBeLessThanOrEqual(m.edge.right + 0.5);
    expect(m.name!.pegsAfterIt, `no peg is drawn over the outline's name ${where}`).toBe(0);
    expect(m.name!.stroke, `the outline's name has a halo to be read over a lit peg ${where}`).not.toBe('none');
    expect(m.name!.paintOrder, `the halo is painted under the letters ${where}`).toMatch(/^stroke/);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  expect(pageErrors).toEqual([]);
});

test('the playground opened from a missed row in Drill on ×4 fits the phone, and the round is as it was after Done (mw-g2cslw4.56)', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await aWrongTwoByFour(page);

  // "Practice the x4 table" lands in Drill on ×4; the row 4 × 2 is answered 9, which is missed, and the banner offers the picture
  await page.getByRole('button', { name: 'Practice the x4 table' }).click();
  const rows = page.getByRole('list', { name: 'Drill the 4 times table' });
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  await rows.getByTestId('row-4 × 2').getByRole('button').click();
  const asked = page.locator('form');
  await expect(asked).toContainText('4 × 2 = ?');
  await byTiles(asked, '9');
  await asked.getByRole('button', { name: 'Check' }).click();
  const note = page.getByTestId('drill-note');
  await expect(note).toContainText('4 × 2 is missed');
  const visualize = page.getByRole('button', { name: 'Visualize it' });
  await expect(visualize).toBeVisible();
  const where = (await visualize.boundingBox())!;
  expect(where.x).toBeGreaterThanOrEqual(0);
  expect(where.x + where.width).toBeLessThanOrEqual(390);
  const before = await rows.innerText();

  // opened: 4 × 2 is 4 rows of 2, inside the window with nothing to scroll, at 390x844 and at 360x740
  await visualize.click();
  const dialog = page.getByRole('dialog', { name: /Playground: 4 × 2/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-arrival', 'done');
  await expect(factShown(page)).toHaveText('4 × 2 = 8');
  await fitsTheWindow(page, dialog, { width: 390, height: 844 });
  await shot(page, 'playground-drill');
  await page.setViewportSize({ width: 360, height: 740 });
  await fitsTheWindow(page, dialog, { width: 360, height: 740 });
  await page.setViewportSize({ width: 390, height: 844 });

  // Done: the round is as it was, the banner and its button are still there, and no row has taken a product
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(visualize).toBeFocused();
  await expect(note).toContainText('4 × 2 is missed');
  expect(await rows.innerText()).toBe(before);
  expect(pageErrors).toEqual([]);
});

test('"Playground" sits in the heading row of the Times tables list, opens 2 × 5 with ×1, ×2 and ×5 open, and Done comes back (mw-g2cslw4.58)', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  // the grown-up has opened ×1, ×2 and ×5: no miss and no question lies between the child and the playground
  await page.evaluate(async () => {
    const profileId = await new Promise<string>((resolve, reject) => {
      const open = indexedDB.open('SpellForgeDB');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const all = open.result.transaction('profiles').objectStore('profiles').getAll();
        all.onerror = () => reject(all.error);
        all.onsuccess = () => resolve((all.result[0] as { id: string }).id);
      };
    });
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [1, 2, 5] }));
  });
  await fromHome(page, 'math');
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();
  // with a table open Math's heading carries the focus selector: Times tables asks sets, and "See the tables" on the start card is the way to the list
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  const heading = page.getByRole('heading', { name: 'Times tables' });
  await expect(heading).toBeVisible();
  const door = page.getByRole('button', { name: 'Playground' });
  await expect(door).toBeVisible();

  // the button's middle is inside the heading's row, and the page is the window's height (a strip above the screen would make the Shell's box scroll)
  const heights = await page.evaluate(() => ({ window: window.innerHeight, page: document.documentElement.scrollHeight, body: document.body.scrollHeight }));
  expect(heights).toEqual({ window: 844, page: 844, body: 844 });
  const row = (await heading.locator('xpath=..').boundingBox())!;
  const button = (await door.boundingBox())!;
  const middle = button.y + button.height / 2;
  expect(middle).toBeGreaterThanOrEqual(row.y);
  expect(middle).toBeLessThanOrEqual(row.y + row.height);
  expect(button.x).toBeGreaterThanOrEqual(0);
  expect(button.x + button.width).toBeLessThanOrEqual(390);
  await shot(page, 'times-tables-playground-door');

  // it opens 2 rows of the newest open table, inside the window; Done shows the list again
  await door.click();
  const dialog = page.getByRole('dialog', { name: /Playground: 2 × 5/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-arrival', 'done');
  await expect(factShown(page)).toHaveText('2 × 5 = 10');
  await fitsTheWindow(page, dialog, { width: 390, height: 844 });
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Times tables' })).toBeVisible();
  await expect(door).toBeFocused();
  expect(pageErrors).toEqual([]);
});

test('"Find it in the x4 table" from a wrong 2 × 4 in Math lands on The 4 times table with the row 4 × 2 lit and inside the window (mw-g2cslw4.57)', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await aWrongTwoByFour(page);

  await page.getByRole('button', { name: 'Visualize it' }).click();
  const dialog = page.getByRole('dialog', { name: /Playground: 2 × 4/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-arrival', 'done');
  const find = dialog.getByRole('button', { name: 'Find it in the x4 table' });
  await expect(find).toBeVisible();
  await fitsTheWindow(page, dialog, { width: 390, height: 844 });
  await find.click();

  // Learn on ×4: all 13 rows, the one row 4 × 2 lit; the Shell's box scrolls smoothly, so the row is measured once it has stopped
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'The 4 times table' })).toBeVisible();
  const rows = page.getByRole('list', { name: 'The 4 times table' });
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  const lit = rows.locator('li[data-lit="true"]');
  await expect(lit).toHaveCount(1);
  await expect(lit).toContainText('4 × 2');
  let last = -1;
  await expect
    .poll(async () => {
      const top = (await lit.boundingBox())!.y;
      const still = top === last;
      last = top;
      return still;
    })
    .toBe(true);
  const box = (await lit.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await shot(page, 'playground-lookup');
  expect(pageErrors).toEqual([]);
});

/** The settings presets the fact line is measured in, and what each puts in --sf-letter-spacing. */
const PRESET_SPACING = { 'High Visibility': '0.15em', 'Dyslexia Friendly': '0.1em' };

/** A new child with ×1, ×2 and ×4 open, in a preset of Settings when one is named, on the Times tables list: its "Playground" button opens 2 × 4. */
async function onTheTablesList(page: Page, preset?: keyof typeof PRESET_SPACING): Promise<Locator> {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await page.evaluate(async () => {
    const profileId = await new Promise<string>((resolve, reject) => {
      const open = indexedDB.open('SpellForgeDB');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const all = open.result.transaction('profiles').objectStore('profiles').getAll();
        all.onerror = () => reject(all.error);
        all.onsuccess = () => resolve((all.result[0] as { id: string }).id);
      };
    });
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [1, 2, 4] }));
  });
  if (preset) {
    await fromHome(page, 'settings');
    await page.getByRole('button', { name: new RegExp(preset) }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--sf-letter-spacing'))).toBe(PRESET_SPACING[preset]);
    await page.getByRole('button', { name: 'Go back' }).click();
  }
  await fromHome(page, 'math');
  await page.getByRole('button', { name: 'Times tables', exact: true }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  return page.getByRole('button', { name: 'Playground' });
}

/** The fact line, its words' left and right, and the board's top, all from the top of the dialog's content (however far it is scrolled). */
async function factLine(dialog: Locator) {
  return dialog.evaluate((el) => {
    const line = el.querySelector('[data-testid="playground-fact"]')!;
    const words = document.createRange();
    words.selectNodeContents(line);
    const parts = [...words.getClientRects()];
    const box = line.getBoundingClientRect();
    return {
      height: box.height,
      top: box.top + el.scrollTop,
      size: getComputedStyle(line).fontSize,
      left: Math.min(...parts.map((part) => part.left)),
      right: Math.max(...parts.map((part) => part.right)),
      board: el.querySelector('svg[role="img"]')!.getBoundingClientRect().top + el.scrollTop,
    };
  });
}

for (const preset of [undefined, 'High Visibility', 'Dyslexia Friendly'] as const) {
  test(`the fact is one line that moves nothing from 2 × 4 to 12 × 12, at 320, 360, 390 and 412 wide in ${preset ?? 'the default'} settings (mw-r3lxnc9.93)`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    const door = await onTheTablesList(page, preset);

    for (const size of [{ width: 360, height: 740 }, { width: 320, height: 740 }, { width: 390, height: 844 }, { width: 412, height: 892 }]) {
      await page.setViewportSize(size);
      await door.click();
      const dialog = page.getByRole('dialog', { name: /Playground: 2 × 4/ });
      await expect(dialog).toHaveAttribute('data-arrival', 'done');
      await expect(factShown(page)).toHaveText('2 × 4 = 8');
      const small = await factLine(dialog);

      for (let n = 2; n < 12; n += 1) await dialog.getByRole('button', { name: 'One more row', exact: true }).click();
      for (let n = 4; n < 12; n += 1) await dialog.getByRole('button', { name: 'One more in each row' }).click();
      await expect(factShown(page)).toHaveText('12 × 12 = 144');
      const big = await factLine(dialog);

      const where = `at ${size.width}x${size.height}`;
      expect(big.height, `the fact line's height at 12 × 12 ${where}`).toBe(small.height);
      expect(small.height, `the fact line has not grown ${where}`).toBeLessThanOrEqual(48);
      expect(big.top, `the fact line's top at 12 × 12 ${where}`).toBe(small.top);
      expect(big.size, `one type size for every fact ${where}`).toBe(small.size);
      expect(big.board, `the board's top at 12 × 12 ${where}`).toBe(small.board);
      for (const line of [small, big]) {
        expect(line.left, `the fact's left ${where}`).toBeGreaterThanOrEqual(0);
        expect(line.right, `the fact's right ${where}`).toBeLessThanOrEqual(size.width);
      }
      if (size.width === 320) await shot(page, `playground-fact-320${preset ? `-${preset.toLowerCase().replace(' ', '-')}` : ''}`);

      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    expect(pageErrors).toEqual([]);
  });
}

/** Every sentence the line under the fact can say: each fact from 0 × 0 to 12 × 12, turned and not. */
const EVERY_SENTENCE = [
  ...new Set(
    Array.from({ length: MAX_SIDE + 1 }, (_, rows) => rows).flatMap((rows) =>
      Array.from({ length: MAX_SIDE + 1 }, (_, cols) => cols).flatMap((cols) => [false, true].map((turned) => pictureWords({ rows, cols }, { turned }))),
    ),
  ),
];

/** The sentences that would move the board from where it is now, each put in the line's own place and type. It leaves the line rewritten: close the playground after it. */
async function sentencesThatMoveTheBoard(dialog: Locator, sentences: readonly string[]): Promise<string[]> {
  return dialog.evaluate((el, all) => {
    const line = el.querySelector('[data-testid="playground-words"]')!;
    const top = () => el.querySelector('svg[role="img"]')!.getBoundingClientRect().top + el.scrollTop;
    const was = top();
    return all.filter((sentence) => {
      line.textContent = sentence;
      return top() !== was;
    });
  }, sentences);
}

for (const preset of [undefined, 'High Visibility', 'Dyslexia Friendly'] as const) {
  test(`emptying a row moves nothing, at 320, 360, 390 and 412 wide in ${preset ?? 'the default'} settings (mw-r3lxnc9.102)`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    const door = await onTheTablesList(page, preset);

    for (const size of [{ width: 360, height: 740 }, { width: 320, height: 740 }, { width: 390, height: 844 }, { width: 412, height: 892 }]) {
      await page.setViewportSize(size);
      await door.click();
      const dialog = page.getByRole('dialog', { name: /Playground: 2 × 4/ });
      await expect(dialog).toHaveAttribute('data-arrival', 'done');
      await expect(factShown(page)).toHaveText('2 × 4 = 8');
      const full = (await factLine(dialog)).board;
      const where = `at ${size.width}x${size.height}`;

      for (let n = 4; n > 0; n -= 1) await dialog.getByRole('button', { name: 'One fewer in each row' }).click();
      await expect(factShown(page)).toHaveText('2 × 0 = 0');
      expect((await factLine(dialog)).board, `the board's top at 2 × 0 ${where}`).toBe(full);

      for (let n = 0; n < 4; n += 1) await dialog.getByRole('button', { name: 'One more in each row' }).click();
      for (let n = 2; n > 0; n -= 1) await dialog.getByRole('button', { name: 'One row fewer' }).click();
      await expect(factShown(page)).toHaveText('0 × 4 = 0');
      expect((await factLine(dialog)).board, `the board's top at 0 × 4 ${where}`).toBe(full);

      expect(await sentencesThatMoveTheBoard(dialog, EVERY_SENTENCE), `no sentence moves the board ${where}`).toEqual([]);

      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    expect(pageErrors).toEqual([]);
  });
}

/** What is on the screen at the middle of 'Done', just under it, and where 'Done' and the controls above it are. Nothing is scrolled to read it. */
async function footOfThePlayground(dialog: Locator) {
  return dialog.evaluate((el) => {
    const done = [...el.querySelectorAll('button')].find((button) => button.textContent === 'Done')!;
    const box = done.getBoundingClientRect();
    const middle = box.left + box.width / 2;
    const above = [...el.querySelectorAll('button')].filter((button) => button.textContent === 'Turn it' || button.closest('[role="group"]') !== null);
    const under = document.elementFromPoint(middle, box.bottom + 4);
    return {
      done: { x: middle, y: box.top + box.height / 2, top: box.top, bottom: box.bottom },
      onTop: document.elementFromPoint(middle, box.top + box.height / 2) === done,
      showsThroughUnder: under?.closest('button, svg, p, [role="group"]') != null,
      above: above.map((button) => ({ name: button.getAttribute('aria-label') ?? button.textContent ?? '', bottom: button.getBoundingClientRect().bottom })),
      window: window.innerHeight,
    };
  });
}

for (const preset of ['High Visibility', 'Dyslexia Friendly'] as const) {
  test(`'Done' is in a small phone's window on opening, in ${preset} settings (mw-r3lxnc9.103)`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    const door = await onTheTablesList(page, preset);

    for (const size of [{ width: 360, height: 740 }, { width: 320, height: 740 }, { width: 390, height: 844 }]) {
      const where = `at ${size.width}x${size.height}`;
      await page.setViewportSize(size);
      await door.click();
      const dialog = page.getByRole('dialog', { name: /Playground: 2 × 4/ });
      await expect(dialog).toHaveAttribute('data-arrival', 'done');

      const opening = await footOfThePlayground(dialog);
      expect(opening.window).toBe(size.height);
      expect(opening.done.top, `'Done' is inside the window's top ${where}`).toBeGreaterThanOrEqual(0);
      expect(opening.done.bottom, `'Done' is inside the window's bottom ${where}`).toBeLessThanOrEqual(size.height);
      expect(opening.onTop, `nothing lies over 'Done' ${where}`).toBe(true);
      expect(opening.showsThroughUnder, `nothing shows under 'Done' ${where}`).toBe(false);
      if (size.width === 320) await shot(page, `playground-done-320-${preset.toLowerCase().replace(' ', '-')}`);

      // scrolled to the end, the controls above 'Done' are clear of it
      await dialog.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
      const end = await footOfThePlayground(dialog);
      expect(end.above.map((one) => one.name), 'Turn it and the four steppers').toHaveLength(5);
      for (const one of end.above) expect(one.bottom, `${one.name} is clear above 'Done' ${where}`).toBeLessThanOrEqual(end.done.top);

      // the focus moved to a control behind 'Done' brings it clear
      await dialog.evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
      await dialog.getByRole('button', { name: 'Turn it' }).evaluate((button) => button.focus());
      const focused = await footOfThePlayground(dialog);
      expect(focused.above.find((one) => one.name === 'Turn it')!.bottom, `'Turn it' with the focus is clear above 'Done' ${where}`).toBeLessThanOrEqual(focused.done.top + 0.5); // a scroll rests on whole pixels

      // a finger on 'Done' as it lies on opening: no locator, which would scroll to it first
      await dialog.evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
      const { done } = await footOfThePlayground(dialog);
      await page.touchscreen.tap(done.x, done.y);
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    expect(pageErrors).toEqual([]);
  });
}
