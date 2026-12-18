// tests/e2e/phone/fill-marks.spec.ts: Fill on the 1 times table (mw-g2cslw4.24) at a phone's 390x844, in a real browser, on the built app (the config's preview, the phone project).
// A wrong tile on a row marks the row and the tile with a cross and the row Missed for the round (a shot just after it, mw-g2cslw4.25), a right one marks the row with a tick (a shot just
// after it), and the last row of the list sits fully inside the scroll box and above the Ask button, with the tray of tiles still there and again once the round is over; the round's end
// shows the count and 'Drill the ones I missed (1)' (a shot), which opens a Drill of that one row.
//
// Run: npx playwright test tests/e2e/phone/fill-marks.spec.ts --project=phone (npm run test:phone -- tests/e2e/phone/fill-marks.spec.ts; it builds the app and serves it on this worktree's own port).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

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
/** The box the rows scroll in is Fill's own ([data-testid="fill-rows"], mw-g2cslw4.62), not the Shell's [data-scroll-box], which only holds it. Scrolls both to their ends, rows box last. */
const scrollToEnd = (page: Page): Promise<void> =>
  page.evaluate(() => {
    for (const box of [document.querySelector('[data-scroll-box]'), document.querySelector('[data-testid="fill-rows"]')] as HTMLElement[]) {
      box.style.scrollBehavior = 'auto';
      box.scrollTop = box.scrollHeight;
    }
  });

/** The last row is whole: inside the rows' own scroll box, with its bottom corners showing, above the tray (while there is one) and above the Ask button (which sits below the Shell's scroll box). */
async function lastRowClearOfAsk(page: Page, last: Locator): Promise<void> {
  await scrollToEnd(page);
  const row = await boxOf(last);
  const scrollBox = await boxOf(page.locator('[data-scroll-box]'));
  const rowsBox = await boxOf(page.getByTestId('fill-rows'));
  const ask = await boxOf(page.getByRole('button', { name: 'Ask the tutor' }));
  expect(row.y + row.height, 'the last row ends inside the scroll box').toBeLessThanOrEqual(scrollBox.y + scrollBox.height + 0.5);
  expect(row.y + row.height, 'the last row ends inside the rows box').toBeLessThanOrEqual(rowsBox.y + rowsBox.height + 0.5);
  const tray = page.getByTestId('fill-tray');
  if (await tray.count()) expect(row.y + row.height, 'the last row ends above the tray').toBeLessThanOrEqual((await boxOf(tray)).y + 0.5);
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

  await fromHome(page, 'math');
  // with a table open Math's heading carries the focus selector: Times tables asks sets, and "See the tables" on the start card is the way to the list
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  await page.getByRole('button', { name: 'Fill the ×1 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 1 times table' })).toBeVisible();

  const rows = page.getByRole('list', { name: 'Fill the 1 times table' });
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  const tiles = page.getByTestId('fill-tray').getByRole('list', { name: 'Tiles' });
  const tileFor = (form: string): Locator => tiles.getByRole('button', { name: form, exact: true });
  const rowFor = (a: number): Locator => rows.getByTestId(`row-1 × ${a}`);

  // --- An untried row carries no mark ---
  await expect(rowFor(5)).not.toHaveAttribute('data-mark', /.+/);

  // --- A wrong tile: the row (Missed, closed to a second tile) and the tile are marked with a cross; a shot just after ---
  await rowFor(5).scrollIntoViewIfNeeded();
  await tileFor('6').click();
  await rowFor(5).getByRole('button').click();
  await expect(rowFor(5)).toHaveAttribute('data-mark', 'wrong');
  await expect(tileFor('6')).toHaveAttribute('data-mark', 'wrong');
  await expect(rowFor(5).locator('[data-mark-icon="wrong"]')).toContainText('✗');
  await expect(tileFor('6').locator('[data-mark-icon="wrong"]')).toContainText('✗');
  await expect(rowFor(5)).toContainText('Missed');
  await expect(rowFor(5)).toContainText('= 5');
  await expect(rowFor(5)).toHaveAttribute('data-state', 'missed');
  await expect(page.getByTestId('fill-note')).toContainText('Not that one.');
  await expect(rowFor(4)).not.toHaveAttribute('data-mark', /.+/);
  await shot(page, 'fill-marks-wrong');

  // --- A second tile on the missed row is refused; a right tile on another row marks that row with a tick; a shot just after ---
  await tileFor('4').click();
  await rowFor(5).getByRole('button').click({ force: true });
  await expect(rowFor(5)).toHaveAttribute('data-state', 'missed');
  await expect(tileFor('4')).toBeVisible();
  await rowFor(4).getByRole('button').click();
  await expect(rowFor(4)).toHaveAttribute('data-mark', 'right');
  await expect(rowFor(4).locator('[data-mark-icon="right"]')).toContainText('✓');
  await expect(rowFor(5)).toHaveAttribute('data-mark', 'wrong');
  await expect(tileFor('6')).not.toHaveAttribute('data-mark', /.+/);
  await shot(page, 'fill-marks-right');

  // --- The last row is whole and clear of Ask, with the tray still there ---
  await lastRowClearOfAsk(page, rowFor(12));

  // --- And once every row is right or missed, the tray is gone and the last row is still clear of Ask ---
  for (let a = 0; a <= 12; a += 1) {
    if (a === 4 || a === 5) continue;
    await rowFor(a).scrollIntoViewIfNeeded();
    await tileFor(String(a)).click();
    await rowFor(a).getByRole('button').click();
    await expect(rowFor(a)).toHaveAttribute('data-mark', 'right');
  }
  await expect(page.getByTestId('fill-done')).toHaveText('12 right, 1 missed');
  await expect(page.getByRole('button', { name: 'Drill the ones I missed (1)' })).toBeVisible();
  await lastRowClearOfAsk(page, rowFor(12));
  await page.getByTestId('fill-rows').evaluate((box) => ((box as HTMLElement).scrollTop = 0));
  await shot(page, 'fill-round-end');

  // --- 'Drill the ones I missed' opens a Drill of that one row ---
  await page.getByRole('button', { name: 'Drill the ones I missed (1)' }).click();
  const drillRows = page.getByRole('list', { name: 'Drill the 1 times table' });
  await expect(drillRows.getByRole('listitem')).toHaveCount(13);
  await expect(drillRows.locator('li[data-state="blank"]')).toHaveCount(1);
  await expect(drillRows.getByTestId('row-1 × 5')).toHaveAttribute('data-state', 'blank');
  await shot(page, 'fill-missed-drill');

  expect(pageErrors).toEqual([]);
});
