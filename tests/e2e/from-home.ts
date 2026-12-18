// One way for a Playwright spec to leave Home by a tile (story walks-e2e of docs/kestrel-home.plan.json). Home is about to
// change shape (three doors, then the landing becoming Home); a spec says where it is going and this file knows the path,
// so those stories change this file and tests/support/from-home.ts and not thirty specs.
// The list of places is written here again, not shared: tests/support/from-home.ts is the vitest twin and imports nothing from here.
import { expect, type Locator, type Page } from '@playwright/test';

export type HomePlace =
  | 'math'
  | 'times-tables'
  | 'homework-tutor'
  | 'my-words'
  | 'progress'
  | 'learn'
  | 'quiz'
  | 'games'
  | 'practice'
  | 'calendar'
  | 'coins'
  | 'collection'
  | 'settings'
  | 'profiles';

/** Today's tile for each place on src/features/dashboard/home-screen.tsx. */
function tileFor(page: Page, place: HomePlace): Locator {
  switch (place) {
    case 'math':
      return page.getByRole('button', { name: /^Math/ });
    case 'times-tables':
      return page.getByRole('button', { name: /^Times tables/ });
    case 'homework-tutor':
      return page.getByRole('button', { name: /^Tutor/ });
    case 'my-words':
      return page.getByRole('button', { name: /My Words/ });
    // The tile starts with its title; the stats pill of the same name starts with the percent.
    case 'progress':
      return page.getByRole('button', { name: /^Progress/ });
    case 'learn':
      return page.getByRole('button', { name: /^Learn/ });
    case 'quiz':
      return page.getByRole('button', { name: /^Quiz/ });
    case 'games':
      return page.getByRole('button', { name: /^Games/ });
    case 'practice':
      return page.getByRole('button', { name: /^Start (Practice|Learning)/ });
    case 'calendar':
      return page.getByRole('button', { name: /🔥/ });
    case 'coins':
      return page.getByRole('button').filter({ has: page.locator('svg text', { hasText: '$' }) });
    case 'collection':
      return page.getByRole('button', { name: /Dragon Lair|Monster Stable|Star Atlas/ });
    case 'settings':
      return page.getByRole('button', { name: 'Settings', exact: true });
    case 'profiles':
      return page.getByRole('button', { name: /^(Switch|Profiles)$/ });
  }
}

/**
 * From Home, to a place: waits for Home's heading ('Hey, <name>!'), scrolls the tile into view (Home's grid runs past
 * the fold at 390x844) and taps it. The page must already be on Home: call leaveTheDoor (./door) first when it is on the door.
 */
export async function fromHome(page: Page, place: HomePlace): Promise<void> {
  await expect(page.getByRole('heading', { name: /^Hey, / })).toBeVisible();
  const tile = tileFor(page, place);
  await expect(tile).toBeVisible();
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
}
