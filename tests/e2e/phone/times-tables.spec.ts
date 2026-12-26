// tests/e2e/phone/times-tables.spec.ts: the Times tables screen at a phone's 390x844, in a real browser, on the built app (the config's preview, the phone project).
// A new child opens Math from Home, taps Times tables (the button above Math's own screen) and sees the list x0 to x12: x1 solid, x2 and x3 learning (what a
// grown-up's tick and a child's tries put on the phone, written to localStorage the way the Maths keep writes them), the rest locked with their reason. The
// chips change the list, Learn on x3 opens on one card and its whole table, 13 rows with their products, is a tap away, and each screen sits inside the window with nothing to scroll sideways and a shot kept.
//
// Run: npx playwright test tests/e2e/phone/times-tables.spec.ts --project=phone (it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

async function fitsThePhone(page: Page): Promise<void> {
  const widths = await page.evaluate(() => ({
    window: window.innerWidth,
    page: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(widths.window).toBe(390);
  expect(widths.page).toBeLessThanOrEqual(widths.window);
  expect(widths.body).toBeLessThanOrEqual(widths.window);
}

/**
 * The page (html, body) is the window's height, and the focus selector sits in the heading's row, not in a strip above the screen, and the row is one line high: the heading and the
 * selector's two buttons share one band, a tap target tall. Math's first question is a random one and a tall one (a number pad, a voice bar) scrolls inside the Shell's scroll box,
 * so that box having nothing to scroll is not the claim.
 */
async function selectorIsInTheHeadingRow(page: Page, width = 390): Promise<void> {
  const heights = await page.evaluate(() => ({ window: window.innerHeight, page: document.documentElement.scrollHeight, body: document.body.scrollHeight }));
  expect(heights.page).toBe(heights.window);
  expect(heights.body).toBe(heights.window);
  const heading = (await page.getByRole('heading', { name: 'Math' }).boundingBox())!;
  const group = (await page.getByRole('group', { name: 'Math asks' }).boundingBox())!;
  const buttons = await page.getByRole('group', { name: 'Math asks' }).getByRole('button').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  const middle = group.y + group.height / 2;
  expect(middle).toBeGreaterThanOrEqual(heading.y);
  expect(middle).toBeLessThanOrEqual(heading.y + heading.height);
  // one line: the two buttons start at one height, and the row is no taller than a tap target and a little
  expect(buttons).toHaveLength(2);
  expect(Math.abs(buttons[0] - buttons[1])).toBeLessThanOrEqual(1);
  expect(group.height).toBeLessThanOrEqual(64);
  // inside the page's own padding (16px each side), not over its edge
  expect(group.x + group.width).toBeLessThanOrEqual(width - 16);
  // and each button's words on one line
  const lines = await page.getByRole('group', { name: 'Math asks' }).getByRole('button').evaluateAll((els) =>
    els.map((el) => {
      const words = document.createRange();
      words.selectNodeContents(el);
      return new Set([...words.getClientRects()].map((rect) => Math.round(rect.top))).size;
    }),
  );
  expect(lines).toEqual([1, 1]);
}

/** A table's strip is inside its row's box and one line high: every cell and the end marks sit in one band, a cell tall. */
async function stripFitsItsRow(page: Page, testId: string): Promise<void> {
  const row = await page.getByTestId(testId).boundingBox();
  const strip = await page.getByTestId(testId).getByTestId('table-strip').boundingBox();
  const cells = await page.getByTestId(testId).locator('[data-row]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(row).not.toBeNull();
  expect(strip).not.toBeNull();
  if (!row || !strip) return;
  expect(strip.x).toBeGreaterThanOrEqual(row.x);
  expect(strip.y).toBeGreaterThanOrEqual(row.y);
  expect(strip.x + strip.width).toBeLessThanOrEqual(row.x + row.width);
  expect(strip.y + strip.height).toBeLessThanOrEqual(row.y + row.height);
  // one line: not taller than a cell and its line, and every one of the 13 cells starts at the same height
  expect(strip.height).toBeLessThanOrEqual(24);
  expect(cells).toHaveLength(13);
  expect(Math.max(...cells) - Math.min(...cells)).toBeLessThanOrEqual(1);
}

/** Keeps what a grown-up's ticks (×1, ×2, ×3) and the child's tries (×1 solid) leave on the phone, where the Maths keep puts them. */
async function keepTheTables(page: Page): Promise<void> {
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
    // x2 has a part-filled strip: rows 0 to 3 known and held, one nearly, one to look at, the rest new; x3 has none (a keep from before the path)
    const tablePath = {
      '2': { rows: { '0': 'known', '1': 'known', '2': 'known', '3': 'known', '4': 'nearly', '5': 'missed' }, held: [[0, 3]] },
    };
    const keep = { placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': Array.from({ length: 12 }, () => true), '2': [true, true] }, tablePath };
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(keep));
  });
}

test('the Times tables screen: the list, its chips, a lock with its reason and Learn, at 390x844', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);

  // --- A new child is welcomed, then Home; what the grown-up ticked is kept on the phone ---
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await keepTheTables(page);

  // --- The way in: Home, Math, and the Times tables button above Math ---
  await fromHome(page, 'math');
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Times tables' })).toBeVisible();
  await expect(page.getByText('One moment...')).toBeHidden();
  // Math's own screen with the focus selector in the heading's row (a table is open): All math is pressed, and the page is the window's height
  await expect(page.getByRole('button', { name: 'All math' })).toHaveAttribute('aria-pressed', 'true');
  await selectorIsInTheHeadingRow(page);
  // the focus on: the start card stands, and "See the tables" is the way to the list
  await page.getByRole('button', { name: 'Times tables' }).click();
  await expect(page.getByText('10 questions')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Times tables' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Solid and frontier' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Tables you know, and the ones you are learning.')).toBeVisible();
  await selectorIsInTheHeadingRow(page);
  await fitsThePhone(page);
  await shot(page, 'times-tables-set-start');
  await page.getByRole('button', { name: 'See the tables' }).click();
  await expect(page.getByRole('heading', { name: 'Times tables' })).toBeVisible();

  // --- The list: 13 tables, x1 solid, x2 and x3 learning, the rest locked with the reason ---
  const list = page.getByRole('list', { name: 'Times tables' });
  await expect(list.getByRole('listitem')).toHaveCount(13);
  await expect(page.getByTestId('table-1')).toContainText('Solid');
  await expect(page.getByTestId('table-2')).toContainText('Learning');
  // the words under Learning: what he knows and the steps left to solid (2 rights of the node's 4 of 5 leave 2 more right in Math)
  await expect(page.getByTestId('table-2').getByTestId('table-words')).toHaveText('You know 4 of 13. 2 more right in Math.');
  await expect(page.getByTestId('strip-key')).toContainText('Look again');
  await stripFitsItsRow(page, 'table-2');
  await stripFitsItsRow(page, 'table-3');
  await expect(page.getByTestId('table-3').getByTestId('table-strip').locator('[data-state="new"]')).toHaveCount(13);
  await expect(page.getByTestId('table-2').getByTestId('table-strip').locator('[data-state="known"]')).toHaveCount(4);
  await expect(page.getByTestId('table-3')).toContainText('Learning');
  await expect(page.getByTestId('table-4')).toContainText('Locked');
  await expect(page.getByTestId('table-4')).toContainText('Opens when x3 is solid');
  await expect(page.getByTestId('table-4').getByRole('button')).toHaveCount(0);
  await fitsThePhone(page);
  await shot(page, 'times-tables-list');
  // the Shell scrolls the list in a box of its own, so a second shot is taken with x2 and its part-filled strip in view
  await page.getByTestId('table-3').scrollIntoViewIfNeeded();
  await shot(page, 'times-tables-list-strip');

  // --- The chips change the list ---
  await page.getByRole('button', { name: 'Solid only' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Any' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(13);
  await expect(page.getByTestId('table-4')).toContainText('Not yet');
  await page.getByRole('button', { name: 'Solid and frontier' }).click();
  await expect(page.getByTestId('table-4')).toContainText('Locked');

  // --- Learn on x3: one card (learn-cards.spec.ts walks them), and the whole table a tap away: 13 rows with their products ---
  await page.getByRole('button', { name: 'Learn the ×3 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 3 times table' })).toBeVisible();
  await expect(page.getByTestId('learn-fact')).toHaveText('3 × 2 = 6'); // ×1 is solid here, so 3 × 1 is taken as known
  await page.getByRole('button', { name: 'See the whole table' }).click();
  const rows = page.getByRole('list', { name: 'The 3 times table' }).getByRole('listitem');
  await expect(rows).toHaveCount(13);
  await expect(rows.nth(0)).toContainText('3 × 0');
  await expect(rows.nth(7)).toContainText('3 × 7');
  await expect(rows.nth(7)).toContainText('21');
  await expect(rows.nth(12)).toContainText('36');
  await fitsThePhone(page);
  await shot(page, 'times-tables-learn');

  // --- Back is the list again, and back again is Math ---
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('list', { name: 'Times tables' }).getByRole('listitem')).toHaveCount(13);

  // --- Drill on x3: one row right, one missed, each plain on its row; a tap on the missed row says why it stays shut (mw-g2cslw4.21) ---
  await page.getByRole('button', { name: 'Drill the ×3 table' }).click();
  const drillRows = page.getByRole('list', { name: 'Drill the 3 times table' });
  const answerRow = async (label: string, digits: string): Promise<void> => {
    await drillRows.getByTestId(`row-${label}`).getByRole('button').click();
    const form = page.locator('form', { has: page.getByTestId('answer-zone') });
    for (const digit of digits) await form.getByRole('button', { name: digit, exact: true }).click();
    await form.getByRole('button', { name: 'Check' }).click();
  };
  await answerRow('3 × 3', '9');
  await answerRow('3 × 2', '5');
  await expect(drillRows.getByTestId('row-3 × 3')).toContainText('= 9');
  await expect(drillRows.getByTestId('row-3 × 2')).toContainText('Missed');
  await expect(drillRows.getByTestId('row-3 × 5')).toContainText('= ?');
  await expect(page.getByTestId('drill-note')).toContainText('3 × 2');
  // aria-disabled: Playwright waits for such a button, a finger does not
  await drillRows.getByTestId('row-3 × 2').getByRole('button').click({ force: true });
  await expect(page.getByTestId('drill-note')).toContainText('stays closed');
  await fitsThePhone(page);
  await shot(page, 'times-tables-drill');

  expect(pageErrors).toEqual([]);
});

/** The page (html, body) is the window's height: nothing the aimed round draws makes the page scroll (the Shell's own box scrolls inside it). */
async function pageIsTheWindowHeight(page: Page): Promise<void> {
  const heights = await page.evaluate(() => ({ window: window.innerHeight, page: document.documentElement.scrollHeight, body: document.body.scrollHeight }));
  expect(heights.page).toBe(heights.window);
  expect(heights.body).toBe(heights.window);
}

/** ×1 to ×3 solid and ×4 open with one right to go (three rights and a miss: 4 of 5 is one right away), where the Maths keep puts them. */
async function keepTheAimedTables(page: Page): Promise<void> {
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
    const solid = Array.from({ length: 5 }, () => true);
    const keep = { placement: null, tries: {}, tables: [1, 2, 3, 4], tableTries: { '1': solid, '2': solid, '3': solid, '4': [true, true, true, false] } };
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(keep));
  });
}

