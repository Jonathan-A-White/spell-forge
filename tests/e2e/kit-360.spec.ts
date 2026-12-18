// tests/e2e/kit-360.spec.ts: the Kestrel kit (src/kit, mw-9m54psq.9) at a phone 360 px wide, and again with the root font at 200 %, in a real browser.
// On the harness page (tests/e2e/harness/kit.html, each piece drawn with long text): nothing scrolls sideways, every button is at least 48 px tall,
// a DoorCard at least 88, no text is cut (scrollWidth is not over clientWidth), and the spec ends in shot(page, name).
//
// The spec serves the test page with its own vite, because it needs the source modules, not the build.
// Run: npx playwright test kit-360 --project=chromium (the port is this worktree's own, plus eight, or SF_E2E_PORT).
import { expect, test, type Page } from '@playwright/test';
import type { ChildProcess } from 'node:child_process';
import { killGroup, spawnGroup } from '../support/spawned-processes';
import { previewPort } from '../support/preview-port';
import { shot } from './shot';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });

const PORT = Number(process.env.SF_E2E_PORT) || previewPort(process.cwd()) + 8;
const PAGE_URL = `http://localhost:${PORT}/spell-forge/tests/e2e/harness/kit.html`;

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
  await expect(warmUp.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 120_000 });
  await warmUp.waitForLoadState('networkidle');
  await warmUp.close();
});

test.afterAll(() => killGroup(server));

/** What the page measures: sideways scroll, every button's height, every DoorCard's height, and each element whose text is wider than its box. */
async function measure(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const buttons = [...document.querySelectorAll('button')];
    const cut = [...document.querySelectorAll<HTMLElement>('#root *')]
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.tagName} "${(el.textContent ?? '').slice(0, 40)}" ${el.scrollWidth}>${el.clientWidth}`);
    const ellipsis = [...document.querySelectorAll<HTMLElement>('#root *')].filter((el) => getComputedStyle(el).textOverflow === 'ellipsis').length;
    return {
      sideways: root.scrollWidth > root.clientWidth || document.body.scrollWidth > document.body.clientWidth,
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      buttons: buttons.map((b) => ({ name: (b.textContent ?? '').slice(0, 30), height: b.getBoundingClientRect().height })),
      doors: buttons.filter((b) => b.textContent?.includes('Spelling') || b.textContent?.includes('Math') || b.textContent?.includes('Tutor')).map((b) => b.getBoundingClientRect().height),
      cut,
      ellipsis,
    };
  });
}

for (const [label, fontSize] of [['100 % text', ''], ['200 % text', '200%']] as const) {
  test(`the kit at 360x740 with ${label}: nothing scrolls sideways, buttons are tall enough and no text is cut`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await noTapGuard(page);
    await page.goto(PAGE_URL);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (fontSize) await page.evaluate((size) => (document.documentElement.style.fontSize = size), fontSize);

    // the heading took the focus when the screen opened
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    // the pieces are all there, and a tile with no onOpen is no button
    await expect(page.getByRole('button', { name: 'Go back' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Streak: 3 days' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Spelling\s+You know 34/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Games/ })).toHaveCount(1);

    const m = await measure(page);
    expect(m.sideways, `the page is ${m.scrollWidth} wide in a ${m.clientWidth} px window`).toBe(false);
    for (const b of m.buttons) expect(b.height, `button "${b.name}"`).toBeGreaterThanOrEqual(48);
    expect(m.doors.length).toBeGreaterThanOrEqual(3);
    for (const h of m.doors) expect(h, 'a DoorCard').toBeGreaterThanOrEqual(88);
    expect(m.cut, 'text cut off').toEqual([]);
    expect(m.ellipsis, 'elements ending in an ellipsis').toBe(0);
    expect(pageErrors).toEqual([]);

    await shot(page, fontSize ? 'kit-360-200' : 'kit-360');
  });
}
