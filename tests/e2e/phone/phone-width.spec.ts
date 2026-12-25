// tests/e2e/phone/phone-width.spec.ts: jsdom has no layout, so a layout claim is proven in a real browser at a phone's width. A new phone, opened for the
// first time on the built app (`vite preview` of dist/), shows its first screen inside 390x844 with nothing to scroll sideways.
// Run: npx playwright test --project=phone (it builds the app and serves it on this worktree's own port, tests/support/preview-port.ts).
import { expect, test } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { noTapGuard } from '../tap-guard';
import { fromHome } from '../from-home';

// The spec sets its own viewport, so it passes in any project.
test.use({ viewport: { width: 390, height: 844 } });

test('the first screen fits a 390x844 phone with no horizontal scroll', async ({ page }) => {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();

  const widths = await page.evaluate(() => ({
    window: window.innerWidth,
    page: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(widths.window).toBe(390);
  expect(widths.page).toBeLessThanOrEqual(widths.window);
  expect(widths.body).toBeLessThanOrEqual(widths.window);

  // The name field a new child types into sits fully inside the window.
  const field = await page.getByPlaceholder('Enter your name').boundingBox();
  expect(field).not.toBeNull();
  expect(field!.x).toBeGreaterThanOrEqual(0);
  expect(field!.x + field!.width).toBeLessThanOrEqual(widths.window);

  await shot(page, 'first-screen');
});

test('a button is native-feel and the hover washes on Home let a tap through (mw-79en7t.76)', async ({ page }) => {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();

  // topic 08: no 300 ms tap delay, no grey flash, no selected label on a control.
  const next = await page.getByRole('button', { name: 'Next' }).evaluate((button) => {
    const style = getComputedStyle(button);
    return { touchAction: style.touchAction, userSelect: style.userSelect, highlight: style.getPropertyValue('-webkit-tap-highlight-color') };
  });
  expect(next.touchAction).toBe('manipulation');
  expect(next.userSelect).toBe('none');
  expect(next.highlight).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);

  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  // Home's cards each hold a hover wash over the whole card; none of them takes the pointer, and a tap on the middle of one lands on its card.
  const washes = page.locator('[class*="group-hover:opacity-100"]');
  expect(await washes.count()).toBeGreaterThan(0);
  for (const pointerEvents of await washes.evaluateAll((layers) => layers.map((layer) => getComputedStyle(layer).pointerEvents))) {
    expect(pointerEvents).toBe('none');
  }
  // mw-g2cslw4.6: the seventh tile pushes My Words below the fold, and a mouse click does not scroll: bring it into view, then tap its middle.
  const myWords = page.getByRole('button', { name: /My Words/ });
  await myWords.scrollIntoViewIfNeeded();
  const box = await myWords.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
  await shot(page, 'native-feel-home-tap');
});

// mw-79en7t.86: Home's Math and Tutor tiles sat outside the tile grid, so they ran together, out of line, short of the right edge.
// A layout claim is proven on the rendered boxes: the tiles share two columns of one width, a gap apart.
// mw-g2cslw4.6: Home has seven tiles now, the Times tables tile being the one on the last row, in the left column.
for (const width of [390, 360]) {
  test(`Home's tiles line up in two columns at ${width} wide (mw-79en7t.86)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await noTapGuard(page);
    await page.goto('/spell-forge/');
    await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
    await page.getByPlaceholder('Enter your name').fill('Rowan');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Start Forging!' }).click();
    await leaveTheDoor(page);
    await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

    const box = async (name: string) => {
      const found = await page.getByRole('button', { name: new RegExp(`^${name}`) }).first().boundingBox();
      expect(found, name).not.toBeNull();
      return found!;
    };
    const [progress, learn, games, quiz, math, tutor, times] = [
      await box('Progress'), await box('Learn'), await box('Games'), await box('Quiz'), await box('Math'), await box('Tutor'), await box('Times tables'),
    ];
    const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1);

    const gap = learn.x - (progress.x + progress.width);
    expect(gap).toBeGreaterThan(0);
    // the first row: two columns of one width
    near(progress.width, learn.width);
    // Math is the left column, Tutor the right: the same widths and edges as Progress/Games and Learn/Quiz above
    near(math.x, games.x);
    near(math.width, games.width);
    near(tutor.x, quiz.x);
    near(tutor.width, quiz.width);
    near(tutor.x - (math.x + math.width), gap);
    near(tutor.x + tutor.width, quiz.x + quiz.width);
    near(math.y, tutor.y);
    // a row's gap below the row above
    near(math.y - (games.y + games.height), gap);
    // the Times tables tile is the seventh: the left column again, the same width, a gap below Math
    near(times.x, math.x);
    near(times.width, math.width);
    near(times.y - (math.y + math.height), gap);
    await shot(page, `home-tiles-${width}`);
  });
}

// mw-r3lxnc9.62: the back arrow was about 45 px wide on Math and Spelling and 36 px on the screens with p-2, under the app's tap target.
test('"Go back" is at least the tap target both ways on Math, Spelling, Settings and Progress, at 360x740 (mw-r3lxnc9.62)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  // A screen with no tile on Home, and the way home, are reached the way Back and Forward open a screen.
  const open = (view: string) => page.evaluate((v) => window.dispatchEvent(new PopStateEvent('popstate', { state: { sfView: v } })), view);
  const measured = async (heading: string, shotName: string) => {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    const tapTarget = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')));
    expect(tapTarget).toBeGreaterThanOrEqual(48);
    const box = await page.getByRole('button', { name: 'Go back' }).boundingBox();
    expect(box, heading).not.toBeNull();
    expect(box!.width, `${heading}: wide`).toBeGreaterThanOrEqual(tapTarget);
    expect(box!.height, `${heading}: high`).toBeGreaterThanOrEqual(tapTarget);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await shot(page, shotName);
    await open('home');
  };

  await fromHome(page, 'math');
  await measured('Math', 'go-back-math');

  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await open('spelling-home');
  await measured('Spelling', 'go-back-spelling');

  await fromHome(page, 'settings');
  await measured('Settings', 'go-back-settings');

  await fromHome(page, 'progress');
  await measured('Progress', 'go-back-progress');
});