test('Make ×4 solid: the aimed round and its solid ending, at 390x844', async ({ page }) => {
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
  await keepTheAimedTables(page);

  // --- The list: a quiet "Make ×4 solid" on the open table that is not solid, and on no solid one ---
  await fromHome(page, 'math');
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  await expect(page.getByTestId('table-4').getByRole('button', { name: 'Make ×4 solid' })).toBeVisible();
  await expect(page.getByTestId('table-3').getByRole('button', { name: /^Make/ })).toHaveCount(0);
  await page.getByTestId('table-4').getByRole('button', { name: 'Make ×4 solid' }).click();

  // --- The aimed round: the heading names the table, the promise is shown, three of the four steps are filled ---
  await expect(page.getByRole('heading', { name: 'Make ×4 solid' })).toBeVisible();
  await expect(page.getByTestId('solid-promise')).toHaveText('5 questions. 4 right makes ×4 solid.');
  await expect(page.getByTestId('solid-marks').getByTestId('solid-mark')).toHaveCount(4);
  await expect(page.getByTestId('solid-marks').locator('[data-filled="true"]')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
  await fitsThePhone(page);
  await pageIsTheWindowHeight(page);
  // a tall question (number pad, voice bar) scrolls inside the Shell's box: the shot is of its top, where the heading, the steps and the promise are
  await page.locator('[data-scroll-box]').evaluate((box) => void (box.scrollTop = 0));
  await expect(page.getByTestId('solid-marks')).toBeInViewport();
  await shot(page, 'times-tables-aimed-round');

  // --- One right answer, however the question is put (typed, heard, seen or done with the tiles), makes it solid ---
  const seen = (await page.locator('svg[role="img"][aria-label*="="]').count()) > 0;
  const problem = seen
    ? ((await page.locator('svg[role="img"][aria-label*="="]').getAttribute('aria-label')) ?? '')
    : (await page.locator('p.text-2xl.font-bold').first().innerText()).trim();
  const [a, b] = (problem.match(/\d+/g) ?? []).map(Number);
  expect(a * b).not.toBeNaN();
  const answer = String(a * b);
  if ((await page.getByTestId('answer-zone').count()) > 0) for (const digit of answer) await page.getByRole('button', { name: digit, exact: true }).click();
  else await page.getByLabel('Your answer').fill(answer);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status')).toContainText('Right.');
  await page.getByRole('button', { name: 'Next' }).click();

  // --- The ending: ×4 is solid, and the steps are all filled ---
  await expect(page.getByTestId('solid-end')).toContainText('×4 is solid!');
  await expect(page.getByTestId('solid-marks').locator('[data-filled="true"]')).toHaveCount(4);
  await fitsThePhone(page);
  await pageIsTheWindowHeight(page);
  await shot(page, 'times-tables-solid-ending');

  expect(pageErrors).toEqual([]);
});

/** ×1 to ×3 solid, and ×3 timed once before: a best of 60 seconds (13 of 13), where the Maths keep and the facts keep put them. */
async function keepTheTimedTables(page: Page): Promise<void> {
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
    const solid = Array.from({ length: 5 }, () => true);
    const keep = { placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': solid, '2': solid, '3': solid } };
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(keep));
    const best = { right: 13, of: 13, ms: 60000, at: 1 };
    localStorage.setItem(`sf-maths-facts:${profileId}`, JSON.stringify({ facts: {}, times: { '3': { best, runs: [best] } } }));
  });
}

