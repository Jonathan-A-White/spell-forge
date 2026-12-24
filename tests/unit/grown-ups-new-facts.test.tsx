// mw-r3lxnc9.19: Grown-ups > Math: Times tables says, under the report, what Learn has taught him: how many facts he has met, how many were there the next day, how many have
// stuck (still right a week after he was last shown them) and in how many sittings (docs/make-it-stick.md, decision 6 and screen 9).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TIMES } from '../../src/learn/maths';
import { emptyMeets, noteMeeting, stuck, type FactKnown, type Meeting, type Meets } from '../../src/learn/table-family';
import { TimesTablesRow } from '../../src/worlds/grown-ups/times-tables-row';
import { memoryFactStore, memoryKeep, storageMeetStore, type FactsKept } from '../../src/worlds/maths';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const DAY = 86_400_000;
const TAUGHT = Date.UTC(2026, 10, 3, 12);
const SIT = 'He says each fact out loud and the phone does not listen. Sit by him for a sitting now and then.';

const FOURTEEN = ['3x3', '3x4', '3x6', '3x7', '3x8', '3x9', '4x4', '4x6', '4x7', '4x8', '4x9', '6x6', '6x7', '7x8'];

/** A fact taught: in how many sittings, what the next day said of the last one, and whether he still had it a week or more later. */
interface Taught {
  fact: string;
  sittings?: number;
  next?: Meeting['next'];
  week?: boolean;
}

const known = (lastWhen: number): FactKnown => ({ last: [true], review: { step: 2, due: lastWhen + DAY, lastWhen, lapses: 0, rights: 2 } });

function kept(taught: readonly Taught[]): { meets: Meets; facts: FactsKept } {
  let meets = emptyMeets();
  const facts: FactsKept = { facts: {}, times: {} };
  for (const { fact, sittings = 1, next, week } of taught) {
    for (let n = 1; n <= sittings; n += 1) {
      const last = n === sittings;
      meets = noteMeeting(meets, fact, { at: TAUGHT - (sittings - n) * DAY, way: 'coins', asks: 3, misses: 0, in: true, ...(last && next ? { next } : {}) });
    }
    if (next) facts.facts[fact] = known(TAUGHT + (week ? 8 : 1) * DAY);
  }
  return { meets, facts };
}

/** The first `stuckNow` of FOURTEEN stuck, the next ones to `held` there the next day, the rest lost. */
const fourteen = (held: number, stuckNow: number): Taught[] =>
  FOURTEEN.map((fact, index) => ({ fact, next: index < held ? 'held' : 'lost', week: index < stuckNow }));

async function openRow(taught: readonly Taught[] | null): Promise<void> {
  const { meets, facts } = kept(taught ?? []);
  if (taught) await storageMeetStore('p1', TIMES).save(meets);
  render(<TimesTablesRow profileId="p1" keep={memoryKeep()} facts={memoryFactStore(facts)} now={() => TAUGHT + 10 * DAY} />);
  fireEvent.click(screen.getByRole('button', { name: /Times tables/ }));
  await screen.findByTestId('times-report');
}

const section = (): HTMLElement => screen.getByRole('region', { name: 'New facts' });
const said = (): string[] => [...section().querySelectorAll('p')].map((p) => p.textContent ?? '');

