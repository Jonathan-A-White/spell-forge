// tests/e2e/phone/learn-cards.spec.ts: Learn's cards (mw-r3lxnc9.1; docs/times-tables-path.md, "2. Learn") on three phones, 360x740, 390x844 and 412x915, in a real browser, on the built app (the
// config's preview, the phone project). A child with ×3 and ×12 open walks the cards of ×3 from the first to the end, "Not yet" once and a miss on the number pad once; every card and the end fit
// with nothing to scroll and nothing under the Ask button, the large buttons are at least a tap target, and the card he flips is the same height throughout. The pad's card and the mend
// (mw-r3lxnc9.11) fit too, with every tile at least a tap target. Then the widest picture (4 × 12), the tallest (12 × 1) and the longest fact (12 × 12) fit too. Shots, for
// each width: shots/learn-cards-<width>-show, -ask, -flipped, -pad, -mend and -end.png (and -empty, -widest, -tallest, -most, -most-mend and -drill).
// Last, "Try them for real" on ×3 (mw-r3lxnc9.8): the Drill's three rows are in the window, and with a row open its number tiles are.
//
// Run: npm run test:phone -- learn-cards (it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ serviceWorkers: 'block' });

/** ×3 with nothing marked, ×12 with rows 1, 11 and 12 left to learn and ×4 with row 12 alone, where the Maths keep puts them. */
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
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [3, 4, 12], tablePath: { '4': allBut(12), '12': allBut(1, 11, 12) } }));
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

/** Every one of the `count` elements is whole inside the window and above the Ask button. */
async function inWindow(page: Page, selector: string, count: number, what: string): Promise<void> {
  await atRest(page);
  const ask = (await page.getByRole('button', { name: 'Ask the tutor' }).boundingBox())!;
  const found = page.locator(selector);
  await expect(found).toHaveCount(count);
  const width = page.viewportSize()!.width;
  for (const element of await found.all()) {
    const box = (await element.boundingBox())!;
    expect(box.x, `${what}: inside the window`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `${what}: inside the window`).toBeLessThanOrEqual(width);
    expect(box.y, `${what}: inside the window`).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `${what}: above the Ask button`).toBeLessThanOrEqual(ask.y);
  }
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