/** The question, its tiles and Check are all inside the window (nothing to scroll to), and the page is the window's height. */
async function questionFits(page: Page): Promise<void> {
  const window = page.viewportSize()!;
  for (const target of [page.getByText(/^\d+ × \d+ = \?$/), page.getByRole('button', { name: 'Check' }), page.getByRole('button', { name: '1', exact: true }), page.getByRole('button', { name: ':', exact: true })]) {
    const box = (await target.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(window.height);
    expect(box.x + box.width).toBeLessThanOrEqual(window.width);
  }
  await pageIsTheWindowHeight(page);
}

/** ×1 to ×3 solid, and a mix of what he has shown of the 91 facts (new, look again, know it, fast), where the Maths keep and the facts keep put them. */
async function keepTheFacts(page: Page): Promise<void> {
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
    const solid = Array.from({ length: 5 }, () => true);
    const keep = { placement: null, tries: {}, tables: [1, 2, 3, 7, 8], tableTries: { '1': solid, '2': solid, '3': solid } };
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(keep));
    const review = { step: 1, due: Date.now() + 86400000, lastWhen: Date.now(), lapses: 0, rights: 0 };
    const facts: Record<string, unknown> = {};
    for (let a = 0; a <= 12; a += 1) {
      for (let b = a; b <= 12; b += 1) {
        const kind = (a * 3 + b * 5) % 7;
        if (kind < 2) continue;
        facts[`${a}x${b}`] = kind === 2 ? { last: [false], review } : kind < 5 ? { last: [true], review } : { last: [true, true], review, ms: [1000, 1000], fast: true };
      }
    }
    localStorage.setItem(`sf-maths-facts:${profileId}`, JSON.stringify({ facts, times: {} }));
  });
}

