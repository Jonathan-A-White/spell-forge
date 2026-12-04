// tests/e2e/preset-faces.spec.ts (mw-79en7t.90): Settings at a phone's 390x844, in a real browser, on the built app. Each accessibility preset's title is drawn in
// that preset's own face (Dyslexia Friendly in OpenDyslexic, Default in the system face), whichever preset is chosen, as Lampas's font chooser does; and
// OpenDyslexic really loads (document.fonts) and is in the service worker's precache, so it is served offline.
//
// Run: npx playwright test preset-faces (the chromium project; it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { PRESETS } from '../../src/accessibility/presets';
import { shot } from './shot';
import { leaveTheDoor } from './door';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 } });

async function openSettings(page: Page): Promise<void> {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}

/** The computed font-family of each preset row's title, by preset name. */
async function titleFaces(page: Page): Promise<Record<string, string>> {
  return page.evaluate((names) => {
    const faces: Record<string, string> = {};
    for (const name of names) {
      const title = [...document.querySelectorAll('button p')].find((p) => p.textContent === name);
      faces[name] = title ? getComputedStyle(title).fontFamily : '(not found)';
    }
    return faces;
  }, PRESETS.map((p) => p.name));
}

const normal = (stack: string): string => stack.replace(/["']/g, '').replace(/\s*,\s*/g, ', ');

test.describe('serviceWorkers blocked', () => {
  test.use({ serviceWorkers: 'block' });

  test('each preset row is drawn in its own face, whichever preset is chosen', async ({ page }) => {
    await openSettings(page);
    const own = Object.fromEntries(PRESETS.map((p) => [p.name, normal(p.settings.fontFamily)]));
    expect(own['Dyslexia Friendly']).toContain('OpenDyslexic');

    for (const chosen of ['Default', 'Dyslexia Friendly', 'High Visibility', 'Minimal']) {
      await page.getByRole('button', { name: new RegExp(chosen) }).click();
      const faces = await titleFaces(page);
      for (const p of PRESETS) expect(normal(faces[p.name]), `${p.name} row with ${chosen} chosen`).toBe(own[p.name]);
    }
    await shot(page, 'settings-preset-faces');
  });

  test('with Dyslexia Friendly chosen, document.fonts reports OpenDyslexic loaded', async ({ page }) => {
    await openSettings(page);
    await page.getByRole('button', { name: /Dyslexia Friendly/ }).click();
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() => page.evaluate(() => [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'OpenDyslexic' && f.status === 'loaded').length))
      .toBeGreaterThan(0);
    expect(await page.evaluate(() => document.fonts.check('bold 16px OpenDyslexic', 'Aa'))).toBe(true);
  });
});

test.describe('serviceWorkers allowed', () => {
  test.use({ serviceWorkers: 'allow' });

  test('the OpenDyslexic file is precached and served with the network gone', async ({ page, context }) => {
    await openSettings(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    // the worker precaches on install; wait for the font to be in a cache
    const cachedFont = (): Promise<string> =>
      page.evaluate(async () => {
        for (const name of await caches.keys()) {
          const cache = await caches.open(name);
          for (const req of await cache.keys()) if (/opendyslexic-latin-400-normal.*\.woff2/.test(req.url)) return req.url;
        }
        return '';
      });
    await expect.poll(cachedFont).toMatch(/opendyslexic-latin-400-normal.*\.woff2/);
    const url = await cachedFont();
    await context.setOffline(true);
    const status = await page.evaluate(async (u) => (await fetch(u)).status, url);
    expect(status).toBe(200);
  });
});
