// tests/e2e/own-colours.spec.ts (mw-79en7t.91): a card that names a colour or a look is drawn in that colour or look, not in the colours
// of the theme now chosen. Settings' Appearance cards (Light, Dark, Enhanced), at a phone's 390x844 on the built app.
//
// Run: npx playwright test own-colours --project=chromium (it builds the app and serves it on this worktree's own port).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from './shot';
import { leaveTheDoor } from './door';
import { noTapGuard } from './tap-guard';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

const card = (page: Page, title: string): Locator => page.locator('button', { has: page.getByText(title, { exact: true }) });
const background = (button: Locator): Promise<string> => button.evaluate((el) => getComputedStyle(el).backgroundColor);

async function startFirstRun(page: Page): Promise<void> {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
}

test('Appearance cards: Light, Dark and Enhanced each have their own background, whichever is chosen', async ({ page }) => {
  await startFirstRun(page);
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

  const seen: Record<string, Record<string, string>> = {};
  for (const chosen of ['Light', 'Dark', 'Enhanced']) {
    await card(page, chosen).click();
    const now: Record<string, string> = {};
    for (const title of ['Light', 'Dark', 'Enhanced']) now[title] = await background(card(page, title));
    seen[chosen] = now;
    expect(now.Light, `Light vs Dark with ${chosen} chosen`).not.toBe(now.Dark);
    expect(now.Light, `Light vs Enhanced with ${chosen} chosen`).not.toBe(now.Enhanced);
    expect(now.Dark, `Dark vs Enhanced with ${chosen} chosen`).not.toBe(now.Enhanced);
  }
  // a card looks the same whichever other card is chosen (the chosen one only gains its border and tick)
  for (const title of ['Light', 'Dark', 'Enhanced']) {
    expect(seen.Light[title]).toBe(seen.Dark[title]);
    expect(seen.Dark[title]).toBe(seen.Enhanced[title]);
  }
  await shot(page, 'settings-appearance-own-colours');
});
