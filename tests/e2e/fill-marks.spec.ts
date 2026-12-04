// tests/e2e/fill-marks.spec.ts: Fill on the 1 times table (mw-g2cslw4.24) at a phone's 390x844, in a real browser, on the built app (the config's preview, the phone project).
// A wrong tile on a row marks the row missed (mw-g2cslw4.25: it shows its product, takes no second tile) and the tile with a cross (a shot just after it), a right one marks
// another row with a tick (a shot just after it), and the last row of the list sits fully inside the scroll box and above the Ask button, with the tray of tiles still there and
// again once every row is right or missed. The round then ends with the count and 'Drill the ones I missed (1)' (a shot of the round end).
//
// Run: npx playwright test tests/e2e/fill-marks.spec.ts --project=phone (npm run test:phone -- tests/e2e/fill-marks.spec.ts; it builds the app and serves it on this worktree's own port).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from './shot';
import { leaveTheDoor } from './door';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

/** Keeps x1 open (a grown-up's tick) where the Maths keep puts it. */
async function keepX1Open(page: Page): Promise<void> {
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
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [1], tableTries: {} }));
  });
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const boxOf = async (locator: Locator): Promise<Box> => (await locator.boundingBox())!;
const scrollToEnd = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const box = document.querySelector('[data-scroll-box]') as HTMLElement;
    box.scrollTop = box.scrollHeight;
  });

/** The last row is whole: inside the scroll box, with its bottom corners showing, and above the Ask button (which sits below the scroll box). */
async function lastRowClearOfAsk(page: Page, last: Locator): Promise<void> {
  await scrollToEnd(page);
  const row = await boxOf(last);
  const scrollBox = await boxOf(page.locator('[data-scroll-box]'));
  const ask = await boxOf(page.getByRole('button', { name: 'Ask the tutor' }));
  expect(row.y + row.height, 'the last row ends inside the scroll box').toBeLessThanOrEqual(scrollBox.y + scrollBox.height + 0.5);
  expect(row.y + row.height, 'the last row ends above the Ask button').toBeLessThanOrEqual(ask.y + 0.5);
  expect(row.y, 'the last row starts inside the window').toBeGreaterThanOrEqual(0);
}

test('Fill marks a wrong tile with a cross and a right one with a tick, and the last row clears Ask, at 390x844', async ({ page }) => {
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
  await keepX1Open(page);

  await page.getByRole('button', { name: /^Math/ }).click();
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'Fill the ×1 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 1 times table' })).toBeVisible();

  const rows = page.getByRole('list', { name: 'Fill the 1 times table' });
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  const tiles = page.getByTestId('fill-tray').getByRole('list', { name: 'Tiles' });
  const tileFor = (form: string): Locator => tiles.getByRole('button', { name: form, exact: true });
  const rowFor = (a: number): Locator => rows.getByTestId(`row-1 × ${a}`);

  // --- An untried row carries no mark ---
  await expect(rowFor(5)).not.toHaveAttribute('data-mark', /.+/);

  // --- A wrong tile: the row and the tile are marked with a cross; a shot just after ---
  await rowFor(5).scrollIntoViewIfNeeded();
  await tileFor('6').click();
  await rowFor(5).getByRole('button').click();
  await expect(rowFor(5)).toHaveAttribute('data-mark', 'wrong');
  await expect(tileFor('6')).toHaveAttribute('data-mark', 'wrong');
  await expect(rowFor(5).locator('[data-mark-icon="wrong"]')).toContainText('✗');
  await expect(tileFor('6').locator('[data-mark-icon="wrong"]')).toContainText('✗');
  await expect(page.getByTestId('fill-note')).toContainText('Not that one.');
  await expect(rowFor(4)).not.toHaveAttribute('data-mark', /.+/);
  await shot(page, 'fill-marks-wrong');

  // --- The row is closed (it shows its own product) and takes no second tile ---
  await expect(rowFor(5)).toHaveAttribute('data-state', 'missed');
  await expect(rowFor(5)).toContainText('= 5');
  await expect(rowFor(5).getByRole('button')).toBeDisabled();

  // --- A right tile on another row: that row is marked with a tick; a shot just after ---
  await tileFor('4').click();
  await rowFor(4).getByRole('button').click();
  await expect(rowFor(4)).toHaveAttribute('data-mark', 'right');
  await expect(rowFor(4).locator('[data-mark-icon="right"]')).toContainText('✓');
  await expect(tileFor('6')).not.toHaveAttribute('data-mark', /.+/);
  await expect(rowFor(5)).toHaveAttribute('data-mark', 'wrong');
  await shot(page, 'fill-marks-right');

  // --- The last row is whole and clear of Ask, with the tray still there ---
  await lastRowClearOfAsk(page, rowFor(12));

  // --- And once every row is right or missed, the tray is gone and the last row is still clear of Ask ---
  for (let a = 0; a <= 12; a += 1) {
    if (a === 5 || a === 4) continue;
    await rowFor(a).scrollIntoViewIfNeeded();
    await tileFor(String(a)).click();
    await rowFor(a).getByRole('button').click();
    await expect(rowFor(a)).toHaveAttribute('data-mark', 'right');
  }
  await expect(page.getByTestId('fill-done')).toBeVisible();
  await lastRowClearOfAsk(page, rowFor(12));
  await shot(page, 'fill-marks-done');

  // --- The round's end: the count and the button that drills only the missed row; a shot of it ---
  await page.getByTestId('fill-done').scrollIntoViewIfNeeded();
  await expect(page.getByTestId('fill-round-end')).toHaveText('12 right, 1 missed');
  const again = page.getByRole('button', { name: 'Drill the ones I missed (1)' });
  await expect(again).toBeVisible();
  await shot(page, 'fill-round-end');
  await again.click();
  await expect(page.getByRole('list', { name: 'Drill the 1 times table' }).getByRole('listitem')).toHaveCount(13);
  await expect(page.locator('li[data-state="blank"]')).toHaveCount(1);
  await expect(page.getByTestId('row-1 × 5')).toHaveAttribute('data-state', 'blank');

  expect(pageErrors).toEqual([]);
});