describe('New facts, under the times tables report', () => {
  it('has 6 of the 14 stuck by the rule (the fixture)', () => {
    const { meets, facts } = kept(fourteen(11, 6));
    expect(FOURTEEN.filter((fact) => stuck(meets.facts[fact]!, facts.facts[fact]))).toHaveLength(6);
  });

  it('says how many he has met, how many were there the next day and how many have stuck', async () => {
    await openRow(fourteen(11, 6));
    expect(said()).toEqual(['14 met. 11 were still there the next day.', '6 have stuck: right a week after he was last shown them.', 'Most took 1 sitting.', SIT]);
  });

  it('has no stuck line and no Most took while none has stuck', async () => {
    await openRow(fourteen(11, 0));
    expect(said()).toEqual(['14 met. 11 were still there the next day.', SIT]);
    expect(section().textContent).not.toMatch(/stuck|Most took/);
  });

  it('speaks of one fact as one', async () => {
    await openRow([{ fact: '7x8', next: 'held', week: true }]);
    expect(said()).toEqual(['1 met. 1 was still there the next day.', '1 has stuck: right a week after he was last shown it.', 'Most took 1 sitting.', SIT]);
  });

  it('says nothing of the next day before any fact has had one', async () => {
    await openRow([{ fact: '3x4' }, { fact: '3x6' }]);
    expect(said()).toEqual(['2 met.', SIT]);
  });

  it('says none were there the next day when each was asked and lost', async () => {
    await openRow(fourteen(0, 0));
    expect(said()[0]).toBe('14 met. 0 were still there the next day.');
  });

  it('keeps the last next-day answer of a fact that is being taught again', async () => {
    const meets = [1, 2].reduce(
      (all, n) => noteMeeting(all, '3x4', { at: TAUGHT + n * DAY, way: 'coins', asks: 3, misses: 0, in: true, ...(n === 1 ? { next: 'lost' as const } : {}) }),
      emptyMeets(),
    );
    await storageMeetStore('p1', TIMES).save(meets);
    render(<TimesTablesRow profileId="p1" keep={memoryKeep()} facts={memoryFactStore()} />);
    fireEvent.click(screen.getByRole('button', { name: /Times tables/ }));
    await screen.findByTestId('times-report');
    expect(said()[0]).toBe('1 met. 0 were still there the next day.');
  });

  it('names the fact with the most sittings, with its count, and ends on the line about sitting by him', async () => {
    const taught = fourteen(11, 6).map((one) => (one.fact === '7x8' ? { ...one, sittings: 4 } : one.fact === '6x7' ? { ...one, sittings: 3 } : one));
    await openRow(taught);
    expect(said()[2]).toBe('Most took 1 sitting. 7 × 8 has had 4.');
    expect(section().lastElementChild?.textContent).toBe(SIT);
  });

  it('counts Most took over the stuck facts only, by their commonest number', async () => {
    await openRow([
      { fact: '3x3', sittings: 2, next: 'held', week: true },
      { fact: '3x4', sittings: 2, next: 'held', week: true },
      { fact: '3x6', sittings: 1, next: 'held', week: true },
      { fact: '3x7' },
      { fact: '3x8' },
      { fact: '3x9' },
    ]);
    expect(said()[2]).toBe('Most took 2 sittings.');
  });

  it('names a fact that is taking many sittings while none has stuck, and not one that has had 2', async () => {
    await openRow([{ fact: '3x4', sittings: 2 }, { fact: '7x8', sittings: 3 }]);
    expect(said()).toEqual(['2 met.', '7 × 8 has had 3 sittings.', SIT]);
    cleanup();
    localStorage.clear();
    await openRow([{ fact: '3x4', sittings: 2 }]);
    expect(said()).toEqual(['1 met.', SIT]);
  });

  it('counts the meetings dropped from a long record', async () => {
    const meets = noteMeeting(emptyMeets(), '7x8', { at: TAUGHT, way: 'coins', asks: 3, misses: 1, in: false });
    await storageMeetStore('p1', TIMES).save({ ...meets, facts: { '7x8': { ...meets.facts['7x8']!, before: 12 } } });
    render(<TimesTablesRow profileId="p1" keep={memoryKeep()} facts={memoryFactStore()} />);
    fireEvent.click(screen.getByRole('button', { name: /Times tables/ }));
    await screen.findByTestId('times-report');
    expect(said()[1]).toBe('7 × 8 has had 13 sittings.');
  });

  it('holds no per cent sign and no word about a kind of learner', async () => {
    await openRow(fourteen(11, 6).map((one) => (one.fact === '7x8' ? { ...one, sittings: 4 } : one)));
    expect(section().textContent).not.toMatch(/%|visual|auditory|kinetic|learner/i);
  });

  it('is not drawn while he has met no fact', async () => {
    await openRow(null);
    expect(screen.queryByRole('heading', { name: 'New facts' })).toBeNull();
    cleanup();
    await openRow([]);
    expect(screen.queryByRole('heading', { name: 'New facts' })).toBeNull();
  });
});

// mw-r3lxnc9.41: an answer given on another screen is only in the fact's record until Learn next opens; the row reads it from there, and writes nothing.
describe('New facts, when the next day was answered on another screen', () => {
  async function openUnsettled(answer: boolean, answeredAt: number): Promise<void> {
    const meets = noteMeeting(emptyMeets(), '7x8', { at: TAUGHT, way: 'coins', asks: 3, misses: 0, in: true });
    await storageMeetStore('p1', TIMES).save(meets);
    const facts: FactsKept = { facts: { '7x8': { ...known(answeredAt), last: [answer] } }, times: {} };
    render(<TimesTablesRow profileId="p1" keep={memoryKeep()} facts={memoryFactStore(facts)} now={() => TAUGHT + 2 * DAY} />);
    fireEvent.click(screen.getByRole('button', { name: /Times tables/ }));
    await screen.findByTestId('times-report');
  }

  it('counts a fact answered right the next day as still there', async () => {
    await openUnsettled(true, TAUGHT + DAY);
    expect(said()).toEqual(['1 met. 1 was still there the next day.', SIT]);
  });

  it('counts a fact missed the next day as not there', async () => {
    await openUnsettled(false, TAUGHT + DAY);
    expect(said()).toEqual(['1 met. 0 were still there the next day.', SIT]);
  });

  it('says nothing of the next day when the last answer was on the day of the meeting', async () => {
    await openUnsettled(true, TAUGHT + 60_000);
    expect(said()).toEqual(['1 met.', SIT]);
  });

  it('writes nothing to the meetings when the row is opened', async () => {
    const stored = () => Object.entries({ ...localStorage }).filter(([key]) => key.startsWith('sf-maths-meets'));
    const meets = noteMeeting(emptyMeets(), '7x8', { at: TAUGHT, way: 'coins', asks: 3, misses: 0, in: true });
    await storageMeetStore('p1', TIMES).save(meets);
    const before = stored();
    expect(before).toHaveLength(1);
    render(<TimesTablesRow profileId="p1" keep={memoryKeep()} facts={memoryFactStore({ facts: { '7x8': known(TAUGHT + DAY) }, times: {} })} now={() => TAUGHT + 2 * DAY} />);
    fireEvent.click(screen.getByRole('button', { name: /Times tables/ }));
    await screen.findByTestId('times-report');
    await new Promise((done) => setTimeout(done, 0));
    expect(stored()).toEqual(before);
  });
});
