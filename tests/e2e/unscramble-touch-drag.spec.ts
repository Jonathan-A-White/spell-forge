// tests/e2e/unscramble-touch-drag.spec.ts: the unscramble game's letter tiles (mw-g2cslw4.63) at a phone's 390x844, in a real browser.
// A tile can be dragged onto a slot with pointer events (page.mouse down, move, up: what a finger sends; HTML5 draggable does not fire on a touch screen),
// a drop on no slot leaves the tile in the bank, and tapping a letter then a placed letter still works.
//
// The spec serves a test page of the component alone (tests/e2e/harness/unscramble.html) with its own vite, because it needs the source modules, not the build.
// Run: npx playwright test tests/e2e/unscramble-touch-drag.spec.ts --project=chromium (the port is this worktree's own, plus six, or SF_E2E_PORT).
import { expect, test, type Locator, type Page } from '@playwright/test';
import type { ChildProcess } from 'node:child_process';
import { killGroup, spawnGroup } from '../support/spawned-processes';
import { previewPort } from '../support/preview-port';
import { shot } from './shot';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

const PORT = Number(process.env.SF_E2E_PORT) || previewPort(process.cwd()) + 6;
const PAGE_URL = `http://localhost:${PORT}/spell-forge/tests/e2e/harness/unscramble.html`;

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
  // The first load makes vite bundle the dependencies and reload the page once; let that happen before the test starts.
  const warmUp = await browser.newPage();
  await warmUp.goto(PAGE_URL);
  await expect(warmUp.getByRole('button', { name: 'Letter t' })).toBeVisible({ timeout: 120_000 });
  await warmUp.waitForLoadState('networkidle');
  await warmUp.close();
});

test.afterAll(() => killGroup(server));

const centre = async (locator: Locator): Promise<{ x: number; y: number }> => {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** A press, a move in a few steps and a release: the pointer events a finger sends. */
async function dragTo(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, hold?: () => Promise<void>): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - 20, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
  if (hold) await hold();
  await page.mouse.up();
}

test('a letter dragged onto a slot fills it, one dropped on no slot stays in the bank, and tapping still works, at 390x844', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);
  await page.goto(PAGE_URL);

  const letter = (l: string) => page.getByRole('button', { name: `Letter ${l}`, exact: true });
  await expect(letter('t')).toBeVisible();
  // the tiles carry no HTML5 draggable, which a touch screen never fires
  await expect(page.locator('[draggable="true"]')).toHaveCount(0);

  // --- Dropped on no slot (the page's top): the tile stays in the bank, nothing is placed ---
  await dragTo(page, await centre(letter('t')), { x: 195, y: 4 });
  await expect(letter('t')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empty slot 1' })).toBeVisible();

  // --- Dragged onto the second slot: lit while over it, placed on the drop; a screenshot mid-drag ---
  await dragTo(page, await centre(letter('t')), await centre(page.getByRole('button', { name: 'Empty slot 2' })), async () => {
    await expect(page.locator('[data-slot="1"]')).toHaveAttribute('data-over', 'true');
    await shot(page, 'unscramble-drag-mid');
  });
  await expect(page.getByRole('button', { name: 'Slot 2: t, tap to remove' })).toBeVisible();
  await expect(letter('t')).toHaveCount(0);

  // --- Tap a letter, and it goes to the first empty slot; tap a placed letter and it goes back ---
  await letter('c').click();
  await expect(page.getByRole('button', { name: 'Slot 1: c, tap to remove' })).toBeVisible();
  await page.getByRole('button', { name: 'Slot 2: t, tap to remove' }).click();
  await expect(letter('t')).toBeVisible();
  await letter('t').click();
  await letter('a').click();
  await expect(page.getByRole('button', { name: 'Slot 3: a, tap to remove' })).toBeVisible();

  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByTestId('submitted')).toHaveText('submitted:cta');

  expect(pageErrors).toEqual([]);
});
