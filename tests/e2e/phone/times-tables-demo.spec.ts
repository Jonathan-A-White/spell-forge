// tests/e2e/phone/times-tables-demo.spec.ts: the times tables demo (mw-g2cslw4.8) walked at a phone's 390x844, in a real browser, on the built app (the config's preview,
// the phone project). The walk is the taps docs/demo-times-tables.md lists for kestrel.allmymind.org, in order, with a shot of each step in shots/:
//   1 tick   Grown-ups > Math: where to start (Times tables), then Math: Times tables, tick x4            shots/demo-times-tables-1-tick.png
//   2 tile   Home > the Times tables tile                                                                  shots/demo-times-tables-2-tile.png
//   3 list   the list: x4 learning, x5 locked with its reason                                              shots/demo-times-tables-3-list.png
//   4 Learn  Learn on x4: the first card, 4 × 0 = 0                                                        shots/demo-times-tables-4-learn.png
//   4b whole "See the whole table": 13 rows with their products                                            shots/demo-times-tables-4b-whole.png
//   5 Drill  Drill on x4, answered by the number tiles                                                     shots/demo-times-tables-5-drill.png
//   6 Fill   Fill on x4: a product tile placed in its row                                                  shots/demo-times-tables-6-fill.png
//   7 wrong  Math: 2 × 4 answered wrongly, with "Practice the x4 table" offered                            shots/demo-times-tables-7-wrong.png
//   7b visualize  "Visualize it": the playground opens on 2 × 4 = 8                                          shots/demo-times-tables-7b-visualize.png
//   7c pulled  the corner pulled one row down: 3 × 4 = 12; Done puts him back on the feedback              shots/demo-times-tables-7c-pulled.png
//   8 landing  "Practice the x4 table": x4 opens in Drill with 2 × 4 ringed (the row '4 × 2')               shots/demo-times-tables-8-landing.png
//
// Math asks the times tables a fact at a time from a seed, so the walk answers each question that is not 2 × 4 with "Not sure" and goes on until 2 × 4 comes (every fact of x4
// is asked once before one is repeated, so it comes within 26 questions).
//
// Run: npx playwright test tests/e2e/phone/times-tables-demo.spec.ts --project=phone (npm run test:phone -- tests/e2e/phone/times-tables-demo.spec.ts; it builds the app and serves it on this worktree's own port).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';
import { TIMES_TABLES, mathsGraph } from '../../../src/learn/maths';
import { VIEW_WIDTH, pegCenter, type Fact } from '../../../src/worlds/maths/playground/array-board';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

const PIN = '2468';
const pin = async (page: Page, digits: string): Promise<void> => {
  for (const digit of digits) await page.getByRole('button', { name: digit, exact: true }).click();
};

