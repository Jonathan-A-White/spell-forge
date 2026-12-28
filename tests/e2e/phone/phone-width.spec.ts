// tests/e2e/phone/phone-width.spec.ts: jsdom has no layout, so a layout claim is proven in a real browser at a phone's width. A new phone, opened for the
// first time on the built app (`vite preview` of dist/), shows its first screen inside 390x844 with nothing to scroll sideways.
// Run: npx playwright test --project=phone (it builds the app and serves it on this worktree's own port, tests/support/preview-port.ts).
import { expect, test, type Locator, type Page } from '@playwright/test';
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

/**
 * Every visible button (and every role=button) inside, at the profile's own setting and at 72 px: at least the tap target high (an icon-only one at
 * least that wide too), inside the 360 px screen, none lying over another (a chip and the button inside it are one). `byDesign` names the buttons
 * whose size is their grid's (SMALL_BY_DESIGN in tests/unit/tap-target.test.ts): their size is not measured, their place still is.
 */
async function measureButtons(page: Page, screen: string, shotName: string, inside: Locator, byDesign = '') {
  const own = await page.evaluate(() => document.documentElement.style.getPropertyValue('--sf-tap-target-size'));
  for (const setting of [own, '72px']) {
    // A button with transition-all grows over 150 ms: end the transitions so the box measured is the one he sees.
    await page.evaluate((v) => {
      document.documentElement.style.setProperty('--sf-tap-target-size', v);
      document.getAnimations().forEach((animation) => animation instanceof CSSTransition && animation.finish());
    }, setting);
    const target = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')));
    expect(target).toBeGreaterThanOrEqual(48);
    const buttons = await inside.locator('button:visible, [role="button"]:visible').evaluateAll((all, small) =>
      all.map((button) => {
        const { x, y, width, height } = button.getBoundingClientRect();
        const words = (button as HTMLElement).innerText.trim();
        const within = all.flatMap((other, at) => (other !== button && other.contains(button) ? [at] : []));
        return { name: button.getAttribute('aria-label') ?? words, words, x, y, width, height, within, small: small !== '' && button.matches(small) };
      }), byDesign,
    );
    expect(buttons.length, screen).toBeGreaterThan(0);
    for (const [i, button] of buttons.entries()) {
      const at = `${screen} at ${target}: "${button.name}"`;
      if (!button.small) {
        expect.soft(button.height, `${at}: high`).toBeGreaterThanOrEqual(target);
        if (button.words === '') expect.soft(button.width, `${at}: wide`).toBeGreaterThanOrEqual(target);
      }
      expect.soft(button.x, `${at}: inside the left edge`).toBeGreaterThanOrEqual(0);
      expect.soft(button.x + button.width, `${at}: inside the right edge`).toBeLessThanOrEqual(360.5);
      for (const [j, other] of buttons.entries()) {
        if (j <= i || button.within.includes(j) || other.within.includes(i)) continue;
        const over =
          Math.min(button.x + button.width, other.x + other.width) - Math.max(button.x, other.x) > 0.5 &&
          Math.min(button.y + button.height, other.y + other.height) - Math.max(button.y, other.y) > 0.5;
        expect.soft(over, `${at} lies over "${other.name}"`).toBe(false);
      }
    }
    const sideways = await page.evaluate(() => {
      const box = document.querySelector('[data-scroll-box]')!;
      return box.scrollWidth - box.clientWidth;
    });
    expect.soft(sideways, `${screen} at ${target}: nothing to scroll sideways`).toBeLessThanOrEqual(0);
    await shot(page, `${shotName}-${target}`);
  }
  await page.evaluate((v) => document.documentElement.style.setProperty('--sf-tap-target-size', v), own);
}

