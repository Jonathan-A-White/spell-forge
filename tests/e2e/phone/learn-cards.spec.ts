// tests/e2e/phone/learn-cards.spec.ts: Learn's sitting (mw-r3lxnc9.15; docs/make-it-stick.md, screens 1 to 4 and 6) on three phones, 360x740, 390x844 and 412x915, in a real browser, on the built
// app (the config's preview, the phone project). A child with ×3 open walks its sitting from the first look card to the end, "Not yet" once and one fact missed three times on the pad; every card and
// the end fit with nothing to scroll and nothing under the Ask button, every large button and tile is at least a tap target, the card he flips is the same height throughout, and the dots are in the
// heading's row. Then the widest picture (4 × 12), the tallest (12 × 1) and the longest fact (12 × 12) fit too, and so does the end of a sitting he was worn out in. Shots, for each width:
// shots/learn-cards-<width>-show, -ask, -flipped, -pad, -mend and -end.png (and -tricky, -end-ticks, -tired, -widest, -tallest, -most and -most-mend).
//
// Run: npm run test:phone -- learn-cards (it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ serviceWorkers: 'block' });

/** ×3 with nothing marked, ×12 with rows 1 and 12 left to learn, ×4 with row 12 alone and ×2 with row 6, where the Maths keep puts them; and four facts at know it, where his facts are kept. */
async function keepTheTables(page: Page): Promise<void> {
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
    const allBut = (...left: number[]) => ({ rows: Object.fromEntries(Array.from({ length: 13 }, (_, row) => row).filter((row) => !left.includes(row)).map((row) => [String(row), 'known'])) });
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [2, 3, 4, 12], tablePath: { '2': allBut(6), '4': allBut(12), '12': allBut(1, 12) } }));
    const knowIt = { last: [true], review: { step: 1, next: 1, lastWhen: 0 } };
    localStorage.setItem(`sf-maths-facts:${profileId}`, JSON.stringify({ facts: { '0x2': knowIt, '2x2': knowIt, '2x7': knowIt, '2x9': knowIt }, times: {} }));
  });
}

/** As on another day with nothing left over: the meetings Learn has kept are dropped, and read again when he leaves the cards (two sittings a day at most, and facts begun come first). */
async function forgetMeetings(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) if (key.startsWith('sf-maths-meets')) localStorage.removeItem(key);
  });
}

/** The card at rest: its turn, or its arrival, is over. */
async function atRest(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
}

/** Nothing scrolls, in the page or in the Shell's box, and every part of the screen is inside the window and above the Ask button; the fact and the coins are inside the card. */
async function cardFits(page: Page, what: string, heights: Set<number>): Promise<void> {
  await atRest(page);
  const seen = await page.evaluate(() => {
    const box = document.querySelector('[data-scroll-box]') as HTMLElement;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { name: el.getAttribute('aria-label') ?? el.textContent ?? el.tagName, left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height };
    };
    const card = document.querySelector('[data-testid="learn-card"], [data-testid="learn-over"]') as HTMLElement;
    return {
      scroll: [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight, document.documentElement.scrollWidth - window.innerWidth, document.documentElement.scrollHeight - window.innerHeight],
      parts: [...box.querySelectorAll('button, h1, p')].map(rect),
      ask: rect(document.querySelector('[aria-label="Ask the tutor"]') as HTMLElement),
      card: rect(card),
      inCard: [...card.querySelectorAll('[data-testid="learn-fact"], svg')].map(rect),
      width: window.innerWidth,
    };
  });
  for (const over of seen.scroll) expect(over, `${what}: nothing to scroll`).toBeLessThanOrEqual(0);
  for (const part of seen.parts) {
    expect(part.left, `${what}: ${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.right, `${what}: ${part.name} inside the window`).toBeLessThanOrEqual(seen.width);
    expect(part.top, `${what}: ${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.bottom, `${what}: ${part.name} above the Ask button`).toBeLessThanOrEqual(seen.ask.top);
  }
  for (const part of seen.inCard) {
    expect(part.left, `${what}: ${part.name} inside the card`).toBeGreaterThanOrEqual(seen.card.left);
    expect(part.right, `${what}: ${part.name} inside the card`).toBeLessThanOrEqual(seen.card.right);
    expect(part.top, `${what}: ${part.name} inside the card`).toBeGreaterThanOrEqual(seen.card.top);
    expect(part.bottom, `${what}: ${part.name} inside the card`).toBeLessThanOrEqual(seen.card.bottom);
  }
  heights.add(Math.round(seen.card.height));
  expect([...heights], `${what}: the card is the height of every card before it`).toHaveLength(1);
}

