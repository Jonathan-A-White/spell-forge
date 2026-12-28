// tests/e2e/phone/back-button.spec.ts (mw-r3lxnc9.92): the phone's Back and Forward after a reload has dropped what he had chosen, and on a history
// entry naming a screen this build does not have. Neither may leave an empty page or the error screen.
// Run: npm run test:phone -- back-button
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ viewport: { width: 390, height: 844 } });

const home = (page: Page) => page.getByRole('heading', { name: 'Hey, Rowan!' });
const progress = (page: Page) => page.getByRole('heading', { name: 'Lifetime Word Health' });
const wordPage = (page: Page) => page.getByRole('heading', { level: 1, name: 'friend' });

/** A popstate naming a screen: how a spec opens one with no tile on Home, or stands in for an entry an older build left. */
const open = (page: Page, view: string) => page.evaluate((v) => window.dispatchEvent(new PopStateEvent('popstate', { state: { sfView: v } })), view);

/** A new child with one word, on that word's own page (Home, Progress, the New words, the word). */
async function onAWordsPage(page: Page): Promise<void> {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await fromHome(page, 'my-words');
  await page.getByRole('button', { name: 'Create Word List' }).click();
  await page.getByPlaceholder('e.g., Week 12').fill('Week 1');
  await page.locator('textarea').fill('friend');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
  await open(page, 'home');
  await fromHome(page, 'progress');
  await page.getByRole('button', { name: /^New: / }).click();
  await page.getByRole('button', { name: 'View details for friend' }).click();
  await expect(wordPage(page)).toBeVisible();
}

/** The page has something on it: the screen's own scroll box is never left empty. */
const notEmpty = (page: Page) => expect(page.locator('[data-scroll-box]')).toContainText(/\S/);

test('a reload on a word\'s page, then Back and Forward, never finds an empty page', async ({ page }) => {
  await onAWordsPage(page);
  await page.reload();
  await expect(progress(page)).toBeVisible();
  await page.goBack();
  await expect(home(page)).toBeVisible();
  await notEmpty(page);
  // the guard pushed Home over what was ahead, so Forward has nowhere to go
  await page.goForward();
  await expect(home(page)).toBeVisible();
  await notEmpty(page);
});

// The entry of the word's page outlives the reload here, and the choice it drew from does not.
test('Forward to a word\'s page after a reload shows Home, and Back goes on from it', async ({ page }) => {
  await onAWordsPage(page);
  await page.goBack();
  await expect(progress(page)).toBeVisible();
  await page.goForward();
  await expect(wordPage(page), 'with the choice still there, his word is back').toBeVisible();
  await page.goBack();
  await expect(progress(page)).toBeVisible();

  await page.reload();
  await expect(progress(page)).toBeVisible();
  await page.goForward();
  await expect(home(page)).toBeVisible();
  await notEmpty(page);
  await shot(page, 'back-button-word-gone');
  await page.goBack();
  await expect(progress(page)).toBeVisible();
});

test('an entry naming a screen this build does not have shows Home', async ({ page }) => {
  await onAWordsPage(page);
  await open(page, 'no-such-screen');
  await expect(home(page)).toBeVisible();
  await notEmpty(page);
  await shot(page, 'back-button-unknown-screen');
});

// mw-r3lxnc9.110: with no child open, Back fell to Home, which draws nothing without one.
test('Back on the first welcome leaves the welcome there, not an empty page', async ({ page }) => {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  const welcome = page.getByRole('heading', { name: 'Welcome to Kestrel!' });
  await expect(welcome).toBeVisible();
  await page.goBack();
  await notEmpty(page);
  await expect(welcome).toBeVisible();
  // the guard is back under it, so a second Back does not leave the app either
  await page.goBack();
  await notEmpty(page);
  await expect(welcome).toBeVisible();
  await shot(page, 'back-button-welcome');
});

/** A second child written straight into the database, and no last-used one, so a reopen asks who is learning. */
async function addAChildAndForgetWhoWasLast(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('SpellForgeDB');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('profiles', 'readwrite');
      const store = tx.objectStore('profiles');
      const read = store.getAll();
      read.onsuccess = () => {
        store.put({ ...read.result[0], id: 'wren', name: 'Wren' });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    localStorage.removeItem('sf-last-profile');
  });
}

test('Back on a cold open\'s choice of child leaves the choice there, not an empty page', async ({ page, context }) => {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(home(page)).toBeVisible();
  await addAChildAndForgetWhoWasLast(page);
  await page.close();

  // a new tab: the history is rebuilt from the places he was at, under the choice
  const reopened = await context.newPage();
  await noTapGuard(reopened);
  await reopened.goto('/spell-forge/');
  const choice = reopened.getByRole('heading', { name: 'Who is learning?' });
  await expect(choice).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await reopened.goBack();
    await notEmpty(reopened);
    await expect(choice).toBeVisible();
  }
  await shot(reopened, 'back-button-choose-who');
});