// mw-r3lxnc9.80: the buttons of Home, Progress, the coins, the calendar, a day, a word's page and the photo import filters were under the tap
// target, 16 to 40 px high. A word list is made by hand; the practice it takes to fill those screens is written straight into the database.
test('the buttons of Home, Progress, the coins, the calendar, a word and the import filters are at least the tap target, at 360x740 (mw-r3lxnc9.80)', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 360, height: 740 });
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
  await page.locator('textarea').fill('uncharacteristically\nbridge\nnecessary');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();

  // Each word was asked today, missed, and is due: Home's Due pill, Progress's difficult words, a practised day and a coin earned.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((done, fail) => {
      const request = indexedDB.open('SpellForgeDB');
      request.onsuccess = () => done(request.result);
      request.onerror = () => fail(request.error);
    });
    const tables = ['words', 'wordStats', 'sessionLogs', 'coinTransactions'];
    const transaction = db.transaction(tables, 'readwrite');
    const words = await new Promise<{ id: string; profileId: string }[]>((done) => {
      const request = transaction.objectStore('words').getAll();
      request.onsuccess = () => done(request.result);
    });
    const now = new Date();
    const profileId = words[0].profileId;
    // In place of the blank rows made with the words.
    transaction.objectStore('wordStats').clear();
    for (const word of words) {
      transaction.objectStore('wordStats').put({
        id: `stats-${word.id}`, wordId: word.id, profileId, lastAsked: now, timesAsked: 3, timesWrong: 2, timesStruggledRight: 0, timesEasyRight: 1,
        consecutiveCorrect: 1, consecutiveWrong: 0, longestCorrectStreak: 1, currentBucket: 'learning',
        nextReviewDate: new Date(now.getTime() - 86_400_000), difficultyScore: 0.8,
        techniqueHistory: [{ techniqueId: 'letter-bank', timestamp: now, correct: false, responseTimeMs: 4000, scaffoldingUsed: true, userInput: 'brige' }],
      });
    }
    transaction.objectStore('sessionLogs').put({
      id: 'sitting', profileId, startedAt: now, endedAt: now, wordsAttempted: 3, wordsCorrect: 1, engagementScore: 0.5, endReason: 'completed', rewardEarned: null,
    });
    transaction.objectStore('coinTransactions').put({ id: 'coin', profileId, amount: 1, reason: 'all-learning', description: 'All words Learning', createdAt: now });
    await new Promise<void>((done, fail) => {
      transaction.oncomplete = () => done();
      transaction.onerror = () => fail(transaction.error);
    });
    db.close();
  });
  const open = (view: string) => page.evaluate((v) => window.dispatchEvent(new PopStateEvent('popstate', { state: { sfView: v } })), view);
  const measured = (screen: string, shotName: string, byDesign = '', inside: Locator = page.locator('body')) => measureButtons(page, screen, shotName, inside, byDesign);
  const home = async () => {
    await open('home');
    await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  };
  await open('home');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Due$/ })).toBeVisible();
  await measured('Home', 'targets-home');

  await fromHome(page, 'progress');
  await page.getByRole('button', { name: /^Learning: 3 words/ }).click();
  await expect(page.getByRole('button', { name: 'Practice Learning Words', exact: true })).toBeVisible();
  await measured('Progress', 'targets-progress');

  await page.getByRole('button', { name: 'View details for bridge', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Play audio for bridge', exact: true })).toBeVisible();
  await measured('a word\'s detail', 'targets-word');

  await home();
  await fromHome(page, 'coins');
  await expect(page.getByRole('heading', { name: 'How to Earn Coins' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Do it|Come back tomorrow)$/ }).first()).toBeVisible();
  await measured('the coin history', 'targets-coins');

  await home();
  await fromHome(page, 'calendar');
  const day = page.getByRole('button', { name: /^View details for / });
  await expect(day).toBeVisible();
  await measured('the practice calendar', 'targets-calendar', '.grid-cols-7 button');
  await day.click();
  await expect(page.getByRole('button', { name: 'Calendar', exact: true })).toBeVisible();
  await measured('a day\'s detail', 'targets-day');

  await home();
  await fromHome(page, 'settings');
  const filters = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Photo Import Filters' }) });
  await filters.getByPlaceholder('e.g., Challenge Words').fill('High Frequency Words of the second week');
  await filters.getByRole('button', { name: 'Add', exact: true }).click();
  await filters.getByPlaceholder('e.g., Challenge Words').fill('Name');
  await filters.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(filters.getByRole('button', { name: 'Remove "Name"', exact: true })).toBeVisible();
  await filters.scrollIntoViewIfNeeded();
  await measured('the import filter settings', 'targets-filters', '', filters);
});

