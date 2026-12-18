// The one way a test leaves Home by a tile. Home is about to change (three doors, and the landing becomes Home), so a test names the PLACE
// it wants and this file knows today's tile for it; only this file and leave-the-door.ts change when Home does (mw-9m54psq.11).
// A test about Home itself (its own labels, a HomeScreen drawn on its own over a mock onNavigate) does not use it.
import { fireEvent, screen } from '@testing-library/react';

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

/** Today's tile for each place: the words a feature file calls it, and how its button is found by name (a Home button's name holds its subtitle too). */
const TILES: Record<HomePlace, { label: string; name: RegExp }> = {
  math: { label: 'Math', name: /^Math\b/ },
  'times-tables': { label: 'Times tables', name: /^Times tables/ },
  'homework-tutor': { label: 'Tutor', name: /^Tutor\b/ },
  'my-words': { label: 'My Words', name: /^My Words/ },
  progress: { label: 'Progress', name: /^Progress\b/ },
  learn: { label: 'Learn', name: /^Learn\b/ },
  quiz: { label: 'Quiz', name: /^Quiz\b/ },
  games: { label: 'Games', name: /^Games\b/ },
  practice: { label: 'Start Practice', name: /^Start (Practice|Learning)/ },
  calendar: { label: 'Streak', name: /🔥/ },
  coins: { label: 'Coins', name: /^\$?\s*\d+$/ },
  collection: { label: 'Collection', name: /(Dragon Lair|Monster Stable|Star Atlas)/ },
  settings: { label: 'Settings', name: /^Settings$/ },
  profiles: { label: 'Profiles', name: /^(Switch|Profiles)$/ },
};

/** The place a feature file means by the label of a tile ("My Words", "Math"): the step keeps the file's words and asks the helper for the place. */
export function homePlaceOf(label: string): HomePlace {
  const found = (Object.keys(TILES) as HomePlace[]).find((place) => TILES[place].label === label);
  if (!found) throw new Error(`No Home place has the tile label "${label}"`);
  return found;
}

/** Waits for Home's "Hey, <name>!" heading (the boot lands on Home a moment after the render and undoes an earlier go), then taps the tile for the place. */
export async function fromHome(place: HomePlace): Promise<void> {
  await screen.findByRole('heading', { name: /^Hey, / });
  fireEvent.click(await screen.findByRole('button', { name: TILES[place].name }));
}
