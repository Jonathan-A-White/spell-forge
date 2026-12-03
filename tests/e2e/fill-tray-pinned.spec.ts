// tests/e2e/fill-tray-pinned.spec.ts: the Fill game's tray of products stays pinned at the bottom of the screen at a phone's 390x844 (mw-g2cslw4.22).
// His word: "I shouldn't have to scroll up to choose the answer". On the x0 table the 13 rows run well over a screen, so the tiles must stay in view
// while the rows scroll: a tile and the row it goes in are always both on screen, no row hides under the tray, and the Ask button sits clear of it.
//
// Run: npx playwright test tests/e2e/fill-tray-pinned.spec.ts --project=phone (it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { leaveTheDoor } from './door';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

/** Keeps the x0 table ticked open, where the Maths keep puts what a grown-up ticks. */
async function keepTableZero(page: Page): Promise<void> {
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
    localStorage.setItem(
      `sf-maths-keep:${profileId}`,
      JSON.stringify({
        placement: null,
        tries: {},
        tables: [0],
        tableTries: {},
      }),
    );
  });
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const scrollTop = (page: Page) => page.evaluate(() => (document.querySelector('[data-scroll-box]') as HTMLElement).scrollTop);

test('Fill on the x0 table: the tray stays in view while the rows scroll, and nothing hides under it', async ({ page }) => {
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
  await keepTableZero(page);

  await page.getByRole('button', { name: /^Math/ }).click();
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'Fill the ×0 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 0 times table' })).toBeVisible();

  const rows = page.getByRole('list', { name: 'Fill the 0 times table' });
  const lastRow = page.getByTestId('row-0 × 12');
  const tray = page.getByTestId('fill-tray');
  const tiles = page.getByRole('list', { name: 'Tiles' }).getByRole('button');
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  await expect(tray).toBeVisible();

  // --- Scrolled so 0 × 12 is in view: a tile is in the window too ---
  await lastRow.scrollIntoViewIfNeeded();
  const viewport = page.viewportSize()!;
  const inView = (box: Box) => box.y >= 0 && box.y + box.height <= viewport.height && box.x >= 0 && box.x + box.width <= viewport.width;
  expect(inView((await lastRow.boundingBox())!)).toBe(true);
  expect(inView((await tiles.first().boundingBox())!)).toBe(true);

  // --- A tile then the 0 × 12 row, with no scroll between ---
  const before = await scrollTop(page);
  await tiles.first().click();
  expect(await scrollTop(page)).toBe(before);
  const trayTop = (await tray.boundingBox())!.y;
  const rowBox = (await lastRow.boundingBox())!;
  expect(inView(rowBox)).toBe(true);
  expect(rowBox.y + rowBox.height).toBeLessThanOrEqual(trayTop);
  await lastRow.getByRole('button').click();
  await expect(lastRow).toHaveAttribute('data-state', 'filled');
  await shot(page, 'fill-tray-pinned');

  // --- At the end of the scroll no open row is under the tray, and Ask is clear of it ---
  await page.evaluate(() => {
    const box = document.querySelector('[data-scroll-box]') as HTMLElement;
    box.scrollTop = box.scrollHeight;
  });
  const end = (await tray.boundingBox())!;
  const open = rows.locator('[data-state="empty"]');
  const count = await open.count();
  expect(count).toBe(12);
  for (let i = 0; i < count; i += 1) {
    const box = await open.nth(i).boundingBox();
    // a row that has scrolled off the top is not under the tray
    if (box && box.y + box.height > 0) expect(box.y + box.height).toBeLessThanOrEqual(end.y + 0.5);
  }
  const lastOpen = (await open.last().boundingBox())!;
  expect(lastOpen.y + lastOpen.height).toBeLessThanOrEqual(end.y + 0.5);
  const ask = (await page.getByRole('button', { name: 'Ask the tutor' }).boundingBox())!;
  expect(ask.y >= end.y + end.height - 0.5 || ask.y + ask.height <= end.y + 0.5).toBe(true);

  expect(pageErrors).toEqual([]);
});
