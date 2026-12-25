// tests/e2e/phone/shell-phone.spec.ts (mw-r3lxnc9.65): the room the Shell leaves at the window's foot for the phone's own three-button bar, at 390x844
// against the built app. Android Chrome reports no bottom inset for that bar whether it is drawn over the window or sits below it, so the page tells the
// two apart by the window's height and the screen's (src/shell/bar-inset.ts). The spec sets window.screen.height, the one thing a browser here cannot show:
//   - a window that ends above the phone's bar (844 of 916: a 24 px status bar over it and the 48 px bar below) has no empty strip at its foot;
//   - a window the bar covers (844 of 844) keeps the 48 px floor.
// Run: npm run test:phone -- shell-phone
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { noTapGuard } from '../tap-guard';

test.use({ viewport: { width: 390, height: 844 } });

/** A new child on Home, on a phone whose screen is `screenHeight` CSS px high. */
async function homeOnAScreen(page: Page, screenHeight: number): Promise<void> {
  await page.addInitScript((height) => {
    Object.defineProperty(window.screen, 'height', { value: height, configurable: true });
  }, screenHeight);
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
}

/** The window's foot, the bottom bar's box and the foot of what stands on the bar (the screen's scroll box, or the Ask row). */
const foot = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector('[data-shell-bar="bottom"]')!;
    const box = bar.getBoundingClientRect();
    return { window: window.innerHeight, barFoot: box.bottom, barHeight: box.height, contentFoot: bar.previousElementSibling!.getBoundingClientRect().bottom };
  });

test('a window that ends above the phone\'s own bar has no empty strip at its foot', async ({ page }) => {
  await homeOnAScreen(page, 844 + 24 + 48);
  await expect.poll(async () => (await foot(page)).barHeight).toBeLessThanOrEqual(2);
  const at = await foot(page);
  expect(Math.abs(at.window - at.barFoot)).toBeLessThanOrEqual(2);
  expect(Math.abs(at.window - at.contentFoot)).toBeLessThanOrEqual(2);
  await shot(page, 'bar-below-the-window');
});

test('a window the phone\'s bar covers keeps the 48 px floor, and drops it when the window then ends above the bar', async ({ page }) => {
  await homeOnAScreen(page, 844);
  const covered = await foot(page);
  expect(covered.barHeight).toBe(48);
  expect(Math.abs(covered.window - covered.barFoot)).toBeLessThanOrEqual(2);
  expect(Math.abs(covered.window - 48 - covered.contentFoot)).toBeLessThanOrEqual(2);
  await shot(page, 'bar-over-the-window');

  // The window is measured again when it changes: 796 of 844 ends above a 48 px bar.
  await page.setViewportSize({ width: 390, height: 796 });
  await expect.poll(async () => (await foot(page)).barHeight).toBeLessThanOrEqual(2);
});
