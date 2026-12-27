// tests/e2e/phone/make-it-stick.spec.ts: learning a fact, walked whole (mw-r3lxnc9.20; docs/make-it-stick.md, decision 10 and "The screens") on three phones, 360x740, 390x844 and 412x915, on the
// built app. A child with ×3 open and two facts of it left walks Home, Math, Times tables and Learn; the network is off from the moment Learn opens and every request after it is counted. The
// first sitting: the look card with its coins, My turn, Flip, I got it, a fact he knows, the pad, one miss and its mend, the end and Done. Then the clock is moved to the next morning: the Math
// door and the list say a check is waiting, Learn asks yesterday's facts (one still there, one slipped and taught again), a sitting of ×2 answered with nothing but "Show me" ends early, and
// Grown-ups reads "New facts". Every card fits with nothing to scroll and every button on it is at least a tap target.
// Shots, for each width: shots/make-it-stick-<width>-look, -flip, -pad, -mend, -end, -door, -still-there, -check, -slipped, -check-end, -early-end and -new-facts.png.
//
// Run: npm run test:phone -- make-it-stick (it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ serviceWorkers: 'block' });

const PIN = '2468';

/** ×3 with rows 3 and 4 left to learn and ×2 with row 6, where the Maths keep puts them; and four facts at know it, where his facts are kept. */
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
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [2, 3], tablePath: { '2': allBut(6), '3': allBut(3, 4) } }));
    const knowIt = { last: [true], review: { step: 1, next: 1, lastWhen: 0 } };
    localStorage.setItem(`sf-maths-facts:${profileId}`, JSON.stringify({ facts: { '0x2': knowIt, '2x2': knowIt, '2x7': knowIt, '2x9': knowIt }, times: {} }));
  });
}

/**
 * The card on the screen, at rest: nothing scrolls, in the page or in the Shell's box, every part is inside the window and above the Ask button, and every button of the screen's box is at
 * least the tap target the app sets, both ways.
 */
