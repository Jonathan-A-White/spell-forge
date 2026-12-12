// tests/e2e/keyboard-apostrophe.spec.ts: the keyboard's apostrophe key (mw-2y20jqq) at a phone's 390x844, in a real browser.
// Learning let's, tapping l e t ' s then Check completes the word as right; and the bottom row (z x c v b n m ' and Backspace) fits the width with no key
// clipped or overlapping another.
//
// The spec serves a test page of the spelling input alone (tests/e2e/harness/spelling-field.html) with its own vite, because it needs the source modules.
// Run: npx playwright test tests/e2e/keyboard-apostrophe.spec.ts --project=chromium (the port is this worktree's own, plus seven, or SF_E2E_PORT).
import { expect, test } from '@playwright/test';
import type { ChildProcess } from 'node:child_process';
import { killGroup, spawnGroup } from '../support/spawned-processes';
import { previewPort } from '../support/preview-port';
import { shot } from './shot';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

const PORT = Number(process.env.SF_E2E_PORT) || previewPort(process.cwd()) + 7;
const PAGE_URL = `http://localhost:${PORT}/spell-forge/tests/e2e/harness/spelling-field.html`;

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
  await expect(warmUp.getByRole('button', { name: 'm', exact: true })).toBeVisible({ timeout: 120_000 });
  await warmUp.waitForLoadState('networkidle');
  await warmUp.close();
});

test.afterAll(() => killGroup(server));

test("the bottom row carries an apostrophe and fits at 390x844, and let's can be typed and passed", async ({ page }) => {
  await noTapGuard(page);
  await page.goto(PAGE_URL);

  // The bottom row: z x c v b n m ' then Backspace, each inside the window, in order, none overlapping the next.
  const names = ['z', 'x', 'c', 'v', 'b', 'n', 'm', "'", 'Backspace'];
  const boxes = [];
  for (const name of names) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box, `${name} has a box`).not.toBeNull();
    expect(box!.x, `${name} left`).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width, `${name} right`).toBeLessThanOrEqual(390);
    expect(box!.width, `${name} is wide enough to tap`).toBeGreaterThanOrEqual(30);
    boxes.push(box!);
  }
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i].x, `${names[i]} starts after ${names[i - 1]} ends`).toBeGreaterThanOrEqual(boxes[i - 1].x + boxes[i - 1].width - 0.5);
    expect(boxes[i].y, `${names[i]} is on the same row`).toBeCloseTo(boxes[0].y, 0);
  }

  // The middle row now ends in a hyphen (mw-8v1tql6): a s d f g h j k l -, each inside the window and wide enough to tap.
  const middle = [];
  for (const name of ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '-']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box, `${name} has a box`).not.toBeNull();
    expect(box!.x, `${name} left`).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width, `${name} right`).toBeLessThanOrEqual(390);
    expect(box!.width, `${name} is wide enough to tap`).toBeGreaterThanOrEqual(30);
    middle.push(box!);
  }
  for (let i = 1; i < middle.length; i++) expect(middle[i].x).toBeGreaterThanOrEqual(middle[i - 1].x + middle[i - 1].width - 0.5);

  // The space bar (mw-w4587eo) sits under the letter rows, inside the window, below the bottom row and above Check.
  const space = await page.getByRole('button', { name: 'Space', exact: true }).boundingBox();
  const check = await page.getByRole('button', { name: 'Check', exact: true }).boundingBox();
  expect(space, 'Space has a box').not.toBeNull();
  expect(space!.x).toBeGreaterThanOrEqual(0);
  expect(space!.x + space!.width).toBeLessThanOrEqual(390);
  expect(space!.y).toBeGreaterThanOrEqual(boxes[0].y + boxes[0].height - 0.5);
  expect(check!.y).toBeGreaterThanOrEqual(space!.y + space!.height - 0.5);

  for (const key of ['l', 'e', 't', "'", 's']) await page.getByRole('button', { name: key, exact: true }).click();
  await shot(page, 'keyboard-apostrophe');
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByTestId('result')).toHaveText('correct:true mistakes:0');
});