/** The square's box is inside the window's width with nothing to scroll sideways, and every one of its 169 cells is at least 20 px wide (and square, and inside the box). */
async function squareFits(page: Page): Promise<void> {
  // the cells that changed arrive with a pop (a scale), which a measure would catch part way: wait until each has landed
  await page.waitForFunction(() => document.getAnimations().every((animation) => (animation as CSSAnimation).animationName !== 'sf-arrive' || animation.playState === 'finished'));
  await fitsThePhone(page);
  const box = (await page.getByTestId('fact-square').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  const cells = await page.getByTestId('fact-square').locator('[data-cell]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ x, width, height }) => ({ x, width, height })));
  expect(cells).toHaveLength(169);
  for (const cell of cells) {
    expect(cell.width).toBeGreaterThanOrEqual(20);
    expect(cell.height).toBeGreaterThanOrEqual(20);
    expect(cell.x + cell.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
  }
}

test('"All my facts": the square of every fact, its words and the facts to look at, at 390x844', async ({ page }) => {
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
  await keepTheFacts(page);

  // --- The list: the name, "Playground" and "All my facts" share the heading's row, inside the window; the name is on one line and the two go under it together (mw-r3lxnc9.49) ---
  await fromHome(page, 'math');
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  const title = page.getByRole('heading', { name: 'Times tables' });
  const heading = (await title.locator('xpath=..').boundingBox())!;
  expect((await title.boundingBox())!.height, 'the name is on one line').toBeLessThanOrEqual(56);
  const tops: number[] = [];
  for (const name of ['Playground', 'All my facts']) {
    const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
    tops.push(box.y);
    expect(box.height, `${name} is no taller than a tap target`).toBeLessThanOrEqual(56);
    expect(box.y + box.height / 2, name).toBeGreaterThanOrEqual(heading.y);
    expect(box.y + box.height / 2, name).toBeLessThanOrEqual(heading.y + heading.height);
    expect(box.x + box.width, name).toBeLessThanOrEqual(390 - 16);
  }
  expect(tops[0], 'the two doors are side by side').toBe(tops[1]);
  await fitsThePhone(page);
  await pageIsTheWindowHeight(page);

  // --- The square: 13 by 13, no sideways scroll, every cell at least 20 px, the words and the facts to look at ---
  await page.getByRole('button', { name: 'All my facts', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'All my facts' })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Your times facts/ })).toBeVisible();
  await expect(page.getByTestId('square-words')).toContainText(/^You know \d+ of the 91\./);
  await expect(page.getByRole('group', { name: 'Look again' }).getByRole('button')).not.toHaveCount(0);
  await squareFits(page);
  await pageIsTheWindowHeight(page);
  await shot(page, 'times-tables-fact-square');

  // --- Back returns to the list; a fact to look at opens its table in Drill with the row ringed ---
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('list', { name: 'Times tables' })).toBeVisible();
  await page.getByRole('button', { name: 'All my facts', exact: true }).click();
  await page.getByRole('group', { name: 'Look again' }).getByRole('button').first().click();
  await expect(page.getByRole('heading', { name: /^The \d+ times table$/ })).toBeVisible();
  await expect(page.locator('[data-ringed="true"]')).toHaveCount(1);

  expect(pageErrors).toEqual([]);
});