async function fits(page: Page, what: string): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  const seen = await page.evaluate(() => {
    const box = document.querySelector('[data-scroll-box]') as HTMLElement;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { name: el.getAttribute('aria-label') ?? el.textContent ?? el.tagName, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    return {
      scroll: [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight, document.documentElement.scrollWidth - window.innerWidth, document.documentElement.scrollHeight - window.innerHeight],
      parts: [...box.querySelectorAll('button, h1, h2, p, output')].map(rect),
      buttons: [...box.querySelectorAll('button')].map(rect),
      typed: box.querySelectorAll('input, textarea, [contenteditable]').length,
      target: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')) || 48,
      ask: rect(document.querySelector('[aria-label="Ask the tutor"]') as HTMLElement),
      width: window.innerWidth,
    };
  });
  for (const over of seen.scroll) expect(over, `${what}: nothing to scroll`).toBeLessThanOrEqual(0);
  expect(seen.typed, `${what}: nothing to type into, so no keyboard opens`).toBe(0);
  for (const part of seen.parts) {
    expect(part.left, `${what}: ${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.right, `${what}: ${part.name} inside the window`).toBeLessThanOrEqual(seen.width);
    expect(part.top, `${what}: ${part.name} inside the window`).toBeGreaterThanOrEqual(0);
    expect(part.bottom, `${what}: ${part.name} above the Ask button`).toBeLessThanOrEqual(seen.ask.top);
  }
  expect(seen.buttons.length, `${what}: has buttons`).toBeGreaterThan(0);
  for (const button of seen.buttons) {
    expect(button.height, `${what}: ${button.name} is a tap target high`).toBeGreaterThanOrEqual(seen.target);
    expect(button.width, `${what}: ${button.name} is a tap target wide`).toBeGreaterThanOrEqual(seen.target);
  }
}

const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** The list's heading row (mw-r3lxnc9.49): "Go back" is a tap target both ways, "All my facts" is no taller than one and the name "Times tables" is on one line. */
async function headingRowHolds(page: Page): Promise<void> {
  const target = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-tap-target-size')) || 48);
  const back = (await named(page, 'Go back').boundingBox())!;
  expect(back.width, 'Go back is a tap target wide').toBeGreaterThanOrEqual(target);
  expect(back.height, 'Go back is a tap target high').toBeGreaterThanOrEqual(target);
  const facts = (await named(page, 'All my facts').boundingBox())!;
  expect(facts.height, 'All my facts is no taller than a tap target').toBeLessThanOrEqual(target);
  const heading = page.getByRole('heading', { name: 'Times tables', exact: true });
  const lines = await heading.evaluate((h1) => h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight));
  expect(Math.round(lines), 'Times tables is on one line').toBe(1);
  const right = facts.x + facts.width;
  expect(right, 'All my facts inside the window').toBeLessThanOrEqual(page.viewportSize()!.width);
}

/** The fact on the pad's card or the mend: '3 × 4'. */
async function factOnCard(page: Page): Promise<string> {
  const [, fact] = /(\d+ × \d+)/.exec(await page.getByTestId('do-card').getByText(/ × /).innerText())!;
  return fact;
}

const product = (fact: string): number => fact.split(' × ').reduce((all, n) => all * Number(n), 1);

async function typeIn(page: Page, digits: string): Promise<void> {
  for (const digit of digits) await page.getByRole('group', { name: 'Number pad' }).getByRole('button', { name: digit, exact: true }).click();
}

/** A right answer on the pad, and the tap that moves on, in the page itself: the card may have moved on by then. */
async function rightOnThePad(page: Page): Promise<void> {
  await typeIn(page, String(product(await factOnCard(page))));
  await named(page, 'Check').click();
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="do-card"]:has([data-testid="do-tick"])')?.click());
  await expect(page.getByTestId('do-tick')).toHaveCount(0);
}

const isMend = async (page: Page): Promise<boolean> => (await page.getByText('Tap it in.').count()) > 0;

/** A look card from its start to "I got it", with a fit at each of its three steps. */
async function lookCard(page: Page, keep: (name: string) => Promise<void> = async () => undefined): Promise<string> {
  const shown = await page.getByTestId('learn-fact').innerText();
  const [, fact] = /(\d+ × \d+)/.exec(shown)!;
  await expect(page.getByTestId('learn-fact')).toHaveText(`${fact} = ${product(fact)}`);
  await expect(page.locator('[data-coin]')).toHaveCount(product(fact));
  await fits(page, `${fact} shown`);
  await keep('look');
  await named(page, 'My turn').click();
  await expect(page.getByTestId('learn-fact')).toHaveText(`${fact} = ?`);
  await fits(page, `${fact} asked`);
  await named(page, 'Flip').click();
  await expect(page.getByTestId('learn-fact')).toHaveText(`${fact} = ${product(fact)}`);
  await fits(page, `${fact} flipped`);
  await keep('flip');
  await named(page, 'I got it').click();
  return fact;
}

for (const size of [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
]) {
  test(`learning a fact, walked whole, offline and a day apart, at ${size.width}x${size.height}`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.setViewportSize(size);
    await noTapGuard(page);
    // a clock the walk can move on a day; it runs like the real one until then
    await page.clock.install({ time: new Date(2027, 2, 1, 17, 0) });
    await page.goto('/spell-forge/');
    await page.getByPlaceholder('Enter your name').fill('Rowan');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Start Forging!' }).click();
    await leaveTheDoor(page);
    await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
    await keepTheTables(page);

    const keep = async (name: string): Promise<void> => shot(page, `make-it-stick-${size.width}-${name}`);
    const doCard = page.getByTestId('do-card');
    const over = page.getByTestId('learn-over');
    const heading = page.getByTestId('check-line');

    // --- Home, Math, Times tables: Home's Math tile opens Math itself; its "Times tables" choice and then "See the tables" open the list ---
    await fromHome(page, 'math');
    await named(page, 'Times tables').click();
    await named(page, 'See the tables').click();
    const learn = named(page, 'Learn the ×3 table');
    await expect(learn).toBeVisible();
    await page.waitForLoadState('networkidle');

    // --- the network is off from the moment Learn opens, and every request from here to the end of the walk is counted ---
    const requests: string[] = [];
    await page.context().setOffline(true);
    page.context().on('request', (request) => requests.push(request.url()));
    await learn.click();

    // --- the first sitting: a new fact's card, a fact he knows, then the askings; the first asking of the second new fact is missed ---
    await expect(page.getByTestId('learn-dot')).toHaveCount(2);
    const fresh = [await lookCard(page, keep)];
    await expect(doCard).toContainText(' = ?');
    const known = await factOnCard(page);
    expect(fresh, 'the card after the first look is a fact he knows').not.toContain(known);
    await fits(page, 'a fact he knows');
    await rightOnThePad(page);

    const asked: string[] = [known];
    let missed: string | undefined;
    let padShot = false;
    while ((await over.count()) === 0) {
      if ((await doCard.count()) === 0) {
        fresh.push(await lookCard(page));
        continue;
      }
      const fact = await factOnCard(page);
      await fits(page, `${fact} on the pad`);
      asked.push(fact);
      if (!padShot && fresh.includes(fact)) {
        padShot = true;
        await keep('pad');
      }
      if (!missed && fresh.length === 2 && fact === fresh[1]) {
        missed = fact;
        await named(page, 'Show me').click();
        await expect(page.getByText('Tap it in.')).toBeVisible();
        await expect(doCard).toContainText(`${fact} = ${product(fact)}`);
        await fits(page, `the mend of ${fact}`);
        await keep('mend');
        await typeIn(page, String(product(fact)));
        continue;
      }
      await rightOnThePad(page);
    }
    expect([...fresh].sort(), 'the two facts ×3 had left').toEqual(['3 × 3', '3 × 4']);
    expect(missed, 'one fact was missed and mended').toBe(fresh[1]);
    for (const fact of fresh) expect(asked.filter((one) => one === fact).length, `${fact} was asked again and again`).toBeGreaterThanOrEqual(2);
    expect(asked.filter((one) => !fresh.includes(one)).length, 'facts he knows were asked between').toBeGreaterThanOrEqual(2);
    await expect(over).toContainText('You worked on 2 facts.');
    await expect(over).toContainText('See if they are still there tomorrow.');
    await expect(page.getByTestId('learn-met').getByRole('img', { name: 'in for today' })).toHaveCount(2);
    await fits(page, 'the end');
    await keep('end');
    await named(page, 'Done').click();
    await expect(learn).toBeVisible();

    // --- the next morning: the Math door and the list say a check is waiting ---
    await page.clock.setSystemTime(new Date(2027, 2, 2, 8, 0));
    // the Math door is linked from nowhere yet (docs/kestrel-home.md, "not linked yet"): the walk opens it as the app's own Back would, by its history
    await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate', { state: { sfView: 'maths-door' } })));
    const door = page.getByRole('button', { name: /^Times tables/ });
    await expect(door).toContainText('Are your ×3 facts still there?');
    await keep('door');
    await door.click();
    const stillThere = named(page, 'Still there? on the ×3 table');
    await expect(stillThere).toHaveText('Still there?');
    // at the top of the list, so in view as the list opens, with nothing scrolled (mw-r3lxnc9.49)
    await expect(stillThere).toBeInViewport({ ratio: 1 });
    await headingRowHolds(page);
    await keep('still-there');
    await stillThere.click();

    // --- a fact he knows first, with no heading; yesterday's first is still there ---
    await expect(doCard).toContainText(' = ?');
    await expect(heading).toHaveCount(0);
    expect(fresh, 'Learn opens on a fact he knows').not.toContain(await factOnCard(page));
    await fits(page, 'the first card of the next day');
    await rightOnThePad(page);
    await expect(page.getByRole('heading', { name: "Yesterday's facts" })).toBeVisible();
    const held = await factOnCard(page);
    expect(fresh).toContain(held);
    await fits(page, 'the first check');
    await keep('check');
    await typeIn(page, String(product(held)));
    await named(page, 'Check').click();
    await expect(doCard).toContainText('Still there!');
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="do-card"]:has([data-testid="do-tick"])')?.click());
    await expect(page.getByTestId('do-tick')).toHaveCount(0);

    // --- the fact he knows between, then the second has slipped and is shown again ---
    while ((await heading.count()) === 0) {
      await fits(page, 'between the checks');
      await rightOnThePad(page);
    }
    const slipped = await factOnCard(page);
    expect(fresh).toContain(slipped);
    expect(slipped).not.toBe(held);
    await named(page, 'Show me').click();
    await expect(page.getByText('It slipped. Here it is.')).toBeVisible();
    await fits(page, 'the mend of one that slipped');
    await keep('slipped');
    await typeIn(page, String(product(slipped)));

    // --- it is taught again today, to the end ---
    let taughtAgain = false;
    while ((await over.count()) === 0) {
      if ((await doCard.count()) === 0) {
        expect(await lookCard(page), 'the fact that slipped is the one taught again').toBe(slipped);
        taughtAgain = true;
        continue;
      }
      await fits(page, 'a card of the next day');
      if (await isMend(page)) await typeIn(page, String(product(await factOnCard(page))));
      else await rightOnThePad(page);
    }
    expect(taughtAgain).toBe(true);
    await expect(over).toContainText('1 is still there. 1 came back today.');
    await fits(page, 'the end after a check');
    await keep('check-end');
    await named(page, 'Done').click();

    // --- every answer "Show me": the sitting ends early and kindly ---
    await named(page, 'Learn the ×2 table').click();
    expect(await lookCard(page)).toBe('2 × 6');
    let showMes = 0;
    while ((await over.count()) === 0) {
      await expect(doCard).toBeVisible();
      await fits(page, 'a card of the worn-out sitting');
      if (await isMend(page)) await typeIn(page, String(product(await factOnCard(page))));
      else {
        await named(page, 'Show me').click();
        showMes += 1;
      }
      expect(showMes, 'the sitting ends early').toBeLessThan(8);
    }
    await expect(over).toContainText('Good work. That is enough for now.');
    await expect(named(page, 'More facts')).toHaveCount(0);
    await fits(page, 'the early end');
    await keep('early-end');
    await named(page, 'Done').click();

    // --- Grown-ups: how much it takes ---
    const home = page.getByRole('heading', { name: 'Hey, Rowan!' });
    for (let back = 0; back < 6 && !(await home.isVisible()); back += 1) await page.getByRole('button', { name: 'Go back' }).click();
    await fromHome(page, 'homework-tutor');
    await page.getByRole('button', { name: 'Grown-ups' }).click();
    for (const title of ['Choose a 4-digit PIN', 'Type it again']) {
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      for (const digit of PIN) await named(page, digit).click();
    }
    await expect(page.getByRole('heading', { name: 'Pick a question' })).toBeVisible();
    await page.getByLabel('Your answer').fill('pasta');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByRole('button', { name: 'Math: Times tables' }).click();
    const report = page.getByRole('region', { name: 'New facts' });
    // ×3's two, one of them still there the next day, and ×2's, which he was too worn out for
    await expect(report).toContainText('3 met. 1 was still there the next day.');
    await expect(report).toContainText('He says each fact out loud and the phone does not listen.');
    await report.evaluate((section) => section.scrollIntoView({ block: 'center' }));
    await expect(report).toBeInViewport({ ratio: 1 });
    await keep('new-facts');

    expect(requests, 'no request leaves the page after Learn opens').toEqual([]);
    expect(pageErrors).toEqual([]);
  });
}