/** A large button is at least the tap target the app sets, both ways. */
async function isLarge(page: Page, name: string): Promise<void> {
  const target = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')) || 48);
  const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
  expect(box.height, `${name} is a tap target high`).toBeGreaterThanOrEqual(target);
  expect(box.width, `${name} is a tap target wide`).toBeGreaterThanOrEqual(target);
}

/** The pad's card, or the mend: nothing scrolls, every part is inside the window and above the Ask button, and every tile and button of the card is at least the tap target both ways. */
async function padFits(page: Page, what: string): Promise<void> {
  await atRest(page);
  const seen = await page.evaluate(() => {
    const box = document.querySelector('[data-scroll-box]') as HTMLElement;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { name: el.getAttribute('aria-label') ?? el.textContent ?? el.tagName, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    return {
      scroll: [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight, document.documentElement.scrollWidth - window.innerWidth, document.documentElement.scrollHeight - window.innerHeight],
      parts: [...box.querySelectorAll('button, h1, p, output')].map(rect),
      tiles: [...box.querySelectorAll('[data-testid="do-card"] button')].map(rect),
      target: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')) || 48,
      ask: rect(document.querySelector('[aria-label="Ask the tutor"]') as HTMLElement),
      width: window.innerWidth,
    };
  });
  for (const over of seen.scroll) expect(over, `${what}: nothing to scroll`).toBeLessThanOrEqual(0);
  for (const part of seen.parts) {
    expect(part.left, `${what}: ${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.right, `${what}: ${part.name} inside the window`).toBeLessThanOrEqual(seen.width);
    expect(part.top, `${what}: ${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.bottom, `${what}: ${part.name} above the Ask button`).toBeLessThanOrEqual(seen.ask.top);
  }
  // the speaker, the ten digits, Undo and Check (or Show me)
  expect(seen.tiles, `${what}: the card's tiles`).toHaveLength(13);
  for (const tile of seen.tiles) {
    expect(tile.height, `${what}: ${tile.name} is a tap target high`).toBeGreaterThanOrEqual(seen.target);
    expect(tile.width, `${what}: ${tile.name} is a tap target wide`).toBeGreaterThanOrEqual(seen.target);
  }
}

/** The answer to the fact the pad's card or the mend holds. */
async function answerOnCard(page: Page): Promise<string> {
  const text = await page.getByTestId('do-card').getByText(/ × /).innerText();
  const [, a, b] = /(\d+) × (\d+)/.exec(text)!;
  return String(Number(a) * Number(b));
}

async function typeIn(page: Page, digits: string): Promise<void> {
  for (const digit of digits) await page.getByRole('group', { name: 'Number pad' }).getByRole('button', { name: digit, exact: true }).click();
}

/** A right answer on the pad, and the tap that moves on, in the page itself: the card may have moved on by then, and the last one is gone. */
async function rightOnThePad(page: Page): Promise<void> {
  await typeIn(page, await answerOnCard(page));
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="do-card"]:has([data-testid="do-tick"])')?.click());
  await expect(page.getByTestId('do-tick')).toHaveCount(0);
}

/**
 * The rest of a sitting, to its end or until `stop`: each card flipped is got, and each one the pad asks is answered, but for the facts `misses` names ('3 × 1'), which are met with "Show me" and
 * tapped in. `each` sees every card first.
 */
async function toTheEnd(page: Page, { misses = [], stop = async () => false, each = async () => undefined }: { misses?: string[]; stop?: () => Promise<boolean>; each?: () => Promise<void> } = {}): Promise<void> {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const over = page.getByTestId('learn-over');
  while ((await over.count()) === 0 && !(await stop())) {
    await each();
    if ((await page.getByTestId('do-card').count()) > 0) {
      const text = await page.getByTestId('do-card').getByText(/ × /).innerText();
      if ((await page.getByText('Tap it in.').count()) > 0) await typeIn(page, await answerOnCard(page));
      else if (misses.includes(text.replace(' = ?', ''))) await button('Show me').click();
      else await rightOnThePad(page);
      continue;
    }
    if ((await button('My turn').count()) > 0) await button('My turn').click();
    await button('Flip').click();
    await button('I got it').click();
  }
}

for (const size of [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
]) {
  test(`Learn's cards fit the phone from the first to the end, at ${size.width}x${size.height}`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.setViewportSize(size);
    await noTapGuard(page);
    await page.goto('/spell-forge/');
    await page.getByPlaceholder('Enter your name').fill('Rowan');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Start Forging!' }).click();
    await leaveTheDoor(page);
    await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
    await keepTheTables(page);
    await fromHome(page, 'times-tables');

    const heights = new Set<number>();
    const fits = (what: string): Promise<void> => cardFits(page, what, heights);
    const fact = page.getByTestId('learn-fact');
    const keepShot = async (name: string): Promise<void> => shot(page, `learn-cards-${size.width}-${name}`);
    const button = (name: string) => page.getByRole('button', { name, exact: true });

    const doCard = page.getByTestId('do-card');
    const dots = page.getByTestId('learn-dot');

    // --- the first fact of ×3, 3 × 1 (3 × 0 is a rule, not taught), three rows of one coin; "Not yet" shows it to be tapped in, and then the next card comes ---
    await button('Learn the ×3 table').click();
    await expect(fact).toHaveText('3 × 1 = 3');
    await expect(page.getByRole('listitem')).toHaveCount(0);
    await expect(page.locator('[data-coin]')).toHaveCount(3);
    await expect(dots).toHaveCount(2);
    // the dots are at the end of the heading's row, whole in the window
    const heading = (await page.getByRole('heading', { name: 'The 3 times table' }).boundingBox())!;
    for (const dot of await dots.all()) {
      const box = (await dot.boundingBox())!;
      expect(box.x).toBeGreaterThan(heading.x + heading.width);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      expect(box.y).toBeGreaterThanOrEqual(heading.y);
      expect(box.y + box.height).toBeLessThanOrEqual(heading.y + heading.height);
    }
    await isLarge(page, 'My turn');
    await fits('the first card');
    await button('My turn').click();
    await expect(fact).toHaveText('3 × 1 = ?');
    await isLarge(page, 'Flip');
    await fits('asked');
    await page.getByTestId('learn-card').click();
    await expect(fact).toHaveText('3 × 1 = 3');
    await isLarge(page, 'I got it');
    await isLarge(page, 'Not yet');
    await fits('flipped');
    await button('Not yet').click();
    await expect(doCard).toContainText('3 × 1 = 3');
    await expect(page.getByText('Tap it in.')).toBeVisible();
    await padFits(page, 'the mend after Not yet');
    await typeIn(page, '3');

    // --- a fact he knows, asked cold, then the new one on the pad: missed, tapped in, and the second new fact stands between it and its next asking ---
    await expect(doCard).toContainText('3 × 0 = ?');
    await padFits(page, 'a fact he knows');
    await rightOnThePad(page);
    await expect(doCard).toContainText('3 × 1 = ?');
    await typeIn(page, '1');
    await padFits(page, 'the pad with a digit in the box');
    await button('Undo').click();
    await button('Show me').click();
    await expect(page.getByText('Tap it in.')).toBeVisible();
    await padFits(page, 'the mend after a miss');
    await typeIn(page, '3');
    await expect(fact).toHaveText('3 × 2 = 6');
    await fits('the second new fact');
    await button('My turn').click();
    await expect(page.getByText('Say it. Then flip.')).toBeVisible();
    await fits('the second new fact asked');
    await button('Flip').click();
    await fits('the second new fact flipped');
    await button('I got it').click();

    // --- the third miss of 3 × 1: the kind line stands over its last mend, all of it still in the window; the sitting goes on to its end, with one tick of two ---
    const tricky = page.getByText('This one is tricky. It comes back another day.');
    await toTheEnd(page, { misses: ['3 × 1'], stop: async () => (await tricky.count()) > 0, each: async () => expect(page.getByTestId('learn-dot')).toHaveCount(2) });
    await expect(doCard).toContainText('3 × 1 = 3');
    await padFits(page, 'the mend of a fact put down');
    await keepShot('tricky');
    await toTheEnd(page);
    await expect(page.getByText('You worked on 2 facts.')).toBeVisible();
    await expect(page.getByTestId('learn-met').getByRole('img', { name: 'in for today' })).toHaveCount(1);
    await expect(dots).toHaveCount(0);
    for (const name of ['Done', 'More facts', 'See the whole table']) await isLarge(page, name);
    await fits('the end');
    await keepShot('end');

    // --- "More facts": the one put down first, then one with coins enough to look at, the pictures of the closing comment ---
    await button('More facts').click();
    await expect(fact).toHaveText('3 × 1 = 3');
    await toTheEnd(page, { stop: async () => (await fact.count()) > 0 && (await fact.innerText()) !== '3 × 1 = 3' });
    await expect(fact).toHaveText('3 × 3 = 9');
    await expect(page.locator('[data-coin]')).toHaveCount(9);
    await fits('3 × 3 shown');
    await keepShot('show');
    await button('My turn').click();
    await fits('3 × 3 asked');
    await keepShot('ask');
    await button('Flip').click();
    await fits('3 × 3 flipped');
    await keepShot('flipped');
    await button('I got it').click();
    await toTheEnd(page, { stop: async () => (await doCard.innerText()).includes('3 × 3 = ?') });
    await padFits(page, '3 × 3 on the pad');
    await keepShot('pad');
    await button('Show me').click();
    await expect(doCard).toContainText('3 × 3 = 9');
    await padFits(page, '3 × 3 in the mend');
    await keepShot('mend');
    await toTheEnd(page);
    await expect(page.getByTestId('learn-met').getByRole('img', { name: 'in for today' })).toHaveCount(2);
    // the second sitting of the day: its end says so and offers no more
    await expect(page.getByText('That is all the new facts for today.')).toBeVisible();
    await expect(button('More facts')).toHaveCount(0);
    await fits('the end with both in');
    await keepShot('end-ticks');
    await forgetMeetings(page);

    // --- two facts he knows missed running: the sitting ends early and kindly, with no "More facts" ---
    await button('Done').click();
    await button('Learn the ×2 table').click();
    await expect(fact).toHaveText('2 × 6 = 12');
    await toTheEnd(page, { misses: ['2 × 0', '2 × 2', '2 × 7', '2 × 9'] });
    await expect(page.getByText('Good work. More tomorrow.')).toBeVisible();
    await expect(button('More facts')).toHaveCount(0);
    await fits('the early end');
    await keepShot('tired');
    await forgetMeetings(page);

    // --- the widest picture, the tallest, and the longest fact with the most coins ---
    await button('Done').click();
    await button('Learn the ×4 table').click();
    await expect(fact).toHaveText('4 × 12 = 48');
    await fits('4 × 12');
    await keepShot('widest');
    await page.getByRole('button', { name: 'Go back' }).click();
    await button('Learn the ×12 table').click();
    await expect(fact).toHaveText('12 × 1 = 12');
    await fits('12 × 1');
    await keepShot('tallest');
    await toTheEnd(page, { stop: async () => (await fact.count()) > 0 && (await fact.innerText()) !== '12 × 1 = 12' });
    await expect(fact).toHaveText('12 × 12 = 144');
    await expect(page.locator('[data-coin]')).toHaveCount(144);
    await fits('12 × 12');
    await keepShot('most');
    await button('My turn').click();
    await fits('12 × 12, asked');
    await button('Flip').click();
    await fits('12 × 12, flipped');
    await button('I got it').click();
    // the longest fact on the pad and in the mend
    await toTheEnd(page, { stop: async () => (await doCard.innerText()).includes('12 × 12 = ?') });
    await padFits(page, '12 × 12 on the pad');
    await button('Show me').click();
    await expect(doCard).toContainText('12 × 12 = 144');
    await padFits(page, '12 × 12 in the mend');
    await keepShot('most-mend');
    expect(pageErrors).toEqual([]);
  });
}

