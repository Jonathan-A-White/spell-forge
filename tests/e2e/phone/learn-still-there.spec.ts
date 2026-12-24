// tests/e2e/phone/learn-still-there.spec.ts: the next day's check (mw-r3lxnc9.17; docs/make-it-stick.md, screens 5 and 6) on the shortest of the three phones, 360x740, in a real browser. Two facts
// met two days ago are asked: the heading over an owed fact, the line over the mend of one that slipped and the end's line for the check all fit with nothing to scroll and nothing under the Ask
// button. Shots: shots/learn-still-there-ask, -slipped and -end.png.
//
// Run: npm run test:phone -- learn-still-there (it builds the app and serves it on this worktree's own port).
import { expect, test, type Page } from '@playwright/test';
import { shot } from '../shot';
import { leaveTheDoor } from '../door';
import { fromHome } from '../from-home';
import { noTapGuard } from '../tap-guard';

test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 740 } });

/** ×3 with rows 4 and 6 met two days ago and every other row known, so that nothing is left to teach but a fact that slips; and facts at know it to ask between. */
async function keepTheSittingBefore(page: Page): Promise<void> {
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
    const rows = Object.fromEntries(Array.from({ length: 13 }, (_, row) => [String(row), row === 4 || row === 6 ? 'nearly' : 'known']));
    localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify({ placement: null, tries: {}, tables: [2, 3], tablePath: { '3': { rows } } }));
    const knowIt = { last: [true], review: { step: 1, next: 1, lastWhen: 0 } };
    localStorage.setItem(`sf-maths-facts:${profileId}`, JSON.stringify({ facts: { '2x2': knowIt, '2x7': knowIt, '2x9': knowIt }, times: {} }));
    const at = Date.now() - 2 * 86_400_000;
    const met = { meetings: [{ at, way: 'coins', asks: 3, misses: 0, in: true }], before: 0 };
    localStorage.setItem(`sf-maths-meets:${profileId}`, JSON.stringify({ atOnce: 2, sittings: [at], facts: { '3x4': met, '3x6': met } }));
  });
}

/** Nothing scrolls, and every part of the screen is inside the window and above the Ask button. */
async function fits(page: Page, what: string): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  const seen = await page.evaluate(() => {
    const box = document.querySelector('[data-scroll-box]') as HTMLElement;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { name: el.getAttribute('aria-label') ?? el.textContent ?? el.tagName, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    return {
      scroll: [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight, document.documentElement.scrollWidth - window.innerWidth, document.documentElement.scrollHeight - window.innerHeight],
      parts: [...box.querySelectorAll('button, h1, h2, p, output')].map(rect),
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
}

async function typeIn(page: Page, digits: string): Promise<void> {
  for (const digit of digits) await page.getByRole('group', { name: 'Number pad' }).getByRole('button', { name: digit, exact: true }).click();
}

async function answerOnCard(page: Page): Promise<string> {
  const [, a, b] = /(\d+) × (\d+)/.exec(await page.getByTestId('do-card').getByText(/ × /).innerText())!;
  return String(Number(a) * Number(b));
}

/** A right answer on the pad, and the tap that moves on, in the page itself: the card may have moved on by then. */
async function rightOnThePad(page: Page): Promise<void> {
  await typeIn(page, await answerOnCard(page));
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="do-card"]:has([data-testid="do-tick"])')?.click());
  await expect(page.getByTestId('do-tick')).toHaveCount(0);
}

test('the check of an earlier day fits a short phone', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await noTapGuard(page);
  await page.goto('/spell-forge/');
  await page.getByPlaceholder('Enter your name').fill('Rowan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start Forging!' }).click();
  await leaveTheDoor(page);
  await expect(page.getByRole('heading', { name: 'Hey, Rowan!' })).toBeVisible();
  await keepTheSittingBefore(page);
  await fromHome(page, 'times-tables');
  await page.getByRole('button', { name: 'Learn the ×3 table', exact: true }).click();

  // a fact he knows first, with no heading; then the first owed one under it
  await expect(page.getByTestId('do-card')).toBeVisible();
  await expect(page.getByTestId('check-line')).toHaveCount(0);
  await rightOnThePad(page);
  await expect(page.getByRole('heading', { name: "Last time's facts" })).toBeVisible();
  await expect(page.getByTestId('do-card')).toContainText('3 × 4 = ?');
  await fits(page, 'the first check');
  await shot(page, 'learn-still-there-ask');
  await page.getByRole('button', { name: 'Show me', exact: true }).click();
  await expect(page.getByText('It slipped. Here it is.')).toBeVisible();
  await fits(page, 'the mend of one that slipped');
  await shot(page, 'learn-still-there-slipped');
  await typeIn(page, '12');

  // to the end: the known one between, the second check, and the slipped fact taught again
  const over = page.getByTestId('learn-over');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  while ((await over.count()) === 0) {
    if ((await page.getByTestId('do-card').count()) > 0) {
      if ((await page.getByText('Tap it in.').count()) > 0) await typeIn(page, await answerOnCard(page));
      else await rightOnThePad(page);
      continue;
    }
    if ((await button('My turn').count()) > 0) await button('My turn').click();
    await button('Flip').click();
    await button('I got it').click();
  }
  await expect(over).toContainText('1 is still there. 1 came back today.');
  await fits(page, 'the end after a check');
  await shot(page, 'learn-still-there-end');
  expect(pageErrors).toEqual([]);
});