/** The rest of a run of cards: each one flipped is got, and each one the pad asks is answered, to the end. */
async function toTheEnd(page: Page): Promise<void> {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const over = page.getByTestId('learn-over');
  while ((await over.count()) === 0) {
    if ((await page.getByTestId('do-card').count()) > 0) {
      await rightOnThePad(page);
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

    // --- the first fact of ×3, 3 × 1 (3 × 0 is a rule, not taught), three rows of one coin; "Not yet" shows it to be tapped in, and then the next one comes ---
    await button('Learn the ×3 table').click();
    await expect(fact).toHaveText('3 × 1 = 3');
    await expect(page.getByRole('listitem')).toHaveCount(0);
    await expect(page.locator('[data-coin]')).toHaveCount(3);
    await isLarge(page, 'My turn');
    await fits('the first card');
    await keepShot('empty');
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
    await expect(page.getByTestId('do-card')).toContainText('3 × 1 = 3');
    await expect(page.getByText('Tap it in.')).toBeVisible();
    await padFits(page, 'the mend after Not yet');
    await keepShot('mend');
    await typeIn(page, '3');
    await expect(fact).toHaveText('3 × 2 = 6');

    // --- the other two flipped, then the pad asks all three: a miss on the first, mended, and asked again after the next ---
    for (let got = 0; got < 2; got += 1) {
      await fits(`show ${got}`);
      await button('My turn').click();
      await expect(page.getByText('Say it. Then flip.')).toBeVisible();
      await fits(`ask ${got}`);
      await button('Flip').click();
      await fits(`flipped ${got}`);
      await button('I got it').click();
    }
    await expect(page.getByTestId('do-card')).toContainText('= ?');
    await padFits(page, 'the pad');
    await keepShot('pad');
    await button('Show me').click();
    await expect(page.getByText('Tap it in.')).toBeVisible();
    await padFits(page, 'the mend after a miss');
    await typeIn(page, await answerOnCard(page));
    await expect(page.getByTestId('do-card')).toContainText('= ?');
    await typeIn(page, '1');
    await padFits(page, 'the pad with a digit in the box');
    await button('Undo').click();
    await toTheEnd(page);
    await expect(page.getByText('You worked on 3 facts.')).toBeVisible();
    await isLarge(page, 'Try them for real');
    await fits('the end');
    await keepShot('end');

    // --- "3 more": a fact with coins, the pictures of the closing comment ---
    await button('3 more').click();
    await expect(fact).toHaveText('3 × 5 = 15');
    await button('My turn').click();
    await button('Flip').click();
    await button('I got it').click();
    await expect(fact).toHaveText('3 × 8 = 24');
    await expect(page.locator('[data-coin]')).toHaveCount(24);
    await fits('3 × 8 shown');
    await keepShot('show');
    await button('My turn').click();
    await fits('3 × 8 asked');
    await keepShot('ask');
    await button('Flip').click();
    await fits('3 × 8 flipped');
    await keepShot('flipped');

    // --- the widest picture, the tallest, and the longest fact with the most coins ---
    await page.getByRole('button', { name: 'Go back' }).click();
    await button('Learn the ×4 table').click();
    await expect(fact).toHaveText('4 × 12 = 48');
    await fits('4 × 12');
    await keepShot('widest');
    await page.getByRole('button', { name: 'Go back' }).click();
    await button('Learn the ×12 table').click();
    for (const text of ['12 × 1 = 12', '12 × 11 = 132', '12 × 12 = 144']) {
      await expect(fact).toHaveText(text);
      await fits(text);
      if (text === '12 × 1 = 12') await keepShot('tallest');
      if (text.startsWith('12 × 12')) {
        await expect(page.locator('[data-coin]')).toHaveCount(144);
        await keepShot('most');
      }
      await button('My turn').click();
      await fits(`${text}, asked`);
      await button('Flip').click();
      await fits(`${text}, flipped`);
      await button('I got it').click();
    }
    // the longest fact on the pad and in the mend
    for (let asked = 0; asked < 3; asked += 1) {
      await padFits(page, `×12 pad ${asked}`);
      if ((await page.getByTestId('do-card').innerText()).includes('12 × 12')) {
        await button('Show me').click();
        await expect(page.getByTestId('do-card')).toContainText('12 × 12 = 144');
        await padFits(page, '12 × 12 in the mend');
        await keepShot('most-mend');
        await typeIn(page, '144');
      }
      await rightOnThePad(page);
    }

    // --- "Try them for real" (mw-r3lxnc9.8): Drill holds the three rows and no other, all in the window; with a row open, the number tiles are ---
    await page.getByRole('button', { name: 'Go back' }).click();
    await button('Learn the ×3 table').click();
    await toTheEnd(page);
    await button('Try them for real').click();
    const rows = page.getByRole('list', { name: 'Drill the 3 times table' }).getByRole('listitem');
    await expect(rows).toHaveText(['3 × 1= ?', '3 × 2= ?', '3 × 3= ?']);
    await inWindow(page, '[data-testid^="row-"]', 3, 'Drill, as it opens');
    await keepShot('drill');
    // a row opened: its number tiles, Check and Not sure (the answer form is taller than what is left for the rows, as from every door to Drill)
    await page.getByTestId('row-3 × 1').getByRole('button').click();
    await expect(page.getByTestId('answer-zone')).toBeVisible();
    for (const name of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Check', 'Not sure']) {
      await expect(button(name)).toBeInViewport({ ratio: 1 });
    }
    expect(pageErrors).toEqual([]);
  });
}
