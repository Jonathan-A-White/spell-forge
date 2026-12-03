// tests/e2e/answer-pad-fits.spec.ts: the answer pad fits a phone (mw-g2cslw4.20). At 390x844, with a row of Times tables Drill open, the question, the answer
// box, every number tile and Check are all inside the window with no scrolling after the row opens (the Governor had to scroll down for Check and back up for the next
// row); and in Math, with a question open (a times fact among them), Check is inside the window too. Screenshots are kept.
//
// Run: npx playwright test tests/e2e/answer-pad-fits.spec.ts --project=phone (it builds the app and serves it on this worktree's own port).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from './shot';
import { leaveTheDoor } from './door';
import { placeAt, storageGraphStore, storageKeep } from '../../src/worlds/maths/maths-flow';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

const WIDTH = 390;
const HEIGHT = 844;
const TILES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '.', '/', ':'];
const QUESTION_LIMIT = 60;

/** The element's box lies wholly inside the window (so it can be seen and tapped without scrolling). */
async function insideTheWindow(what: string, element: Locator): Promise<void> {
  const box = await element.boundingBox();
  expect(box, `${what} has a box`).not.toBeNull();
  const { x, y, width, height } = box!;
  expect(x, `${what} left`).toBeGreaterThanOrEqual(0);
  expect(y, `${what} top`).toBeGreaterThanOrEqual(0);
  expect(x + width, `${what} right`).toBeLessThanOrEqual(WIDTH);
  expect(y + height, `${what} bottom`).toBeLessThanOrEqual(HEIGHT);
}

async function welcome(page: Page): Promise<void> {
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
}

/** Keeps the ×1, ×2 and ×3 tables open, the way a grown-up's ticks leave them. */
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
    const keep = { placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': Array.from({ length: 12 }, () => true) } };
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(keep));
  });
}

/**
 * Places the child at the times tables the way a grown-up does (placeAt, maths-flow.ts), run here on a Storage held in memory, and writes what it kept into the page's
 * localStorage under the child's id: Math then asks the times tables with no placement test first. A fresh child is placed by questions whose answers a spec does not know.
 */
async function placeAtTimesTables(page: Page): Promise<void> {
  const held = new Map<string, string>();
  const storage = {
    getItem: (key: string) => held.get(key) ?? null,
    setItem: (key: string, value: string) => void held.set(key, value),
  } as unknown as Storage;
  const profileId = await page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open('SpellForgeDB');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction('profiles').objectStore('profiles').getAll();
          all.onerror = () => reject(all.error);
          all.onsuccess = () => resolve((all.result[0] as { id: string }).id);
        };
      }),
  );
  await placeAt({ store: storageGraphStore(profileId, storage), keep: storageKeep(profileId, storage) }, 'times-tables');
  await page.evaluate((entries) => entries.forEach(([key, value]) => localStorage.setItem(key, value)), [...held.entries()]);
}

test('Times tables Drill: the question, the answer box, every tile and Check are in the window when a row opens', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);
  await welcome(page);
  await keepTheTables(page);

  await page.getByRole('button', { name: /^Math/ }).click();
  await page.getByRole('button', { name: 'Times tables' }).click();
  await expect(page.getByRole('heading', { name: 'Times tables' })).toBeVisible();
  await page.getByRole('button', { name: 'Drill the ×3 table' }).click();
  await expect(page.getByRole('list', { name: 'Drill the 3 times table' })).toBeVisible();

  // Two rows in turn: the second is the one that used to need a scroll down and back
  for (const label of ['3 × 7', '3 × 12']) {
    await page.getByTestId(`row-${label}`).getByRole('button').click();
    const form = page.locator('form').filter({ has: page.getByTestId('answer-zone') });
    await expect(form).toBeVisible();
    await insideTheWindow('the question', form.getByText(`${label} = ?`));
    await insideTheWindow('the answer box', page.getByTestId('answer-zone'));
    for (const tile of TILES) await insideTheWindow(`tile ${tile}`, form.getByRole('button', { name: tile, exact: true }));
    await insideTheWindow('Check', form.getByRole('button', { name: 'Check' }));
    await insideTheWindow('Not sure', form.getByRole('button', { name: 'Not sure' }));
    if (label === '3 × 7') await shot(page, 'answer-pad-fits-drill');
    // answer it, so the next row opens as it would in a run
    await form.getByRole('button', { name: 'Not sure' }).click();
  }
  expect(pageErrors).toEqual([]);
});

test('Math: Check is in the window for each question, a times fact among them', async ({ page }) => {
  test.setTimeout(120_000);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);
  await welcome(page);
  await placeAtTimesTables(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  await page.getByRole('button', { name: /^Math/ }).click();
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();

  // Each question as it comes: Check and Not sure inside the window, whichever form it is put in. Questions are answered "Not sure" to move on; the walk goes on until a
  // times fact has been open and the tiles form (the tallest) has been met.
  let timesFact = false;
  let tiles = false;
  for (let asked = 0; asked < QUESTION_LIMIT && !(timesFact && tiles); asked++) {
    await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
    await expect(page.getByText('One moment...')).toHaveCount(0);
    await insideTheWindow('Check', page.getByRole('button', { name: 'Check' }));
    await insideTheWindow('Not sure', page.getByRole('button', { name: 'Not sure' }));
    const picture = page.locator('svg[role="img"]');
    const problem = (await picture.count()) > 0 ? ((await picture.first().getAttribute('aria-label')) ?? '') : ((await page.locator('p.text-2xl.font-bold').first().textContent()) ?? '');
    const isTiles = (await page.getByTestId('answer-zone').count()) > 0;
    if (isTiles && !tiles) {
      tiles = true;
      await shot(page, 'answer-pad-fits-math-tiles');
    }
    if (/^\d+ × \d+ = \?$/.test(problem) && !timesFact) {
      timesFact = true;
      await shot(page, 'answer-pad-fits-math-times');
    }
    await page.getByRole('button', { name: 'Not sure' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
  }
  expect(timesFact, 'a times question came up').toBe(true);
  expect(tiles, 'a question in the tiles form came up').toBe(true);
  expect(pageErrors).toEqual([]);
});