async function fitsThePhone(page: Page): Promise<void> {
  const widths = await page.evaluate(() => ({ window: window.innerWidth, page: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  expect(widths.window).toBe(390);
  expect(widths.page).toBeLessThanOrEqual(widths.window);
  expect(widths.body).toBeLessThanOrEqual(widths.window);
}

/** A step's shot, once the screen sits inside the window. */
async function step(page: Page, name: string): Promise<void> {
  await fitsThePhone(page);
  await shot(page, `demo-times-tables-${name}`);
}

/**
 * Leaves times-tables the one topic Math is learning: every other topic is solid on the phone (written the way the Maths keep writes it), so a sitting asks the tables
 * alone and 2 × 4 comes within a few questions instead of among the other topics'. A grown-up's "Where to start" does the same for the topics under the one he picks.
 */
async function onlyTheTablesLeft(page: Page, others: readonly string[]): Promise<void> {
  await page.evaluate(async (ids) => {
    const profileId = await new Promise<string>((resolve, reject) => {
      const open = indexedDB.open('SpellForgeDB');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const all = open.result.transaction('profiles').objectStore('profiles').getAll();
        all.onerror = () => reject(all.error);
        all.onsuccess = () => resolve((all.result[0] as { id: string }).id);
      };
    });
    const states = ids.map((id) => [id, { level: 'solid', since: Date.now(), how: 'e2e' }]);
    localStorage.setItem(`sf-maths-graph:${profileId}`, JSON.stringify(states));
  }, others);
}

/** Answers by the number tiles of Drill: one tap for each digit (the tiles are the first buttons of that name inside the open form). */
async function byTiles(form: Locator, answer: string): Promise<void> {
  for (const digit of answer) await form.getByRole('button', { name: digit, exact: true }).click();
}

/** Where the corner peg of a fact is on the screen, in CSS pixels. */
async function pegOn(page: Page, fact: Fact): Promise<{ x: number; y: number }> {
  const box = (await page.getByRole('dialog').getByRole('img').first().boundingBox())!;
  const at = pegCenter(fact, box.width / VIEW_WIDTH);
  return { x: box.x + at.x, y: box.y + at.y };
}

/**
 * Taps "Visualize it" and waits for the playground it opens on 2 × 4. Once, on yoga, that wait ran out its 20 s with the dialog never there (mw-g2cslw4.102 saw it, and
 * mw-g2cslw4.104 could not make it happen again in 25 walks, 5 idle and 20 beside 4 busy loops), so a tap that opened nothing is made once more and written on the test
 * as an annotation with what the page showed, so a lost tap is seen in the report and not hidden. A second miss fails the walk as before.
 */
async function openThePlayground(page: Page): Promise<Locator> {
  const playground = page.getByRole('dialog', { name: /Playground: 2 × 4/ });
  for (let tap = 1; ; tap += 1) {
    await page.getByRole('button', { name: 'Visualize it' }).click();
    try {
      await expect(playground).toBeVisible({ timeout: 5_000 });
      return playground;
    } catch (error) {
      if (tap >= 2 || (await playground.count()) > 0) throw error; // a dialog that is there but late is not tapped for again
      const seen = await page.evaluate(() => ({ dialogs: document.querySelectorAll('dialog').length, text: document.body.innerText.slice(0, 300) }));
      test.info().annotations.push({ type: 'lost tap on Visualize it', description: JSON.stringify(seen) });
    }
  }
}

test('the times tables demo: tick, tile, list, Learn, Drill, Fill, a wrong 2 × 4, the playground and the landing in Drill, at 390x844', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);

  // --- A new child is welcomed, then Home ---
  await page.goto('/spell-forge/');
  await expect(page.getByRole('heading', { name: 'Welcome to Kestrel!' })).toBeVisible();
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  // --- 1 tick: Grown-ups (the PIN gate, set the first time) > Math: where to start (so Math asks the tables) > Math: Times tables, tick x4 ---
  await fromHome(page, 'homework-tutor');
  await expect(page.getByRole('heading', { name: 'Tutor', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByRole('heading', { name: 'Choose a 4-digit PIN' })).toBeVisible();
  await pin(page, PIN);
  await expect(page.getByRole('heading', { name: 'Type it again' })).toBeVisible();
  await pin(page, PIN);
  await expect(page.getByRole('heading', { name: 'Pick a question' })).toBeVisible();
  await page.getByLabel('Your answer').fill('pasta');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Grown-ups', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Math: where to start' }).click();
  await page.getByRole('searchbox', { name: 'Search the topics' }).fill('Times tables');
  await page.getByRole('button', { name: 'Times tables', exact: true }).click();
  await page.getByRole('button', { name: 'Start here' }).click();
  await expect(page.getByTestId('where-to-start-message')).toHaveText('Rowan will start at Times tables.');
  await page.getByRole('button', { name: 'Math: where to start' }).click();

  await page.getByRole('button', { name: 'Math: Times tables' }).click();
  const x1 = page.getByRole('checkbox', { name: '×1 table' });
  const x4 = page.getByRole('checkbox', { name: '×4 table' });
  await expect(x1).toBeChecked(); // placing him at Times tables opens x1 alone
  await x4.check();
  await expect(x4).toBeChecked();
  await x1.uncheck(); // only x4 is open, so Math asks x4's facts
  await expect(x1).not.toBeChecked();
  await expect(x4).toBeChecked();
  await x4.scrollIntoViewIfNeeded();
  await onlyTheTablesLeft(page, mathsGraph.nodes.map((node) => node.id).filter((id) => id !== TIMES_TABLES));
  await step(page, '1-tick');

  // --- Back to Home (Grown-ups to the Tutor, the Tutor to Home) ---
  await page.getByRole('button', { name: /Back/ }).click();
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();

  // --- 2 tile: Home's Times tables tile ---
  // the picture is of Home with the tile in view; the tap itself goes through the helper
  const tile = page.getByRole('button', { name: /^Times tables/ });
  await tile.scrollIntoViewIfNeeded();
  await expect(tile).toBeVisible();
  await step(page, '2-tile');
  await fromHome(page, 'times-tables');
  await expect(page.getByRole('heading', { name: 'Times tables' })).toBeVisible();

  // --- 3 list: x4 learning (the grown-up's tick), x5 locked with the reason ---
  const list = page.getByRole('list', { name: 'Times tables' });
  await expect(list.getByRole('listitem')).toHaveCount(13);
  await expect(page.getByTestId('table-4')).toContainText('Learning');
  await expect(page.getByTestId('table-4')).toContainText('You know 0 of 13. 4 more right in Math.');
  await expect(page.getByTestId('table-5')).toContainText('Locked');
  await expect(page.getByTestId('table-5')).toContainText('Opens when x2 is solid');
  await expect(page.getByTestId('table-5').getByRole('button')).toHaveCount(0);
  await step(page, '3-list');

  // --- 4 Learn: x4's first card, then its whole table, 13 rows with their products ---
  await page.getByRole('button', { name: 'Learn the ×4 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 4 times table' })).toBeVisible();
  await expect(page.getByTestId('learn-fact')).toHaveText('4 × 0 = 0');
  await step(page, '4-learn');
  await page.getByRole('button', { name: 'See the whole table' }).click();
  const rows = page.getByRole('list', { name: 'The 4 times table' }).getByRole('listitem');
  await expect(rows).toHaveCount(13);
  await expect(rows.nth(7)).toContainText('4 × 7');
  await expect(rows.nth(7)).toContainText('28');
  await step(page, '4b-whole');
  await page.getByRole('button', { name: 'Go back' }).click();

  // --- 5 Drill: tap a row, answer 4 × 3 by the number tiles; the row fills with its product ---
  await page.getByRole('button', { name: 'Drill the ×4 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 4 times table' })).toBeVisible();
  const drillRows = page.getByRole('list', { name: 'Drill the 4 times table' });
  await expect(drillRows.getByRole('listitem')).toHaveCount(13);
  await expect(drillRows).not.toContainText('= 12'); // Drill blanks the products
  await drillRows.getByTestId('row-4 × 3').getByRole('button').click();
  const asked = page.locator('form');
  await expect(asked).toContainText('4 × 3 = ?');
  await byTiles(asked, '12');
  await asked.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByTestId('drill-note')).toHaveText('✓ Right! 4 × 3 = 12. Well done.'); // the tick is the banner's mark (mw-g2cslw4.24)
  await expect(drillRows.getByTestId('row-4 × 3')).toContainText('= 12');
  await step(page, '5-drill');
  await page.getByRole('button', { name: 'Go back' }).click();

  // --- 6 Fill: a product tile, then the row it belongs in ---
  await page.getByRole('button', { name: 'Fill the ×4 table' }).click();
  await expect(page.getByRole('heading', { name: 'The 4 times table' })).toBeVisible();
  const fillRows = page.getByRole('list', { name: 'Fill the 4 times table' });
  await expect(fillRows.getByRole('listitem')).toHaveCount(13);
  const tiles = page.getByRole('list', { name: 'Tiles' });
  await tiles.getByRole('button', { name: '8', exact: true }).click();
  await fillRows.getByTestId('row-4 × 2').getByRole('button').click();
  await expect(fillRows.getByTestId('row-4 × 2')).toContainText('= 8');
  await tiles.getByRole('button', { name: '36', exact: true }).click();
  await fillRows.getByTestId('row-4 × 9').getByRole('button').click();
  await expect(fillRows.getByTestId('row-4 × 9')).toContainText('= 36');
  await step(page, '6-fill');

  // --- Back to Home, then Math ---
  await page.getByRole('button', { name: 'Go back' }).click();
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await fromHome(page, 'math');
  await expect(page.getByRole('heading', { name: 'Math' })).toBeVisible();

  // --- 7 wrong: Math asks x4's facts; every one but 2 × 4 is passed with "Not sure"; 2 × 4 is answered 9 ---
  // The problem is drawn as text (type, hear, do) or as a picture titled with it (see).
  const problem = (text: string) => page.getByText(text, { exact: true }).or(page.getByRole('img', { name: text, exact: true })).first();
  const notSure = page.getByRole('button', { name: 'Not sure' });
  for (let asks = 0; asks < 80; asks += 1) {
    await expect(notSure).toBeVisible();
    if ((await problem('2 × 4 = ?').count()) > 0) break;
    await notSure.click();
    await page.getByRole('button', { name: 'Next' }).click();
  }
  await expect(problem('2 × 4 = ?')).toBeVisible();
  const box = page.getByRole('textbox', { name: 'Your answer' });
  if ((await box.count()) > 0) await box.fill('9');
  else await byTiles(page.locator('form'), '9');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Not quite yet' })).toBeVisible();
  const practice = page.getByRole('button', { name: 'Practice the x4 table' });
  await expect(practice).toBeVisible();
  await practice.scrollIntoViewIfNeeded();
  await step(page, '7-wrong');

  // --- 7b visualize: "Visualize it" opens the playground on 2 × 4 = 8; 7c pulled: the corner pulled down a row makes 3 × 4 = 12; Done comes back to the feedback ---
  const playground = await openThePlayground(page);
  await expect(playground).toHaveAttribute('data-arrival', 'done');
  const factShown = page.getByTestId('playground-fact');
  await expect(factShown).toHaveText('2 × 4 = 8');
  await step(page, '7b-visualize');
  const corner = await pegOn(page, { rows: 2, cols: 4 });
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  const pulled = await pegOn(page, { rows: 3, cols: 4 });
  await page.mouse.move(pulled.x, pulled.y, { steps: 6 });
  await expect(factShown).toHaveText('3 × 4 = 12');
  await page.mouse.up();
  await expect(factShown).toHaveText('3 × 4 = 12');
  await step(page, '7c-pulled');
  await playground.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Not quite yet' })).toBeVisible();
  await expect(practice).toBeVisible();
  await practice.scrollIntoViewIfNeeded();

  // --- 8 landing: x4 opens in Drill with 2 × 4 (the row '4 × 2') ringed, and no product shown ---
  await practice.click();
  await expect(page.getByRole('heading', { name: 'The 4 times table' })).toBeVisible();
  const landed = page.getByRole('list', { name: 'Drill the 4 times table' });
  await expect(landed.getByRole('listitem')).toHaveCount(13);
  await expect(landed.getByTestId('row-4 × 2')).toHaveAttribute('data-ringed', 'true');
  await expect(landed.locator('[data-ringed]')).toHaveCount(1);
  await expect(landed.getByTestId('row-4 × 2')).toContainText('= ?');
  await landed.getByTestId('row-4 × 2').scrollIntoViewIfNeeded();
  await step(page, '8-landing');

  expect(pageErrors).toEqual([]);
});
