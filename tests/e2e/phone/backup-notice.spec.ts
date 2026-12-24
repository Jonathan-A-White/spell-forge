// mw-r3lxnc9.33: what Settings says after a backup or a restore fits a 360px phone with the largest text (the High Visibility preset), and a good
// restore's sentence is still there after the app has read the child again. jsdom has no layout and no downloads, so it is proven here.
// Run: npx playwright test --project=phone backup-notice
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { noTapGuard } from '../tap-guard';

test.use({ viewport: { width: 360, height: 800 } });

/** The sentence is inside the window, nothing of it is cut off, and it has not made the page scroll sideways. */
async function fits(page: Page, sentence: Locator): Promise<void> {
  await sentence.scrollIntoViewIfNeeded();
  await expect(sentence).toBeVisible();
  const box = (await sentence.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(await sentence.evaluate((p) => p.scrollWidth - p.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
}

test('a backup and a restore say how they went, and the sentence fits at 360px in large text', async ({ page }) => {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /High Visibility/ }).click();

  // A good backup, then that very file restored.
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Export Profile/ }).click();
  const backup = await (await download).path();
  await page.locator('input[type="file"]').setInputFiles(backup);
  const restored = page.getByRole('status').filter({ hasText: 'The backup was restored.' });
  await fits(page, restored);
  await shot(page, 'backup-restored');

  await page.locator('input[type="file"]').setInputFiles({ name: 'soup.json', mimeType: 'application/json', buffer: Buffer.from('{"recipes": []}') });
  await fits(page, page.getByRole('alert').filter({ hasText: 'The backup could not be read or saved, so nothing was changed.' }));
  await expect(restored).toHaveCount(0);
  await shot(page, 'backup-not-read');

  await page.evaluate(() => {
    URL.createObjectURL = () => {
      throw new Error('full');
    };
  });
  await page.getByRole('button', { name: /^Export Profile/ }).click();
  await fits(page, page.getByRole('alert').filter({ hasText: 'The backup could not be saved, and nothing was changed.' }));
  await shot(page, 'backup-not-saved');
});
