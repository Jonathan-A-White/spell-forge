// tests/e2e/tutor-long-problem.spec.ts
//
// Proves mw-kuy7rx.6 in real Chromium on a phone-sized screen (390x844): a 20-line problem sits in its own scroll area
// above the 'Read it' button, the button stays in view (pinned at the bottom) and the text scrolls; the button keeps
// touch-action pan-y and the text area pan-y, so a second finger can scroll the text during a hold.
//
// The session is put straight into Dexie (a session and its answered problem turn) the way the Tutor screen would have
// left it. The app is built and served once by playwright.config.ts (the specs reach it by baseURL). Not part of
// `npm test`; run by hand with:
//
//   npm run test:e2e -- tutor-long-problem

import { test, expect, type Page } from '@playwright/test';
import { leaveTheDoor } from './door';
import { noTapGuard } from './tap-guard';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const APP_PATH = '/spell-forge/';
const SHOTS = join(repoRoot, 'test-results');
const LINES = Array.from({ length: 20 }, (_, i) => `Line ${i + 1}: the character has ${i + 3} apples and buys ${i + 4} more apples at the market.`);
const PROBLEM = LINES.join('\n');

async function completeOnboarding(page: Page, name: string): Promise<void> {
  await page.goto(APP_PATH);
  await expect(page.getByText('Welcome to Kestrel!')).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill(name);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('button', { name: 'Settings' })).toBeVisible();
}

/** An active session for the (only) profile: the long problem, answered, no reading yet. */
async function seedLongProblemSession(page: Page, problem: string): Promise<void> {
  await page.evaluate(
    (text) =>
      new Promise<void>((resolve, reject) => {
        const openReq = indexedDB.open('SpellForgeDB');
        openReq.onerror = () => reject(openReq.error);
        openReq.onsuccess = () => {
          const db = openReq.result;
          const read = db.transaction('profiles', 'readonly').objectStore('profiles').getAll();
          read.onerror = () => reject(read.error);
          read.onsuccess = () => {
            const profileId = (read.result[0] as { id: string }).id;
            const now = new Date();
            const tx = db.transaction(['tutorSessions', 'tutorTurns'], 'readwrite');
            tx.objectStore('tutorSessions').put({
              id: 'e2e-session',
              profileId,
              startedAt: now,
              strictness: 'meaning-gated',
              problemKind: 'word',
              targetText: text,
              status: 'active',
            });
            tx.objectStore('tutorTurns').put({
              id: 'e2e-turn-1',
              sessionId: 'e2e-session',
              index: 1,
              mode: 'problem-in',
              sentAt: now,
              answeredAt: now,
              request: { strictness: 'meaning-gated', session_history: [], mode: 'problem-in', target_text: text },
              attachments: [],
              status: 'answered',
            });
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onerror = () => reject(tx.error);
          };
        };
      }),
    problem,
  );
}

test.describe('a long problem stays readable while he holds (mw-kuy7rx.6)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('a 20-line problem scrolls in its own area and the Read it button stays in view', async ({ page }) => {
    test.setTimeout(180_000);
    mkdirSync(SHOTS, { recursive: true });

    await noTapGuard(page);

    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await completeOnboarding(page, 'Long Kid');
    await seedLongProblemSession(page, PROBLEM);
    await page.reload();
    await page.getByRole('button', { name: /Tutor/ }).click();

    const button = page.getByRole('button', { name: 'Read it' });
    await expect(button).toBeVisible({ timeout: 15_000 });
    const area = page.getByTestId('reading-text');
    await expect(area).toContainText('Line 1:');

    // the button is fully in view, with no page scrolling, and the text area is the thing that overflows
    await expect(button).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const metrics = await area.evaluate((el) => ({ client: el.clientHeight, scroll: el.scrollHeight, top: el.scrollTop, overflowY: getComputedStyle(el).overflowY, touchAction: getComputedStyle(el).touchAction }));
    expect(metrics.overflowY).toBe('auto');
    expect(metrics.touchAction).toBe('pan-y');
    expect(metrics.scroll, 'the 20 lines overflow the text area').toBeGreaterThan(metrics.client);
    expect(metrics.top).toBe(0);
    expect(await button.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
    expect(await area.evaluate((el, b) => el.contains(b), await button.elementHandle())).toBe(false);
    const before = await button.boundingBox();

    // the text scrolls to its last line; the button has not moved and is still in view
    await area.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(page.getByText('Line 20:')).toBeInViewport();
    expect(await area.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await expect(button).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const after = await button.boundingBox();
    expect(after?.y).toBe(before?.y);
    await page.screenshot({ path: join(SHOTS, 'tutor-long-problem.png') });

    expect(pageErrors, `page-level errors: ${JSON.stringify(pageErrors)}`).toEqual([]);
  });

  // mw-g2cslw4.82: the footer was `sticky bottom-0` inside a parent that ends above 'Stop for now', so at the end of the Shell
  // scroll box it let go into its place in the flow and the button sat 81px higher than at the top.
  test('the Read it button holds still between the top and the end of the Shell scroll box', async ({ page }) => {
    test.setTimeout(180_000);
    await noTapGuard(page);

    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await completeOnboarding(page, 'Long Kid');
    await seedLongProblemSession(page, PROBLEM);
    await page.reload();
    await page.getByRole('button', { name: /Tutor/ }).click();

    const button = page.getByRole('button', { name: 'Read it' });
    await expect(button).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('reading-text')).toContainText('Line 1:');

    const box = page.locator('[data-scroll-box]');
    /** Scrolls the Shell's scroll box to `to` (a number or 'end'), waits for it to settle, and returns the button's y. */
    const buttonYAt = async (to: number | 'end') => {
      await box.evaluate((el, at) => {
        el.style.scrollBehavior = 'auto';
        el.scrollTop = at === 'end' ? el.scrollHeight : at;
      }, to);
      await page.waitForTimeout(150);
      await expect(button).toBeInViewport({ ratio: 1 });
      return (await button.boundingBox())!.y;
    };

    const top = await buttonYAt(0);
    const end = await buttonYAt('end');
    expect(Math.abs(top - end), `Read it is at y ${top} at the top of the scroll box and ${end} at its end`).toBeLessThanOrEqual(1);
    expect(pageErrors, `page-level errors: ${JSON.stringify(pageErrors)}`).toEqual([]);
  });
});