/**
 * A row open in Drill at 360x740 (mw-r3lxnc9.27): the form is brought to the top of the screen and the voice bar at its foot, "Hold to say it", is wholly in the window and above the Ask
 * button, with no scroll of his own, on the first row of the ×12 table and on its longest question, 12 × 12.
 */
test('a Drill row open at 360x740 shows "Hold to say it" above the Ask button', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await keepTheTables(page);
  await fromHome(page, 'times-tables');
  await page.getByRole('button', { name: 'Drill the ×12 table' }).click();

  // the second row in the young child's look too, whose hold bar is the tallest
  for (const [label, age] of [['12 × 1', 'unknown'], ['12 × 12', 'young']]) {
    await page.locator('[data-shell]').evaluate((shell, look) => shell.setAttribute('data-sf-age', look), age);
    await page.getByTestId(`row-${label}`).getByRole('button').click();
    const form = page.locator('form', { has: page.getByTestId('answer-zone') });
    await expect(form).toContainText(`${label} = ?`);
    const hold = form.getByRole('button', { name: 'Hold to say it' });
    const ask = page.getByRole('button', { name: 'Ask the tutor' });
    // the scroll to the form may still be moving: look until it holds
    await expect(async () => {
      const bar = (await hold.boundingBox())!;
      const top = (await ask.boundingBox())!.y;
      expect((await form.getByText(`${label} = ?`).boundingBox())!.y, `${label}: the question in the window`).toBeGreaterThanOrEqual(0);
      expect(bar.y + bar.height, `${label}: "Hold to say it" ends above the Ask button`).toBeLessThanOrEqual(top);
    }).toPass({ timeout: 10_000 });
    await shot(page, `drill-open-360-${label === '12 × 1' ? 'first' : 'last'}`);
  }
});