// mw-r3lxnc9.79: the buttons of the word-list screens were sized by the padding round an icon or a line of text, 20 to 40 px high, under the app's tap
// target. Every visible button of each screen is measured, at a new phone's setting and at 72, the largest, where the headers have the least room.
test.describe('the word-list screens', () => {
  // West of UTC, where a typed test date was once read as the evening before (mw-r3lxnc9.85).
  test.use({ timezoneId: 'America/New_York' });

  test('every button of the word-list screens is at least the tap target, at 360x740 (mw-r3lxnc9.79)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await noTapGuard(page);
    await page.goto('/spell-forge/');
    await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
    await page.getByPlaceholder('Enter your name').fill('Rowan');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Start Forging!' }).click();
    await leaveTheDoor(page);

    const open = (view: string) => page.evaluate((v) => window.dispatchEvent(new PopStateEvent('popstate', { state: { sfView: v } })), view);
    const measured = (screen: string, shotName: string, inside: Locator = page.locator('body')) => measureButtons(page, screen, shotName, inside);

    await fromHome(page, 'my-words');
    await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
    await measured('Word Lists with no list', 'targets-no-list');

    await page.getByRole('button', { name: 'Create Word List' }).click();
    await expect(page.getByRole('heading', { name: 'New Word List' })).toBeVisible();
    await page.getByPlaceholder('e.g., Week 12').fill('The words of the second week of the spring term');
    await page.locator('textarea').fill('uncharacteristically\nbridge');
    // A test dated today can be recorded, and its list is not archived by recording it.
    await page.locator('input[type="date"]').fill(await page.evaluate(() => new Date().toLocaleDateString('en-CA')));
    await measured('list editor', 'targets-editor');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
    await measured('Word Lists', 'targets-lists');
    const actions = page.locator('[data-testid^="list-menu-"]');
    await actions.click();
    await measured('a list\'s menu', 'targets-menu', page.locator('[data-testid^="list-dropdown-"]'));
    await page.getByRole('button', { name: 'Record Test Results', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Record Test Results' })).toBeVisible();
    await measured('Record Test Results', 'targets-record');
    await page.getByRole('button', { name: 'Save Results', exact: true }).click();
    const unmarked = page.getByRole('heading', { name: 'Unmarked Words' }).locator('..');
    await measured('the unmarked words dialog', 'targets-unmarked', unmarked);
    await page.getByRole('button', { name: 'Save Anyway', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Practice These', exact: true })).toBeVisible();

    await open('word-lists');
    await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Test history', exact: true })).toBeVisible();
    // Recorded on its own day, the list shows that day and is not archived.
    await expect(page.getByText(`Test: ${await page.evaluate(() => new Date().toLocaleDateString())}`)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Archived' })).toHaveCount(0);
    await measured('Word Lists with a test', 'targets-lists-tested');

    await page.getByText('The words of the second week of the spring term', { exact: true }).click();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible();
    await measured('one list', 'targets-list');
    await open('word-lists');

    await page.getByRole('button', { name: 'Test history', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Test History' })).toBeVisible();
    await measured('Test History', 'targets-history');
    await page.getByRole('button', { name: 'Trouble Words', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Trouble Words' })).toBeVisible();
    await measured('Trouble Words', 'targets-trouble');
    await open('test-history');
    await page.locator('[data-testid^="test-result-"]').click();
    await expect(page.getByRole('button', { name: 'Practice These', exact: true })).toBeVisible();
    await measured('a test result', 'targets-result');

    await open('word-lists');
    await actions.click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await measured('the delete-list dialog', 'targets-delete-list', page.getByTestId('delete-confirm-dialog'));
  });
});

// mw-r3lxnc9.95: with the High Visibility sizes (text 32 px, tap target 72 px, letter spacing 0.15em) New Word List's heading row and the update bar ran
// off a 360 px phone. At the default sizes each stays one row at 390.
async function newPhone(page: Page): Promise<void> {
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
}

async function tapHighVisibility(page: Page): Promise<void> {
  await fromHome(page, 'settings');
  await page.getByRole('button', { name: /High Visibility/ }).click();
  await expect
    .poll(() => page.evaluate(() => ['--sf-font-size', '--sf-tap-target-size', '--sf-letter-spacing'].map((name) => document.documentElement.style.getPropertyValue(name))))
    .toEqual(['32px', '72px', '0.15em']);
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
}

/** Each element of a row and every element inside it: its box, and the words broken over two lines (a word whose letters stand on more than one). */
async function measureRow(row: Locator) {
  await row.page().evaluate(() => document.getAnimations().forEach((animation) => animation instanceof CSSTransition && animation.finish()));
  return row.evaluate((el) => {
    const broken: string[] = [];
    const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      for (const word of node.textContent!.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index!);
        range.setEnd(node, word.index! + word[0].length);
        if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) broken.push(word[0]);
      }
    }
    const children = [...el.querySelectorAll('*')].map((child) => {
      const { left, right, top, bottom, width, height } = child.getBoundingClientRect();
      return { name: `${child.tagName} ${child.textContent}`, tag: child.tagName, left, right, top, bottom, width, height };
    });
    const box = document.querySelector('[data-scroll-box]')!;
    return { children, broken, over: box.scrollWidth - box.clientWidth, page: document.documentElement.scrollWidth };
  });
}

/** Whether the boxes all stand side by side on one row: each one's middle is at the same height. */
const oneRow = (boxes: { top: number; bottom: number }[]) => {
  const middles = boxes.map((box) => (box.top + box.bottom) / 2);
  return Math.max(...middles) - Math.min(...middles) <= 2;
};

async function openNewWordList(page: Page): Promise<Locator> {
  await fromHome(page, 'my-words');
  await page.getByRole('button', { name: 'Create Word List' }).click();
  const heading = page.getByRole('heading', { name: 'New Word List' });
  await expect(heading).toBeVisible();
  return heading.locator('..');
}

test('New Word List\'s heading row is inside a 360x740 phone at High Visibility sizes, with nothing to slide sideways (mw-r3lxnc9.95)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await newPhone(page);
  await tapHighVisibility(page);
  const row = await openNewWordList(page);

  const measured = await measureRow(row);
  expect.soft(measured.over, 'the scroll box').toBe(0);
  expect.soft(measured.page, 'the page').toBeLessThanOrEqual(360);
  expect.soft(measured.broken, 'words broken over two lines').toEqual([]);
  expect(measured.children.map((child) => child.name)).toEqual(['BUTTON Cancel', 'H1 New Word List', 'BUTTON Save']);
  for (const child of measured.children) {
    expect.soft(child.left, child.name).toBeGreaterThanOrEqual(0);
    expect.soft(child.right, child.name).toBeLessThanOrEqual(360);
    if (child.tag !== 'BUTTON') continue;
    expect.soft(child.width, `${child.name}: wide`).toBeGreaterThanOrEqual(72);
    expect.soft(child.height, `${child.name}: high`).toBeGreaterThanOrEqual(72);
  }
  await shot(page, 'new-list-large-360');
});

test('New Word List\'s heading row is one line at 390 at the default sizes (mw-r3lxnc9.95)', async ({ page }) => {
  await newPhone(page);
  const row = await openNewWordList(page);

  const measured = await measureRow(row);
  expect(measured.children).toHaveLength(3);
  expect(oneRow(measured.children)).toBe(true);
  // one button high (the heading's words may stand on two lines inside it), and Save at the row's right end
  expect((await row.boundingBox())!.height).toBeLessThanOrEqual(56);
  expect(Math.abs(measured.children[2].right - (390 - 16))).toBeLessThanOrEqual(1);
  await shot(page, 'new-list-390');
});

/**
 * A newer build waiting, which the preview cannot make (one build is served, and the phone specs block workers): the browser's registration is
 * answered by a stand-in that holds a waiting worker, and the changelog cannot be read, so the app's own code offers the build (start-updates.ts).
 */
async function aBuildWaits(page: Page): Promise<Locator> {
  await page.route('**/changelog.json*', (route) => route.abort());
  await page.addInitScript(() => {
    const worker = { scriptURL: new URL('/spell-forge/sw.js', location.href).href, state: 'installed', postMessage() {}, addEventListener() {}, removeEventListener() {} };
    const registration = Object.assign(new EventTarget(), { waiting: worker, installing: null, active: worker, update: () => Promise.resolve() });
    Object.defineProperty(navigator.serviceWorker, 'controller', { get: () => worker });
    navigator.serviceWorker.register = () => Promise.resolve(registration as unknown as ServiceWorkerRegistration);
  });
  return page.getByRole('status').filter({ hasText: 'A new version of Kestrel is ready.' });
}

test('the update bar is inside a 360x740 phone at High Visibility sizes (mw-r3lxnc9.95, .96)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const bar = await aBuildWaits(page);
  await newPhone(page);
  await expect(bar).toBeVisible();
  await tapHighVisibility(page);
  await expect(bar).toBeVisible();

  const measured = await measureRow(bar);
  expect.soft(measured.page, 'the page').toBeLessThanOrEqual(360);
  expect.soft(measured.broken, 'words broken over two lines').toEqual([]);
  expect(measured.children.filter((child) => child.tag === 'BUTTON').map((child) => child.name)).toEqual(['BUTTON Update now', 'BUTTON Later']);
  expect(measured.children.map((child) => child.name)).toContain('SPAN A new version of Kestrel is ready.');
  for (const child of measured.children) {
    expect.soft(child.left, child.name).toBeGreaterThanOrEqual(0);
    expect.soft(child.right, child.name).toBeLessThanOrEqual(360);
    if (child.tag === 'BUTTON') expect.soft(child.height, `${child.name}: high`).toBeGreaterThanOrEqual(72);
  }
  await shot(page, 'update-bar-large-360');
});

test('the update bar is one row at 390 at the default sizes (mw-r3lxnc9.95, .96)', async ({ page }) => {
  const bar = await aBuildWaits(page);
  await newPhone(page);
  await expect(bar).toBeVisible();

  const measured = await measureRow(bar);
  const pieces = measured.children.filter((child) => child.tag === 'SPAN' || child.tag === 'BUTTON');
  expect(pieces).toHaveLength(3);
  expect(oneRow(pieces)).toBe(true);
  // as before: the sentence in three lines at most beside the buttons, 8 px above and below
  expect((await bar.boundingBox())!.height).toBeLessThanOrEqual(76);
  await shot(page, 'update-bar-390');
});

// The story's sweep of the other heading and word rows found three that ran off at the same sizes: the marks' legend on Record Test Results, a long word
// with its date on Trouble Words, and Conversations' heading row.
test('Record Test Results, Trouble Words and Conversations have nothing to slide sideways at High Visibility sizes, at 360x740 (mw-r3lxnc9.95)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await newPhone(page);
  const open = (view: string) => page.evaluate((v) => window.dispatchEvent(new PopStateEvent('popstate', { state: { sfView: v } })), view);
  const sideways = async (screen: string) => {
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation instanceof CSSTransition && animation.finish()));
    const over = await page.locator('[data-scroll-box]').evaluate((box) => box.scrollWidth - box.clientWidth);
    expect.soft(over, screen).toBe(0);
  };
  await tapHighVisibility(page);
  await openNewWordList(page);
  await page.getByPlaceholder('e.g., Week 12').fill('Week 1');
  await page.locator('textarea').fill('uncharacteristically\nbridge');
  await page.locator('input[type="date"]').fill(await page.evaluate(() => new Date().toLocaleDateString('en-CA')));
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await page.locator('[data-testid^="list-menu-"]').click();
  await page.getByRole('button', { name: 'Record Test Results', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Record Test Results' })).toBeVisible();
  await sideways('Record Test Results');
  await page.getByRole('button', { name: 'Save Results', exact: true }).click();
  await page.getByRole('button', { name: 'Save Anyway', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Practice These', exact: true })).toBeVisible();

  await open('word-lists');
  await page.getByRole('button', { name: 'Test history', exact: true }).click();
  await page.getByRole('button', { name: 'Trouble Words', exact: true }).click();
  await expect(page.getByText('uncharacteristically', { exact: true })).toBeVisible();
  await sideways('Trouble Words');

  await open('conversations');
  await expect(page.getByRole('heading', { name: 'Conversations' })).toBeVisible();
  await sideways('Conversations');
});

/**
 * A date field's room. The browser draws its text and calendar icon itself, in a shadow tree the page cannot reach, so the parts' boxes are read
 * through the DevTools protocol: `content` is the field's content box, `texts` the two dates it shows as plain words in its font and letter spacing,
 * `icon` the calendar icon with its margin, and `drawn` how far the year the browser drew runs past the box its text is clipped to.
 */
async function measureDateField(field: Locator) {
  const measured = await field.evaluate((input) => {
    const style = getComputedStyle(input);
    const words = document.createElement('span');
    Object.assign(words.style, {
      position: 'absolute', whiteSpace: 'nowrap', fontFamily: style.fontFamily, fontSize: style.fontSize,
      fontWeight: style.fontWeight, letterSpacing: style.letterSpacing,
    });
    document.body.append(words);
    const texts = ['12/28/2026', 'mm/dd/yyyy'].map((text) => {
      words.textContent = text;
      return { text, width: words.getBoundingClientRect().width };
    });
    words.remove();
    const content = input.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
    return { texts, content, height: input.getBoundingClientRect().height };
  });

  const cdp = await field.page().context().newCDPSession(field.page());
  type Node = { nodeId: number; attributes?: string[]; children?: Node[]; shadowRoots?: Node[] };
  const parts = new Map<string, number>();
  const walk = (node: Node) => {
    const at = node.attributes?.indexOf('pseudo') ?? -1;
    if (at >= 0) parts.set(node.attributes![at + 1], node.nodeId);
    [...(node.children ?? []), ...(node.shadowRoots ?? [])].forEach(walk);
  };
  walk((await cdp.send('DOM.getDocument', { depth: -1, pierce: true })).root);
  const box = async (pseudo: string) => {
    const nodeId = parts.get(pseudo);
    expect(nodeId, pseudo).toBeDefined();
    return (await cdp.send('DOM.getBoxModel', { nodeId: nodeId! })).model;
  };
  const icon = await box('-webkit-calendar-picker-indicator');
  const clip = await box('-webkit-datetime-edit');
  const year = await box('-webkit-datetime-edit-year-field');
  await cdp.detach();
  // a quad is x1,y1,x2,y2,...: its width runs from the first corner to the second
  return { ...measured, icon: icon.margin[2] - icon.margin[0], drawn: year.border[2] - clip.content[2] };
}

// mw-r3lxnc9.115: at the High Visibility sizes the Test Date field's own "mm/dd/yyyy" was cut off under its calendar icon.
test('New Word List\'s Test Date has room for its date at High Visibility sizes, at 360x740 (mw-r3lxnc9.115)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await newPhone(page);
  await tapHighVisibility(page);
  await openNewWordList(page);
  const field = page.locator('input[type="date"]');
  await field.scrollIntoViewIfNeeded();

  for (const [state, value] of [['empty', ''], ['filled', '2026-12-28']]) {
    await field.fill(value);
    const room = await measureDateField(field);
    for (const { text, width } of room.texts) {
      expect.soft(width + room.icon, `${state}: ${text} (${width}) and the icon (${room.icon}) in ${room.content}`).toBeLessThanOrEqual(room.content);
    }
    expect.soft(room.drawn, `${state}: the year runs past its box`).toBeLessThanOrEqual(0.5);
    expect.soft(room.height, `${state}: high`).toBeGreaterThanOrEqual(72);
    await shot(page, `test-date-large-360-${state}`);
  }
});

test('New Word List\'s Test Date looks as before at 390 at the default sizes (mw-r3lxnc9.115)', async ({ page }) => {
  await newPhone(page);
  await openNewWordList(page);
  const field = page.locator('input[type="date"]');

  const style = await field.evaluate((input) => {
    const { paddingLeft, paddingRight, letterSpacing, fontSize } = getComputedStyle(input);
    return { paddingLeft, paddingRight, letterSpacing, fontSize };
  });
  expect(style).toEqual({ paddingLeft: '16px', paddingRight: '16px', letterSpacing: '1.2px', fontSize: '24px' });
  expect((await measureDateField(field)).drawn).toBeLessThanOrEqual(0.5);
  await shot(page, 'test-date-390');
});
