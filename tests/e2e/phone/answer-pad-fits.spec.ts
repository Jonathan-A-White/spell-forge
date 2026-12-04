// tests/e2e/phone/answer-pad-fits.spec.ts: the answer pad (mw-g2cslw4.20) at a phone's 390x844, in a real browser, on the built app. Check sits right under the answer, above the tiles,
// Undo, Clear and the voice bar, so a row is answered with no scrolling: in Times tables Drill with a row open, the question, the answer box, every number tile and Check each lie
// inside the window; in Math with a times question open, Check does (the question is in any of Math's forms, so only Check is held for every one of them).
//
// Ask (mw-g2cslw4.61): in Drill with a row open and in Math, the Ask button lies under the scroll box and over no row.
//
// Run: npx playwright test tests/e2e/phone/answer-pad-fits.spec.ts --project=phone (npm run test:phone -- tests/e2e/phone/answer-pad-fits.spec.ts; it builds the app and serves it on this worktree's own port).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { noTapGuard } from '../tap-guard';
import { TIMES_TABLES, mathsGraph } from '../../../src/learn/maths';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

const PIN = '2468';
const pin = async (page: Page, digits: string): Promise<void> => {
  for (const digit of digits) await page.getByRole('button', { name: digit, exact: true }).click();
};

/**
 * Leaves times-tables the one topic Math is learning: every other topic is solid on the phone (written the way the Maths keep writes it), so a sitting asks the tables
 * alone and 2 × 4 comes within a few questions instead of among the other topics'. A grown-up's "Where to start" does the same for the topics under the one he picks.
 */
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

/** The element has a box and the whole of it lies inside the 390x844 window. */
async function insideTheWindow(what: string, locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  expect(box, `${what} has a box`).not.toBeNull();
  expect(box!.y, `${what} top`).toBeGreaterThanOrEqual(0);
  expect(box!.x, `${what} left`).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height, `${what} bottom`).toBeLessThanOrEqual(844);
  expect(box!.x + box!.width, `${what} right`).toBeLessThanOrEqual(390);
}

/**
 * The Ask button (mw-g2cslw4.61) sits in the Shell's column under the scroll box, not over it: its box starts at or below the scroll box's bottom, so it covers no row; and no row's
 * visible part (its box cut to the scroll box, which clips what has scrolled past) overlaps it. The first row's own box is held clear too.
 */
async function askIsClear(page: Page, rows?: Locator): Promise<void> {
  const ask = await page.getByRole('button', { name: 'Ask the tutor' }).boundingBox();
  const scrollBox = await page.locator('[data-scroll-box]').boundingBox();
  expect(ask, 'Ask has a box').not.toBeNull();
  expect(scrollBox, 'the scroll box has a box').not.toBeNull();
  expect(ask!.y, 'Ask starts at or below the scroll box').toBeGreaterThanOrEqual(scrollBox!.y + scrollBox!.height - 0.5);
  expect(ask!.y + ask!.height, 'Ask lies inside the window').toBeLessThanOrEqual(844);
  if (!rows) return;
  const first = await rows.first().boundingBox();
  expect(first, 'the first row has a box').not.toBeNull();
  expect(first!.y + first!.height, 'the first row is above Ask').toBeLessThanOrEqual(ask!.y + 0.5);
  for (const row of await rows.all()) {
    const box = await row.boundingBox();
    if (!box) continue;
    const visibleBottom = Math.min(box.y + box.height, scrollBox!.y + scrollBox!.height);
    const visibleTop = Math.max(box.y, scrollBox!.y);
    const overlap = visibleBottom > visibleTop && visibleBottom > ask!.y + 0.5 && visibleTop < ask!.y + ask!.height - 0.5;
    expect(overlap, `the row at y ${box.y} is not under Ask`).toBe(false);
  }
}

test('the answer pad fits the phone: Drill with a row open, and Math with a times question, at 390x844', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);

  // --- A new child, placed at Times tables with x4 alone open (Grown-ups, as the demo walk does) ---
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  await page.getByRole('button', { name: /^Tutor/ }).click();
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
  await x4.check();
  await x1.uncheck();
  await expect(x4).toBeChecked();
  await x4.scrollIntoViewIfNeeded();
  await onlyTheTablesLeft(page, mathsGraph.nodes.map((node) => node.id).filter((id) => id !== TIMES_TABLES));
  await page.getByRole('button', { name: /Back/ }).click();
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  // --- Drill on x4: the last row, so the list has been scrolled to reach it; the pad is all in the window once it opens ---
  const tile = page.getByRole('button', { name: /^Times tables/ });
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
  await page.getByRole('button', { name: 'Drill the ×4 table' }).click();
  const drillRows = page.getByRole('list', { name: 'Drill the 4 times table' });
  await expect(drillRows.getByRole('listitem')).toHaveCount(13);
  await drillRows.getByTestId('row-4 × 12').getByRole('button').click();
  const form = page.locator('form');
  await expect(form).toContainText('4 × 12 = ?');
  // the scroll to the form is smooth or not, so wait for the question to hold still inside the window
  await expect(async () => {
    const box = await form.getByText('4 × 12 = ?').boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
  }).toPass();
  await insideTheWindow('the question', form.getByText('4 × 12 = ?'));
  await insideTheWindow('the answer box', page.getByTestId('answer-zone'));
  for (const digit of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '.', '/', ':']) {
    await insideTheWindow(`the tile ${digit}`, form.getByRole('button', { name: digit, exact: true }));
  }
  await insideTheWindow('Check', form.getByRole('button', { name: 'Check' }));
  await insideTheWindow('Not sure', form.getByRole('button', { name: 'Not sure' }));
  await shot(page, 'answer-pad-fits-drill');
  await askIsClear(page, drillRows.getByRole('listitem'));

  // --- Math, a times question open: Check inside the window ---
  await page.getByRole('button', { name: 'Go back' }).click();
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await page.getByRole('button', { name: /^Math/ }).click();
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not sure' })).toBeVisible();
  await insideTheWindow('Math: Check', page.getByRole('button', { name: 'Check' }));
  await insideTheWindow('Math: Not sure', page.getByRole('button', { name: 'Not sure' }));
  // Math has not told the tutor where he is, so it draws no Ask button; when a screen does, the button is clear of the scroll box
  if ((await page.getByRole('button', { name: 'Ask the tutor' }).count()) > 0) await askIsClear(page);
  await shot(page, 'answer-pad-fits-math');

  expect(pageErrors).toEqual([]);
});
