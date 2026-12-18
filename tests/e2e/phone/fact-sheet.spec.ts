// tests/e2e/phone/fact-sheet.spec.ts: the sheet a tap on the square of facts opens (mw-g2cslw4.107), at a phone's 390x844, in a real browser, on the built app (the phone project).
// A cell is 23 px, so the square as a whole takes the tap and picks the cell under the finger: the spec taps the centre of a cell and reads the sheet. 7 × 8 is a fact he knows with
// a Time me time, 7 × 7 is one to look again at (table 7 is open), and the sheet's Drill button opens ×7 with the row ringed.
//
// Run: npx playwright test tests/e2e/phone/fact-sheet.spec.ts --project=phone (npm run test:phone -- fact-sheet builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

/** ×1 to ×3 solid and ×7, ×8 open; 7 × 8 known with times of 4.8 s and 2.7 s and its last answers, 7 × 7 to look at again, 7 × 9 never answered. */
async function keepTheFacts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const profileId = await new Promise<string>((resolve, reject) => {
      const open = indexedDB.open('SpellForgeDB');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const all = open.result.transaction('profiles').objectStore('profiles').getAll();
        all.onerror = () => reject(all.error);
        all.onsuccess = () => resolve((all.result[0] as { id: string }).id);
      };
    });
    const solid = Array.from({ length: 5 }, () => true);
    const keep = { placement: null, tries: {}, tables: [1, 2, 3, 7, 8], tableTries: { '1': solid, '2': solid, '3': solid } };
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(keep));
    const review = { step: 1, due: Date.now() + 86400000, lastWhen: Date.now(), lapses: 0, rights: 0 };
    const facts = {
      '7x8': { last: [true, true, false, true, true], review, ms: [4800, 2740] },
      '7x7': { last: [true, false], review },
    };
    localStorage.setItem(`sf-maths-facts:${profileId}`, JSON.stringify({ facts, times: {} }));
  });
}

/** Taps the square at the centre of the cell of a row and a column, as a finger would: by where it is on the screen, not by asking the cell. */
async function tapCell(page: Page, row: number, col: number): Promise<void> {
  const box = (await page.locator(`[data-cell][data-row="${row}"][data-col="${col}"]`).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

test('Tapping the square opens the sheet of that one fact: its marks, its times, and a way into Drill, at 390x844', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);

  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await keepTheFacts(page);

  await fromHome(page, 'math');
  await page.getByRole('button', { name: 'Times tables' }).click();
  await page.getByRole('button', { name: 'See the tables' }).click();
  await page.getByRole('button', { name: 'All my facts', exact: true }).click();
  await expect(page.getByRole('img', { name: /^Your times facts/ })).toBeVisible();
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => (animation as CSSAnimation).animationName !== 'sf-arrive' || animation.playState === 'finished'),
  );

  // --- 7 × 8: the fact, its level, ✓ and ✕ oldest first, how many right, his best time beside the fast time, and what makes it fast ---
  await tapCell(page, 7, 8);
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByTestId('fact-sheet-title')).toHaveText('7 × 8 = 56');
  await expect(sheet.getByTestId('fact-sheet-level')).toHaveText('Know it');
  await expect(sheet.getByTestId('fact-sheet-marks')).toHaveText('✓✓✕✓✓');
  await expect(sheet.getByTestId('fact-sheet-right')).toHaveText('Right 4 times out of your last five.');
  await expect(sheet.getByTestId('fact-sheet-speed')).toHaveText('Your best: 2.5 seconds.Fast is 4.5 seconds or less.');
  await expect(sheet.getByTestId('fact-sheet-next')).toContainText('To make it Fast: get it right in Time me two times in a row');
  await expect(sheet.getByTestId('fact-sheet-drill')).toHaveCount(0);
  const box = (await sheet.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  await shot(page, 'fact-sheet-know-it');

  // --- Closed, another cell can be picked: 7 × 9 has never been answered ---
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
  await tapCell(page, 9, 7);
  await expect(sheet.getByTestId('fact-sheet-title')).toHaveText('7 × 9 = 63');
  await expect(sheet.getByTestId('fact-sheet-level')).toHaveText('New');
  await expect(sheet.getByTestId('fact-sheet-speed')).toHaveText('Not timed yet: try Time me.');
  await sheet.getByRole('button', { name: 'Close' }).click();

  // --- 7 × 7 is to look at again: the sheet's button opens ×7 in Drill with the row ringed ---
  await tapCell(page, 7, 7);
  await expect(sheet.getByTestId('fact-sheet-level')).toHaveText('Look again');
  await expect(sheet.getByTestId('fact-sheet-next')).toHaveText('To make it Know it: answer it right from memory, with no hint.');
  await shot(page, 'fact-sheet-look-again');
  await sheet.getByRole('button', { name: 'Look at it in Drill' }).click();
  await expect(page.getByRole('heading', { name: 'The 7 times table' })).toBeVisible();
  await expect(page.locator('[data-ringed="true"]')).toHaveCount(1);

  expect(pageErrors).toEqual([]);
});
