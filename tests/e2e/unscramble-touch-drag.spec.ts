// tests/e2e/unscramble-touch-drag.spec.ts: the unscramble board's letter tiles dragged by pointer, at a phone's 390x844 (mw-g2cslw4.63).
// HTML5 `draggable` never fires on a touch screen, so a tile must follow the pointer (page.mouse sends the pointer events a finger sends):
// a ghost of the letter follows it, the slot under it is lit, and letting go over a slot places the letter; letting go elsewhere places
// nothing. Tapping a letter and tapping a placed letter still work.
//
// The spec serves the app with `vite` (dev) on a port of its own to open a test page (tests/e2e/harness/unscramble.html) that holds the board alone.
// Run: npx playwright test tests/e2e/unscramble-touch-drag.spec.ts --project=chromium (the port is this worktree's own, plus six, or SF_E2E_PORT).
import { expect, test, type Locator, type Page } from '@playwright/test';
import type { ChildProcess } from 'node:child_process';
import { killGroup, spawnGroup } from '../support/spawned-processes';
import { previewPort } from '../support/preview-port';
import { shot } from './shot';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

const PORT = Number(process.env.SF_E2E_PORT) || previewPort(process.cwd()) + 6;
const ORIGIN = `http://localhost:${PORT}`;
const PAGE_URL = `${ORIGIN}/spell-forge/tests/e2e/harness/unscramble.html`;

async function waitForServer(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`${url} never came up: ${String(lastError)}`);
}

let server: ChildProcess | undefined;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(180_000);
  server = spawnGroup('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', 'localhost'], { stdio: 'pipe' });
  await waitForServer(PAGE_URL, 60_000);
  // The first load makes vite bundle the dependencies and reload the page once; let that happen before the walk starts.
  const warmUp = await browser.newPage();
  await warmUp.goto(PAGE_URL);
  await expect(warmUp.getByRole('button', { name: 'Letter t' })).toBeVisible({ timeout: 120_000 });
  await warmUp.waitForLoadState('networkidle');
  await warmUp.close();
});

test.afterAll(() => killGroup(server));

async function centre(locator: Locator): Promise<{ x: number; y: number }> {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Presses on a tile, moves it to `to` in steps, and returns before the release. */
async function dragTo(page: Page, tile: Locator, to: { x: number; y: number }): Promise<void> {
  const from = await centre(tile);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - 30, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
}

test('a letter dragged by pointer lands in the slot it is let go over, and tapping still works, at 390x844', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await noTapGuard(page);
  await page.goto(PAGE_URL);
  await expect(page.getByRole('button', { name: 'Letter t' })).toBeVisible();
  // No tile uses HTML5 drag, which a touch screen never starts.
  await expect(page.locator('[draggable="true"]')).toHaveCount(0);

  const slot = (n: number) => page.getByRole('button', { name: new RegExp(`^(Empty slot|Slot) ${n}\\b`) });

  // --- Let go over no slot: nothing is placed ---
  await dragTo(page, page.getByRole('button', { name: 'Letter c' }), { x: 195, y: 4 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Letter c' })).toBeVisible();
  await expect(slot(1)).toHaveAccessibleName('Empty slot 1');
  await expect(page.getByTestId('unscramble-ghost')).toHaveCount(0);

  // --- Dragged onto slot 3: a ghost follows the pointer, the slot is lit, and letting go places the letter there ---
  await dragTo(page, page.getByRole('button', { name: 'Letter c' }), await centre(slot(3)));
  await expect(page.getByTestId('unscramble-ghost')).toHaveText('c');
  await expect(slot(3)).toHaveAttribute('data-over', 'true');
  await shot(page, 'unscramble-drag-mid');
  await page.mouse.up();
  await expect(slot(3)).toHaveAccessibleName('Slot 3: c, tap to remove');
  await expect(page.getByRole('button', { name: 'Letter c' })).toHaveCount(0);
  await expect(page.getByTestId('unscramble-ghost')).toHaveCount(0);

  // --- Tap a letter: it goes to the first empty slot; tap the last: the word is whole ---
  await page.getByRole('button', { name: 'Letter t' }).click();
  await expect(slot(1)).toHaveAccessibleName('Slot 1: t, tap to remove');
  await dragTo(page, page.getByRole('button', { name: 'Letter a' }), await centre(slot(2)));
  await page.mouse.up();
  await expect(slot(2)).toHaveAccessibleName('Slot 2: a, tap to remove');

  // --- A placed letter taps back to the bank ---
  await slot(2).click();
  await expect(page.getByRole('button', { name: 'Letter a' })).toBeVisible();
  await page.getByRole('button', { name: 'Letter a' }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#result')).toHaveAttribute('data-answer', 'tac');

  expect(pageErrors).toEqual([]);
});