test('A set of 10: the start card, ten questions with their place in the heading, and the end card, at 390x844', async ({ page }) => {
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
  await keepTheAimedTables(page);

  // --- The focus is on: Math opens on the start card, the selector in the heading's row ---
  await fromHome(page, 'math');
  await page.getByRole('button', { name: 'Times tables' }).click();
  await expect(page.getByText('10 questions')).toBeVisible();
  await selectorIsInTheHeadingRow(page);
  // a chip is kept: Frontier only, and the line under the chips says what it means
  await page.getByRole('button', { name: 'Frontier only' }).click();
  await expect(page.getByText('Just the tables you are learning.')).toBeVisible();
  await page.getByRole('button', { name: 'Solid and frontier' }).click();

  // --- A set: the heading carries "1 of 10" and the row is still one line high with the selector ---
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByTestId('set-place')).toHaveText('1 of 10');
  await selectorIsInTheHeadingRow(page);
  await fitsThePhone(page);

  // --- "Not sure" is an answer: ten first askings, each missed one put once more, then the end card ---
  for (let i = 0; i < 40 && (await page.getByTestId('set-end').count()) === 0; i += 1) {
    await page.getByRole('button', { name: 'Not sure' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByTestId('set-end').or(page.getByRole('button', { name: 'Not sure' }))).toBeVisible();
  }
  await expect(page.getByTestId('set-end')).toHaveText('These are hard right now. That is how learning starts.');
  await expect(page.getByRole('img', { name: '0 of 10 right', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '10 more' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
  // the square of his facts is under the line, with the facts of the set arriving: every first asking was a miss, so each is look again
  await expect(page.locator('[data-cell][data-changed="true"]').first()).toBeVisible();
  await squareFits(page);
  await pageIsTheWindowHeight(page);
  await shot(page, 'times-tables-set-end');

  // --- "10 more" starts the next set at once: no start card ---
  await page.getByRole('button', { name: '10 more' }).click();
  await expect(page.getByTestId('set-place')).toHaveText('1 of 10');
  await expect(page.getByText('10 questions')).toBeHidden();

  expect(pageErrors).toEqual([]);
});

test('Time me: the ready card, a question and an end with a best, at 390x844', async ({ page }) => {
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
  await keepTheTimedTables(page);

  // --- The list: his best beside Solid, and a quiet Time me on every solid table (with a table open, Math's selector comes first: Times tables, then See the tables) ---
  await fromHome(page, 'math');
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  await expect(page.getByTestId('table-3')).toContainText('best 60 s');
  await expect(page.getByRole('button', { name: 'Time me' })).toHaveCount(3);
  await page.getByTestId('table-3').getByRole('button', { name: 'Time me' }).click();

  // --- The ready card: nothing is timed yet ---
  await expect(page.getByText('13 questions. Right first, then fast.')).toBeVisible();
  await expect(page.getByText('Your best: 13 of 13 in 60 seconds.')).toBeVisible();
  await fitsThePhone(page);
  await pageIsTheWindowHeight(page);
  await shot(page, 'times-tables-time-me-ready');

  // --- A question: the question, the tiles and Check inside the window, no voice bar, no running number ---
  await page.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(page.getByText('1 of 13')).toBeVisible();
  await expect(page.getByText('Hold to say it')).toHaveCount(0);
  await fitsThePhone(page);
  await questionFits(page);
  await shot(page, 'times-tables-time-me-question');

  // --- Thirteen right answers on the tiles, each question coming by itself ---
  for (let n = 1; n <= 13; n += 1) {
    await expect(page.getByText(`${n} of 13`)).toBeVisible();
    const [a, b] = ((await page.getByText(/^\d+ × \d+ = \?$/).innerText()).match(/\d+/g) ?? []).map(Number);
    for (const digit of String(a * b)) await page.getByRole('button', { name: digit, exact: true }).click();
    await page.getByRole('button', { name: 'Check' }).click();
  }

  // --- The end: the line, the result, his last five with the best, and the buttons ---
  await expect(page.getByTestId('timed-headline')).toBeVisible();
  await expect(page.getByTestId('timed-result')).toContainText('13 of 13 ·');
  await expect(page.getByTestId('timed-last-five')).toContainText('60');
  await expect(page.getByRole('button', { name: 'Go again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeVisible();
  await fitsThePhone(page);
  await pageIsTheWindowHeight(page);
  await shot(page, 'times-tables-time-me-end');

  expect(pageErrors).toEqual([]);
});

/** ×1, ×2, ×3 and ×12 solid, so that a timed round of ×12 asks three-digit answers, where the Maths keep puts them. */
async function keepTheTwelves(page: Page): Promise<void> {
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
    const solid = Array.from({ length: 5 }, () => true);
    const keep = { placement: null, tries: {}, tables: [1, 2, 3, 12], tableTries: { '1': solid, '2': solid, '3': solid, '12': solid } };
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(keep));
  });
}

/**
 * With the Shell's box at its top (no scroll of his own), the question is in the window and Undo and Clear, under the last row of tiles, end above the Ask button. The box is put back
 * first: a tap on a tile may have scrolled it. The card may still be rising in, so it looks until it holds.
 */
async function timedFormIsAboveAsk(page: Page, what: string): Promise<void> {
  const ask = page.getByRole('button', { name: 'Ask the tutor' });
  await expect(async () => {
    await page.locator('[data-scroll-box]').evaluate((box) => void (box.scrollTop = 0));
    const top = (await ask.boundingBox())!.y;
    expect((await page.getByText(/^\d+ × \d+ = \?$/).boundingBox())!.y, `${what}: the question in the window`).toBeGreaterThanOrEqual(0);
    for (const name of ['Undo', 'Clear']) {
      const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
      expect(box.y + box.height, `${what}: "${name}" ends above the Ask button`).toBeLessThanOrEqual(top);
    }
  }).toPass({ timeout: 10_000 });
}

/** A timed question at 360x740 (mw-r3lxnc9.42): the whole form is in view with no scroll, on a round's first question and on one with a three-digit answer, in the young child's look too. */
test('a Time me question at 360x740 shows Undo and Clear above the Ask button', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await keepTheTwelves(page);
  await fromHome(page, 'times-tables');
  await page.getByTestId('table-12').getByRole('button', { name: 'Time me' }).click();
  await page.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(page.getByText('1 of 13')).toBeVisible();
  await timedFormIsAboveAsk(page, 'the first question');
  await shot(page, 'times-tables-time-me-360-first');

  // answer on until a question whose answer has three digits (four of the ×12 table's 13 have), and put the three digits down: the answer box holds them and the form still fits
  let answer = '';
  for (let n = 1; n <= 13; n += 1) {
    await expect(page.getByText(`${n} of 13`)).toBeVisible();
    const [a, b] = ((await page.getByText(/^\d+ × \d+ = \?$/).innerText()).match(/\d+/g) ?? []).map(Number);
    answer = String(a * b);
    if (answer.length === 3) break;
    for (const digit of answer) await page.getByRole('button', { name: digit, exact: true }).click();
    await page.getByRole('button', { name: 'Check' }).click();
  }
  expect(answer).toHaveLength(3);
  await timedFormIsAboveAsk(page, 'a three-digit question');
  for (const digit of answer) await page.getByRole('button', { name: digit, exact: true }).click();
  await expect(page.getByRole('group', { name: 'Your answer' })).toHaveText(answer);
  await page.locator('[data-shell]').evaluate((shell) => shell.setAttribute('data-sf-age', 'young'));
  await timedFormIsAboveAsk(page, 'a three-digit answer, young');
  await shot(page, 'times-tables-time-me-360-three-digits');
});

/** Nothing runs sideways, neither the page nor the Shell's scroll box (which would hide it from the page's own width), and the arrow and the selector's buttons are each a tap target both ways. */
async function headingRowFits360(page: Page): Promise<void> {
  await selectorIsInTheHeadingRow(page, 360);
  const widths = await page.evaluate(() => {
    const box = document.querySelector('[data-scroll-box]')!;
    return { window: window.innerWidth, page: document.documentElement.scrollWidth, body: document.body.scrollWidth, over: box.scrollWidth - box.clientWidth };
  });
  expect(widths.window).toBe(360);
  expect(widths.page).toBeLessThanOrEqual(360);
  expect(widths.body).toBeLessThanOrEqual(360);
  expect(widths.over).toBeLessThanOrEqual(0);
  const tap = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')) || 48);
  const controls = [page.getByRole('button', { name: 'Go back' }), page.getByRole('button', { name: 'All math' }), page.getByRole('button', { name: 'Times tables' })];
  for (const control of controls) {
    const box = (await control.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(tap);
    expect(box.height).toBeGreaterThanOrEqual(tap);
  }
}

test('a set at 360x740: the focus selector is inside the page on the start card, at "1 of 10" and at "10 of 10"', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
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
  await keepTheAimedTables(page);

  // --- The start card ---
  await fromHome(page, 'math');
  await page.getByRole('button', { name: 'Times tables' }).click();
  await expect(page.getByText('10 questions')).toBeVisible();
  await headingRowFits360(page);

  // --- The set: "1 of 10", then "Not sure" up to "10 of 10", the widest the place gets ---
  await page.getByRole('button', { name: 'Start' }).click();
  const place = page.getByTestId('set-place');
  await expect(place).toHaveText('1 of 10');
  await headingRowFits360(page);
  await shot(page, 'times-tables-set-360');
  for (let i = 0; i < 40 && (await place.innerText()) !== '10 of 10'; i += 1) {
    await page.getByRole('button', { name: 'Not sure' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('button', { name: 'Not sure' })).toBeVisible();
  }
  await expect(place).toHaveText('10 of 10');
  await headingRowFits360(page);
  await shot(page, 'times-tables-set-360-last');

  expect(pageErrors).toEqual([]);
});

/** A child with no table open (mw-r3lxnc9.76): Math's heading row holds the one "Times tables" button, and it stays one line high at 360 px. */
test('with no table open at 360x740, the Times tables button above Math is one line and inside the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);

  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await fromHome(page, 'math');
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();
  await expect(page.getByText('One moment...')).toBeHidden();
  // no table is open: the row holds the button, not the focus selector
  await expect(page.getByRole('group', { name: 'Math asks' })).toHaveCount(0);

  const button = page.getByRole('button', { name: 'Times tables' });
  const box = (await button.boundingBox())!;
  const tap = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')) || 48);
  expect(box.height).toBeLessThanOrEqual(64);
  expect(box.x + box.width).toBeLessThanOrEqual(360 - 16);
  expect(box.height).toBeGreaterThanOrEqual(tap);
  expect(box.width).toBeGreaterThanOrEqual(tap);
  const widths = await page.evaluate(() => {
    const scroll = document.querySelector('[data-scroll-box]')!;
    return { window: window.innerWidth, page: document.documentElement.scrollWidth, body: document.body.scrollWidth, over: scroll.scrollWidth - scroll.clientWidth };
  });
  expect(widths.window).toBe(360);
  expect(widths.page).toBeLessThanOrEqual(360);
  expect(widths.body).toBeLessThanOrEqual(360);
  expect(widths.over).toBeLessThanOrEqual(0);
  await shot(page, 'times-tables-button-360');

  expect(pageErrors).toEqual([]);
});

/** With the High Visibility sizes (text 32 px, tap target 72 px, letter spacing 0.15em) the two buttons of the selector are wider than a 360 px phone side by side (mw-r3lxnc9.83). */
test('with a table open and High Visibility sizes at 360x740, the focus selector is inside the page and nothing slides sideways', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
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
  await keepTheAimedTables(page);
  await fromHome(page, 'settings');
  await page.getByRole('button', { name: /High Visibility/ }).click();
  await expect.poll(() => page.evaluate(() => ['--sf-font-size', '--sf-tap-target-size', '--sf-letter-spacing'].map((name) => document.documentElement.style.getPropertyValue(name)))).toEqual(['32px', '72px', '0.15em']);
  await page.getByRole('button', { name: 'Go back' }).click();
  await fromHome(page, 'math');
  const group = page.getByRole('group', { name: 'Math asks' });
  await expect(group.getByRole('button')).toHaveCount(2);

  // on the start card with All math pressed, and with Times tables pressed
  for (const pressed of ['All math', 'Times tables']) {
    await group.getByRole('button', { name: pressed }).click();
    await expect(group.getByRole('button', { name: pressed })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('One moment...')).toBeHidden();
    // the buttons shrink for a moment as they are pressed: measure when that has ended
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation instanceof CSSTransition && animation.finish()));
    const measured = await page.evaluate(() => {
      const box = document.querySelector('[data-scroll-box]')!;
      const buttons = [...document.querySelectorAll('[role="group"][aria-label="Math asks"] button')].map((el) => {
        const { left, right, width, height } = el.getBoundingClientRect();
        return { words: el.textContent, left, right, width, height, cut: el.scrollWidth - el.clientWidth };
      });
      return { page: document.documentElement.scrollWidth, body: document.body.scrollWidth, over: box.scrollWidth - box.clientWidth, buttons };
    });
    expect.soft(measured.page, `${pressed}: the page`).toBeLessThanOrEqual(360);
    expect.soft(measured.body, `${pressed}: the body`).toBeLessThanOrEqual(360);
    expect.soft(measured.over, `${pressed}: the scroll box`).toBeLessThanOrEqual(0);
    for (const button of measured.buttons) {
      // inside the page's own padding (16px each side)
      expect.soft(button.left, `${pressed}: ${button.words}`).toBeGreaterThanOrEqual(16);
      expect.soft(button.right, `${pressed}: ${button.words}`).toBeLessThanOrEqual(360 - 16);
      expect.soft(button.width, `${pressed}: ${button.words}`).toBeGreaterThanOrEqual(72);
      expect.soft(button.height, `${pressed}: ${button.words}`).toBeGreaterThanOrEqual(72);
      expect.soft(button.cut, `${pressed}: ${button.words} is not cut`).toBeLessThanOrEqual(0);
    }
    await shot(page, `times-tables-focus-large-360-${pressed === 'All math' ? 'all' : 'tables'}`);
  }

  expect(pageErrors).toEqual([]);
});
