// tests/e2e/phone/fill-tray-pinned.spec.ts: Fill on a times table (mw-g2cslw4.22) at a phone's 390x844, in a real browser, on the built app (the config's preview, the phone
// project). The tray of product tiles and Show me is the row below the rows' own scroll box (mw-g2cslw4.62: not sticky), so it holds still while the 13 rows scroll, so a tile and its open row are always both in
// view: after scrolling down to 0 × 12 a tile is inside the window, a tile then 0 × 12 are tapped with no scroll between, no open row hides under the tray at the end of
// the list, and the Ask button (in the Shell, below the scroll box) does not overlap the tray. x0's products are all 0, so any tile fits any row.
//
// Run: npx playwright test tests/e2e/phone/fill-tray-pinned.spec.ts --project=phone (npm run test:phone -- tests/e2e/phone/fill-tray-pinned.spec.ts; it builds the app and serves it on this worktree's own port).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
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

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const boxOf = async (locator: Locator): Promise<Box> => (await locator.boundingBox())!;
const insideTheWindow = (box: Box, height = 844): boolean => box.y >= 0 && box.y + box.height <= height && box.x >= 0 && box.x + box.width <= 390;
const scrollTop = (page: Page): Promise<number> => page.evaluate(() => (document.querySelector('[data-testid="fill-rows"]') as HTMLElement).scrollTop);

test('Fill keeps its tray of tiles pinned to the bottom while the rows scroll, at 390x844', async ({ page }) => {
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

  await page.getByRole('button', { name: /^Math/ }).click();
  // with a table open Math's heading carries the focus selector: Times tables asks sets, and "See the tables" on the start card is the way to the list
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  await page.getByRole('button', { name: 'Fill the ×0 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 0 times table' })).toBeVisible();

  const rows = page.getByRole('list', { name: 'Fill the 0 times table' });
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  const tray = page.getByTestId('fill-tray');
  const tiles = tray.getByRole('list', { name: 'Tiles' });
  const last = rows.getByTestId('row-0 × 12');

  // --- Scrolled so 0 × 12 is in view, a tile is in view too ---
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeVisible();
  expect(insideTheWindow(await boxOf(tiles.getByRole('button').first()))).toBe(true);
  await expect(tray.getByRole('button', { name: 'Show me' })).toBeInViewport();

  // --- A tile, then 0 × 12, with no scroll between ---
  const before = await scrollTop(page);
  await tiles.getByRole('button').first().click();
  expect(await scrollTop(page)).toBe(before);
  await last.getByRole('button').click();
  await expect(last).toContainText('= 0');
  await shot(page, 'fill-tray-pinned');

  // --- At the end of the list no open row is hidden under the tray, and Ask is clear of it ---
  await page.evaluate(() => {
    const box = document.querySelector('[data-testid="fill-rows"]') as HTMLElement;
    box.scrollTop = box.scrollHeight;
  });
  const trayBox = await boxOf(tray);
  expect(insideTheWindow(trayBox)).toBe(true);
  const items = await rows.getByRole('listitem').all();
  for (const item of items) {
    if ((await item.getAttribute('data-state')) !== 'empty') continue;
    const box = await boxOf(item);
    expect(box.y + box.height, `an open row sits above the tray (the row at ${box.y})`).toBeLessThanOrEqual(trayBox.y + 0.5);
  }
  const ask = page.getByRole('button', { name: 'Ask the tutor' });
  if ((await ask.count()) > 0) {
    const askBox = await boxOf(ask);
    const apart = askBox.y >= trayBox.y + trayBox.height - 0.5 || askBox.y + askBox.height <= trayBox.y + 0.5;
    expect(apart, 'Ask does not overlap the tray').toBe(true);
  }

  expect(pageErrors).toEqual([]);
});

/** The box the rows scroll in: the nearest ancestor of the rows list that scrolls (the Shell's scroll box, or one of Fill's own). */
const scroller = (rows: Locator) =>
  rows.evaluateHandle((list) => {
    for (let el = list.parentElement; el; el = el.parentElement) {
      const overflow = getComputedStyle(el).overflowY;
      if ((overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight) return el;
    }
    return document.documentElement;
  });

// mw-g2cslw4.62: the tray was `sticky bottom-0` after the rows, so at the end of the scroll it sat where the flow put it, 46px higher than at the top.
test('Fill\'s tray holds still between the top and the end of the rows\' scroll, and covers no row, at 390x844', async ({ page }) => {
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

  await page.getByRole('button', { name: /^Math/ }).click();
  // with a table open Math's heading carries the focus selector: Times tables asks sets, and "See the tables" on the start card is the way to the list
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  await page.getByRole('button', { name: 'Fill the ×0 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 0 times table' })).toBeVisible();

  const rows = page.getByRole('list', { name: 'Fill the 0 times table' });
  await expect(rows.getByRole('listitem')).toHaveCount(13);
  const tray = page.getByTestId('fill-tray');
  const box = await scroller(rows);

  /** Scrolls the rows' box to `top` (a number or 'end'), waits for it to stop, and returns the tray's box and each row's visible part that the tray covers. */
  const at = async (top: number | 'end') => {
    await box.evaluate((el, to) => {
      const scrolling = el as HTMLElement;
      scrolling.style.scrollBehavior = 'auto';
      scrolling.scrollTop = to === 'end' ? scrolling.scrollHeight : to;
    }, top);
    await page.waitForTimeout(150);
    const trayBox = await boxOf(tray);
    const covered = await page.evaluate(
      ({ trayY, trayH }) => {
        const list = document.querySelector('[aria-label="Fill the 0 times table"]')!;
        let clip: DOMRect | null = null;
        for (let el = list.parentElement; el && !clip; el = el.parentElement) {
          const overflow = getComputedStyle(el).overflowY;
          if ((overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight) clip = el.getBoundingClientRect();
        }
        const hits: string[] = [];
        for (const item of Array.from(list.querySelectorAll('li'))) {
          const r = item.getBoundingClientRect();
          const top = Math.max(r.top, clip?.top ?? 0);
          const bottom = Math.min(r.bottom, clip?.bottom ?? innerHeight);
          if (bottom - top > 1 && bottom > trayY + 1 && top < trayY + trayH - 1) hits.push(item.getAttribute('data-testid') ?? '?');
        }
        return hits;
      },
      { trayY: trayBox.y, trayH: trayBox.height },
    );
    return { trayBox, covered };
  };

  const top = await at(0);
  const end = await at('end');
  expect(await box.evaluate((el) => (el as HTMLElement).scrollTop), 'the rows really scrolled').toBeGreaterThan(0);
  expect(Math.abs(top.trayBox.y - end.trayBox.y), `the tray is at y ${top.trayBox.y} at the top and ${end.trayBox.y} at the end`).toBeLessThanOrEqual(1);
  expect(top.covered, 'rows under the tray at the top').toEqual([]);
  expect(end.covered, 'rows under the tray at the end').toEqual([]);
  expect(pageErrors).toEqual([]);
});
