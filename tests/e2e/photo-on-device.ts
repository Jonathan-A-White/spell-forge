// The list editor's 'Import from photo', read on the device, the way a parent does it (mw-1ycslbv): the built app in
// real Chromium, so the photo goes through the browser's own canvas preprocessing and tesseract.js worker. With no
// device key the photo is never sent: it is 'Read on this device'. Used by the specs that read a real photo.
import { expect, type Page } from '@playwright/test';
import { leaveTheDoor } from './door';
import { fromHome } from './from-home';

const APP_PATH = '/spell-forge/';

/** A new profile, through onboarding and the tutor's door, to the Word Lists screen. */
export async function openWordLists(page: Page): Promise<void> {
  await page.goto(APP_PATH);
  await expect(page.getByText('Welcome to Kestrel!')).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Photo Reader');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await fromHome(page, 'my-words');
  await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
}

/** Picks the photo in a new list's 'Import from photo' and gives what the editor shows once it is 'Read on this device'; back on Word Lists after. */
export async function importOnDevice(page: Page, photo: string): Promise<{ name: string; words: string[] }> {
  await page.getByRole('button', { name: '+ New' }).click();
  await expect(page.getByRole('heading', { name: 'New Word List' })).toBeVisible();
  await expect(page.getByTestId('camera-import-btn')).toHaveText(/Import from photo/);
  await page.getByTestId('camera-file-input').setInputFiles(photo);
  // A photo the device cannot read ends in the editor's red note and lands no words.
  const done = page.getByRole('status').filter({ hasText: 'Read on this device' });
  const failed = page.getByText(/No words found|Couldn't read the words|Couldn't load the photo reader|All OCR providers failed/);
  await expect(done.or(failed)).toBeVisible({ timeout: 280_000 });
  const name = await page.getByPlaceholder('e.g., Week 12').inputValue();
  const words = (await page.locator('textarea').inputValue()).split('\n').map((word) => word.trim()).filter(Boolean);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
  return { name, words };
}
