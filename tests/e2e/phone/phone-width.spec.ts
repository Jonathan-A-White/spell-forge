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

// mw-r3lxnc9.69: the collection's back arrow, a word's Save, Cancel and Delete and the buttons that close the QR share and the PDF export were under
// the app's tap target. A new phone's setting is 56; 72 is the largest, where the word being edited has the least room.
test('the collection arrow, a word\'s controls and the QR and PDF dialogs are at least the tap target, at 360x740 (mw-r3lxnc9.69)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);

  const tapTarget = () => page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')));
  const measure = async (name: string, ways: 'both' | 'high', exact = true) => {
    const target = await tapTarget();
    expect(target).toBeGreaterThanOrEqual(48);
    const box = await page.getByRole('button', { name, exact }).boundingBox();
    expect(box, name).not.toBeNull();
    expect.soft(box!.height, `${name}: high`).toBeGreaterThanOrEqual(target);
    if (ways === 'both') expect.soft(box!.width, `${name}: wide`).toBeGreaterThanOrEqual(target);
  };
  const noSideways = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await fromHome(page, 'collection');
  await expect(page.getByRole('button', { name: 'Back to home' })).toBeVisible();
  await measure('Back to home', 'both');
  await noSideways();
  await shot(page, 'small-controls-collection');
  await page.getByRole('button', { name: 'Back to home' }).click();

  await fromHome(page, 'my-words');
  await page.getByRole('button', { name: 'Create Word List' }).click();
  await page.getByPlaceholder('e.g., Week 12').fill('Week 1');
  await page.locator('textarea').fill('uncharacteristically');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();

  await page.getByRole('button', { name: 'Actions for Week 1', exact: true }).click();
  await page.getByRole('button', { name: 'Print PDF', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Print Practice Sheet' })).toBeVisible();
  await measure('Cancel', 'high');
  await measure('Download PDF', 'high');
  await shot(page, 'small-controls-pdf');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('button', { name: 'Actions for Week 1', exact: true }).click();
  await page.getByRole('button', { name: 'Share QR', exact: true }).click();
  await expect(page.getByTestId('qr-code-image')).toBeVisible();
  await measure('Done', 'high');
  await shot(page, 'small-controls-qr');
  await page.getByRole('button', { name: 'Done', exact: true }).click();

  await page.getByText('Week 1', { exact: true }).click();
  await measure('Delete uncharacteristically', 'both');
  await page.getByRole('button', { name: 'Delete uncharacteristically' }).click();
  await expect(page.getByRole('heading', { name: 'Delete Word?' })).toBeVisible();
  await measure('Cancel', 'high');
  await measure('Delete', 'high');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('button', { name: 'Edit word: uncharacteristically' }).click();
  const editing = async () => {
    await measure('Save', 'both');
    await measure('Cancel', 'both');
    const field = await page.locator('input[value="uncharacteristically"]').boundingBox();
    expect(field, 'the box of the word').not.toBeNull();
    expect(field!.width, 'the box of the word: wide').toBeGreaterThanOrEqual(120);
    await noSideways();
  };
  await editing();
  await shot(page, 'small-controls-word-edit');
  await page.evaluate(() => document.documentElement.style.setProperty('--sf-tap-target-size', '72px'));
  await editing();
  await shot(page, 'small-controls-word-edit-72');

  // The wider Delete takes room from a long word: the word breaks over two lines and Delete stays inside its row.
  await page.locator('input[value="uncharacteristically"]').press('Escape');
  const remove = page.getByRole('button', { name: 'Delete uncharacteristically' });
  const row = (await remove.locator('..').boundingBox())!;
  const at = (await remove.boundingBox())!;
  expect(at.x + at.width, 'Delete inside its row').toBeLessThanOrEqual(row.x + row.width);
  await noSideways();
  await shot(page, 'small-controls-word-row-72');
});
