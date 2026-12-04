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

// mw-79en7t.93: a card takes its whole style from its own scheme (background, the title's and the description's colour, the border), not
// only the background. The app's own values for a scheme are read from a probe drawn in that scheme at the page's root, with the classes
// the card's rows use, and each card is held equal to them in every current theme.

type Look = { background: string; text: string; title: string; description: string; border: string };

const rgbOf = (css: string): [number, number, number] => {
  const m = css.match(/rgba?\(([^)]+)\)/);
  if (!m) throw new Error(`not a colour: ${css}`);
  const [r, g, b] = m[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number);
  return [r, g, b];
};
const luminance = (css: string): number => {
  const [r, g, b] = rgbOf(css).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** The computed look of a card: the button's background and border, and the colour of its two lines. */
const lookOf = (button: Locator): Promise<Look> =>
  button.evaluate((el) => {
    const cs = (e: Element) => getComputedStyle(e);
    const lines = el.querySelectorAll('p');
    return { background: cs(el).backgroundColor, text: cs(el).color, border: cs(el).borderTopColor, title: cs(lines[0]).color, description: cs(lines[1]).color };
  });

/**
 * What the app itself draws a row as in the theme now chosen: a probe with the row's classes, not under any card. The chosen row's border is
 * the scheme's own primary (the theme engine re-colours the primary at the root for the child's theme, which a scheme card does not follow),
 * read from a probe that sets only data-theme.
 */
async function appLook(page: Page, scheme: string, selected: boolean): Promise<Look> {
  return page.evaluate(([name, isSelected]) => {
    const border = isSelected ? 'border-sf-primary bg-sf-surface shadow-md' : 'border-sf-border bg-sf-surface';
    const probe = document.createElement('div');
    probe.setAttribute('style', 'position:fixed;top:0;left:0;transition:none');
    probe.innerHTML = `<div class="sf-card border-2 text-sf-text ${border}" style="transition:none"><p class="${isSelected ? 'text-sf-heading' : 'text-sf-text'}">t</p><p class="text-sf-muted">d</p></div>`;
    const own = document.createElement('div');
    own.setAttribute('data-theme', name === 'Enhanced' ? 'high-contrast' : name.toLowerCase());
    own.setAttribute('style', 'border:2px solid var(--sf-color-primary)');
    document.body.append(probe, own);
    const box = probe.firstElementChild as HTMLElement;
    const lines = box.querySelectorAll('p');
    const cs = (e: Element) => getComputedStyle(e);
    const look = {
      background: cs(box).backgroundColor,
      text: cs(box).color,
      border: isSelected ? cs(own).borderTopColor : cs(box).borderTopColor,
      title: cs(lines[0]).color,
      description: cs(lines[1]).color,
    };
    probe.remove();
    own.remove();
    return look;
  }, [scheme, selected] as const);
}

async function openSettings(page: Page): Promise<void> {
  await startFirstRun(page);
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}

test('Appearance cards: each card is drawn in its own scheme (background, text, border), whichever theme is current, and readable', async ({ page }) => {
  await openSettings(page);
  const titles = ['Light', 'Dark', 'Enhanced'];

  // the app's own look of a row in each scheme, read with that scheme chosen
  const app: Record<string, { plain: Look; chosen: Look }> = {};
  for (const scheme of titles) {
    await card(page, scheme).click();
    await page.mouse.move(0, 0);
    app[scheme] = { plain: await appLook(page, scheme, false), chosen: await appLook(page, scheme, true) };
  }

  for (const current of titles) {
    await card(page, current).click();
    await page.mouse.move(0, 0);
    for (const title of titles) {
      const want = title === current ? app[title].chosen : app[title].plain;
      await expect.poll(() => lookOf(card(page, title)), { message: `${title} card with ${current} chosen` }).toEqual(want);
      const got = await lookOf(card(page, title));
      expect(contrast(got.text, got.background), `${title} card own text contrast with ${current} chosen`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(got.title, got.background), `${title} card title contrast with ${current} chosen`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(got.description, got.background), `${title} card description contrast with ${current} chosen`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

// the sweep: the accessibility preset cards draw a face of their own but the screen's colours, so each equals the app's own row in the current theme
test('Preset cards: background, text and border are the app\'s own in each current theme, and readable', async ({ page }) => {
  await openSettings(page);
  const presets = await page.locator('button:has(p)').filter({ has: page.getByText('Dyslexia Friendly', { exact: true }) }).count();
  expect(presets).toBe(1);
  for (const current of ['Light', 'Dark', 'Enhanced']) {
    await card(page, current).click();
    await page.mouse.move(0, 0);
    const want = await appLook(page, current, false);
    for (const title of ['Dyslexia Friendly', 'Minimal']) {
      await expect.poll(() => lookOf(card(page, title)), { message: `${title} card with ${current} chosen` }).toMatchObject({
        background: want.background,
        text: want.text,
        border: want.border,
        title: want.title,
        description: want.description,
      });
      const got = await lookOf(card(page, title));
      expect(contrast(got.title, got.background), `${title} title contrast with ${current} chosen`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(got.description, got.background), `${title} description contrast with ${current} chosen`).toBeGreaterThanOrEqual(4.5);
    }
  }
});
