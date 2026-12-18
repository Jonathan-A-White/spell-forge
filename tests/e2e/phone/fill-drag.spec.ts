// tests/e2e/phone/fill-drag.spec.ts: Fill on a times table (mw-g2cslw4.23) at a phone's 390x844, in a real browser, on the built app (the config's preview, the phone project).
// A product tile can be dragged (page.mouse down, move, up: the same pointer events a finger sends) onto an open row: it fills the row, the row under the pointer is lit
// while it moves, and a drop on no row sends the tile back to the tray. x0's products are all 0, so any tile fits any row (the wrong drop is the unit test's).
//
// Run: npx playwright test tests/e2e/phone/fill-drag.spec.ts --project=phone (npm run test:phone -- tests/e2e/phone/fill-drag.spec.ts; it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

/** Keeps x0 open (a grown-up's tick) where the Maths keep puts it. */
async function keepX0Open(page: Page): Promise<void> {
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
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [0], tableTries: {} }));
  });
}


test('a tile dragged onto an open row fills it, and one dropped on no row goes back, at 390x844', async ({ page }) => {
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
  await keepX0Open(page);

  await fromHome(page, 'math');
  // with a table open Math's heading carries the focus selector: Times tables asks sets, and "See the tables" on the start card is the way to the list
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  await page.getByRole('button', { name: 'Fill the ×0 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 0 times table' })).toBeVisible();

  const rows = page.getByRole('list', { name: 'Fill the 0 times table' });
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  const tiles = page.getByTestId('fill-tray').getByRole('list', { name: 'Tiles' });
  await expect(tiles.getByRole('button')).toHaveCount(13);
  const first = rows.getByTestId('row-0 × 0');

  /** The middle of an element once it has stopped moving (the scroll box may still be scrolling smoothly). */
  const centre = async (locator: ReturnType<Page['locator']>): Promise<{ x: number; y: number }> => {
    let last = '';
    let box = (await locator.boundingBox())!;
    for (let tries = 0; tries < 40 && JSON.stringify(box) !== last; tries += 1) {
      last = JSON.stringify(box);
      await page.waitForTimeout(100);
      box = (await locator.boundingBox())!;
    }
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  // --- Dropped on no row (the heading above the rows): the tile goes back, nothing is filled ---
  const tile = tiles.getByRole('button').first();
  let from = await centre(tile);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - 40, { steps: 4 });
  await page.mouse.move(195, 4, { steps: 6 });
  await page.mouse.up();
  await expect(tiles.getByRole('button')).toHaveCount(13);
  await expect(first).toHaveAttribute('data-state', 'empty');
  await expect(tile).not.toHaveAttribute('data-dragging', 'true');

  // --- Dragged onto the first open row: lit while over it, filled on the drop; a screenshot mid-drag ---
  await first.scrollIntoViewIfNeeded();
  from = await centre(tiles.getByRole('button').first());
  const to = await centre(first.getByRole('button'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - 30, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await expect(first).toHaveAttribute('data-over', 'true');
  await shot(page, 'fill-drag-mid');
  await page.mouse.up();
  await expect(first).toHaveAttribute('data-state', 'filled');
  await expect(first).toContainText('= 0');
  await expect(tiles.getByRole('button')).toHaveCount(12);

  // --- Tap then tap still works ---
  await tiles.getByRole('button').first().click();
  await rows.getByTestId('row-0 × 1').getByRole('button').click();
  await expect(rows.getByTestId('row-0 × 1')).toHaveAttribute('data-state', 'filled');

  expect(pageErrors).toEqual([]);
});
