// tests/unit/meet-nothing-lost.test.tsx: teaching lowers nothing he has (mw-r3lxnc9.16; docs/make-it-stick.md, decisions 5 and 7). Whole sittings are played on the screen over a stored
// child's progress of 0.2.71 (tests/fixtures/maths/kept-0-2-71.json), in localStorage as the app keeps it: one in which every new fact is missed three times, and one in which every
// answer is a miss.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { triesSolid } from '../../src/learn/solid-rule';
import { TIMES } from '../../src/learn/maths';
import type { MathsKept } from '../../src/worlds/maths/maths-store';
import type { FactsKept } from '../../src/worlds/maths/fact-store';
import { familyRule } from '../../src/worlds/maths/times-tables-list';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { clearPlace } from '../../src/worlds/maths/times-tables-place';

interface Fixture {
  profileId: string;
  values: Record<string, unknown>;
}
const FIXTURE = JSON.parse(readFileSync('tests/fixtures/maths/kept-0-2-71.json', 'utf8')) as Fixture;
const ID = FIXTURE.profileId;
const KEEP_KEY = `sf-maths-keep:${ID}`;
const FACTS_KEY = `sf-maths-facts:${ID}`;
const MEETS_KEY = `sf-maths-meets:${ID}`;

const raw = (key: string): string => localStorage.getItem(key) as string;
const parsed = <T,>(key: string): T => JSON.parse(raw(key)) as T;

beforeEach(async () => {
  cleanup();
  clearPlace();
  // a sitting the unmount left is written a moment later: let it land before the phone is wiped
  await new Promise((done) => setTimeout(done, 0));
  localStorage.clear();
  for (const [key, value] of Object.entries(FIXTURE.values)) localStorage.setItem(key, JSON.stringify(value));
});

const tap = async (name: string): Promise<void> => {
  await act(async () => void fireEvent.click(screen.getByRole('button', { name })));
};
const onThePad = (): boolean => screen.queryByTestId('do-card') !== null;
const factOn = (): string => {
  const flip = screen.queryByTestId('learn-fact');
  const text = flip ? flip.textContent : within(screen.getByTestId('do-card')).getByText(/ = /).textContent;
  return (text ?? '').replace(/ = .*$/, '');
};
const answerTo = (fact: string): string => fact.split(' × ').map(Number).reduce((a, b) => a * b, 1).toString();
const keyOf = (fact: string): string => fact.split(' × ').map(Number).sort((a, b) => a - b).join('x');
const typeIn = async (digits: string): Promise<void> => {
  for (const name of digits) await act(async () => void fireEvent.click(within(screen.getByRole('group', { name: 'Number pad' })).getByRole('button', { name })));
};

/** Plays a whole sitting on the screen. `misses` says which askings are met with "Show me"; returns what was taught and which known facts were asked. */
async function sit(misses: (fact: string, taught: boolean) => boolean, table = 2): Promise<{ taught: Set<string>; known: Set<string> }> {
  const taught = new Set<string>();
  const known = new Set<string>();
  render(<TimesTables profileId={ID} speak={async () => undefined} />);
  await screen.findByRole('button', { name: `Learn the ×${table} table` });
  await tap(`Learn the ×${table} table`);
  for (let cards = 0; screen.queryByTestId('learn-over') === null; cards += 1) {
    if (cards > 60) throw new Error('no end');
    if (screen.queryByText('Tap it in.')) {
      await typeIn(answerTo(factOn()));
    } else if (!onThePad()) {
      taught.add(factOn());
      await tap('My turn');
      await tap('Flip');
      await tap('I got it');
    } else {
      const fact = factOn();
      if (!taught.has(fact)) known.add(fact);
      if (misses(fact, taught.has(fact))) await tap('Show me');
      else {
        const drawn = screen.getByTestId('do-card');
        await typeIn(answerTo(fact));
        await tap('Check');
        await act(async () => void fireEvent.click(drawn));
      }
    }
  }
  return { taught, known };
}

const solidOf = (keep: MathsKept): string[] =>
  Object.keys(keep.tableTries ?? {}).filter((table) => triesSolid(keep.tableTries![table] ?? [], familyRule(TIMES)));
const RANK = { missed: 0, nearly: 1, known: 2 } as const;

describe('AC3: a whole sitting over the progress he has stored', () => {
  it('with every new fact missed three times lowers no mark, adds no try, keeps every solid table solid, and writes only the known facts asked cold', async () => {
    const keepBefore = parsed<MathsKept>(KEEP_KEY);
    const factsBefore = parsed<FactsKept>(FACTS_KEY);
    const { taught, known } = await sit((_, isTaught) => isTaught);
    await waitFor(() => expect(localStorage.getItem(MEETS_KEY)).not.toBeNull());
    await waitFor(() => expect(raw(FACTS_KEY)).not.toBe(JSON.stringify(factsBefore)));

    expect(taught.size).toBe(2);
    const meets = parsed<{ facts: Record<string, { meetings: { misses: number; down?: true }[] }> }>(MEETS_KEY);
    for (const fact of taught) expect(meets.facts[keyOf(fact)].meetings[0]).toMatchObject({ misses: 3, down: true });

    const keepAfter = parsed<MathsKept>(KEEP_KEY);
    for (const [table, entry] of Object.entries(keepBefore.tablePath ?? {})) {
      const after = keepAfter.tablePath![table];
      for (const [row, mark] of Object.entries(entry.rows ?? {})) expect(RANK[after.rows![row]!]).toBeGreaterThanOrEqual(RANK[mark]);
      expect(after.held).toEqual(entry.held);
    }
    expect(keepAfter.tableTries).toEqual(keepBefore.tableTries);
    expect(solidOf(keepAfter)).toEqual(solidOf(keepBefore));
    expect({ ...keepAfter, tablePath: undefined }).toEqual({ ...keepBefore, tablePath: undefined });

    const factsAfter = parsed<FactsKept>(FACTS_KEY);
    const asked = new Set([...known].map(keyOf));
    expect(asked.size).toBeGreaterThan(0);
    for (const [fact, record] of Object.entries(factsBefore.facts)) if (!asked.has(fact)) expect(factsAfter.facts[fact]).toEqual(record);
    for (const fact of Object.keys(factsAfter.facts)) if (!(fact in factsBefore.facts)) expect(asked).toContain(fact);
    for (const fact of taught) expect(factsAfter.facts[keyOf(fact)]).toEqual(factsBefore.facts[keyOf(fact)]);
    expect(factsAfter.times).toEqual(factsBefore.times);
  });

  it.each([2, 5, 0])('with every answer a miss on the ×%i table, the known facts too, ends early and leaves the keep and the facts byte for byte', async (table) => {
    const before = [raw(KEEP_KEY), raw(FACTS_KEY)];
    await sit(() => true, table);
    expect(screen.getByText('Good work. That is enough for now.')).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem(MEETS_KEY)).not.toBeNull());
    await tap('Done');
    await screen.findByRole('list', { name: 'Times tables' });
    expect([raw(KEEP_KEY), raw(FACTS_KEY)]).toEqual(before);
  });
});
