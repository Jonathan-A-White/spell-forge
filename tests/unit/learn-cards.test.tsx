// tests/unit/learn-cards.test.tsx: Learn opens on cards, three facts and one big card at a time (mw-r3lxnc9.1; docs/times-tables-path.md, "2. Learn"): which three, the card shown and said by
// itself, asked with its answer nowhere in the page, flipped, "Not yet", the second asking in another order, the end and its ways on; that a run writes nothing; and the same cards on a family
// that is not times. The rules alone are learn-cards.ts, tried first.
import { nextReview } from 'learn-kit/graph';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { TIMES, type MathsFamily } from '../../src/learn/maths';
import { factsOfTable, type RowMark } from '../../src/learn/table-family';
import { memoryFactStore } from '../../src/worlds/maths/fact-store';
import { cardsOver, rowsToLearn, startCards, tapCard, type CardRun, type CardTap } from '../../src/worlds/maths/learn-cards.ts';
import { memoryKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { TableFamilyScreen, TimesTables } from '../../src/worlds/maths/TimesTables';
import { clearPlace, holdPlace } from '../../src/worlds/maths/times-tables-place';
import { currentScreen } from '../../src/shell/report-screen';

/** The made-up family of family-screen.test.tsx: table t, row r is written (t + r) − t = r. No picture. */
const TAKE: MathsFamily = {
  ...TIMES,
  id: 'take',
  sign: '−',
  code: 'm',
  tables: [0, 1, 2, 3],
  rows: [0, 1, 2],
  order: [1, 2, 3],
  commutes: false,
  fact: (table, row) => ({ left: table + row, right: table, answer: row }),
  hint: () => 'Count back.',
  bites: [[0, 2]],
  words: {
    name: 'Take-away tables',
    table: (table) => `The take ${table} table`,
    short: (table) => `−${table}`,
    said: (table, row) => `${table + row} take away ${table} is ${row}`,
  },
  picture: undefined,
  nodeId: 'subtract-within-20',
  view: 'take-tables',
};

const UP_TO_12 = Array.from({ length: 13 }, (_, i) => i);
/** Marks that leave exactly `left` to learn: every other row is known. */
const allBut = (...left: number[]): Record<string, RowMark> => Object.fromEntries(UP_TO_12.filter((row) => !left.includes(row)).map((row) => [String(row), 'known']));

const kept = (rows?: Record<string, RowMark>): MathsKept => ({ placement: null, tries: {}, tables: [1, 2, 3], ...(rows ? { tablePath: { '3': { rows } } } : {}) });

let said: string[];
const speak = async (line: string): Promise<void> => void said.push(line);

const tap = async (name: string): Promise<void> => {
  await act(async () => void fireEvent.click(screen.getByRole('button', { name })));
};
/** Taps a Learn button once the list is drawn. The wait is outside act(), which would hold the draw back. */
const openLearn = async (name: string): Promise<void> => {
  await screen.findByRole('button', { name });
  await tap(name);
};
const card = (): HTMLElement => screen.getByTestId('learn-card');
const tapTheCard = async (): Promise<void> => {
  await act(async () => void fireEvent.click(card()));
};
/** The fact on the card, '3 × 4'. */
const factOn = (): string => (screen.getByTestId('learn-fact').textContent ?? '').replace(/ = .*$/, '');

/** Opens Learn on ×3 from the list. */
const learn = async (rows?: Record<string, RowMark>, keep = memoryKeep(kept(rows)), facts = memoryFactStore()) => {
  render(<TimesTables keep={keep} facts={facts} speak={speak} />);
  await openLearn('Learn the ×3 table');
  return { keep, facts };
};

/** Gets the card on the screen, from its showing or its asking. */
const getIt = async (): Promise<void> => {
  if (screen.queryByRole('button', { name: 'My turn' })) await tap('My turn');
  await tap('Flip');
  await tap('I got it');
};

beforeEach(() => {
  cleanup();
  clearPlace();
  said = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the rules of the cards', () => {
  const play = (run: CardRun, ...taps: CardTap[]): CardRun => taps.reduce(tapCard, run);

  it('takes the first three rows with no mark or to be looked at again, in the family’s order', () => {
    expect(rowsToLearn(TIMES, {})).toEqual([0, 1, 2]);
    expect(rowsToLearn(TIMES, { rows: { '0': 'known', '1': 'nearly', '3': 'missed', '4': 'known' } })).toEqual([2, 3, 5]);
    expect(rowsToLearn(TIMES, { rows: allBut(4, 9) })).toEqual([4, 9]);
    expect(rowsToLearn(TIMES, { rows: allBut() })).toEqual([]);
    expect(rowsToLearn(TIMES, {}, [0, 1, 2])).toEqual([3, 4, 5]);
    expect(rowsToLearn(TAKE, {})).toEqual([0, 1, 2]);
  });

  it('asks the second time in another order, whatever order he got them in', () => {
    const got: CardTap[] = ['my-turn', 'flip', 'got-it'];
    const straight = play(startCards([4, 5, 6]), ...got, ...got, ...got);
    expect(straight.again).toBe(true);
    expect([...straight.queue].sort()).toEqual([4, 5, 6]);
    expect(straight.queue).not.toEqual([4, 5, 6]);
    expect(straight.queue[0]).not.toBe(6);
    // 4 not yet: got in the order 5, 4, 6
    const late = play(startCards([4, 5, 6]), 'my-turn', 'flip', 'not-yet', 'next', ...got, 'flip', 'got-it', ...got);
    expect(late.again).toBe(true);
    expect(late.queue).not.toEqual([4, 5, 6]);
    expect(late.queue).not.toEqual([5, 4, 6]);
    expect(late.queue[0]).not.toBe(6);
    expect(play(startCards([4, 5]), ...got, ...got).queue).toEqual([5, 4]);
  });

  it('ends when one fact alone is got twice, and a last card not yet comes straight back', () => {
    let run = play(startCards([7]), 'my-turn', 'flip', 'not-yet', 'next');
    expect(run).toMatchObject({ queue: [7], step: 'ask', again: false });
    run = play(run, 'flip', 'got-it');
    expect(run).toMatchObject({ queue: [7], step: 'ask', again: true });
    expect(cardsOver(play(run, 'flip', 'got-it'))).toBe(true);
  });

  it('a tap that is not the step’s own changes nothing', () => {
    const run = startCards([4, 5, 6]);
    for (const other of ['flip', 'got-it', 'not-yet', 'next'] as const) expect(tapCard(run, other)).toBe(run);
  });
});

describe('AC1: Learn opens on one card', () => {
  it('shows 3 × 1 with its answer, no list of 13 rows, and has said it once with no tap', async () => {
    await learn();
    expect(screen.getAllByTestId('learn-card')).toHaveLength(1);
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 1 = 3');
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(said).toEqual(['3 times 1 is 3', 'Now you say it.']);
    expect(screen.getByText('Now you say it.')).toBeInTheDocument();
    // a tap says it again
    await tapTheCard();
    expect(said).toEqual(['3 times 1 is 3', 'Now you say it.', '3 times 1 is 3']);
  });

  it('draws the fact in coins, as many as it is, and no more coins than none for 3 × 0', async () => {
    await learn(allBut(4, 6, 9));
    const coins = () => card().querySelectorAll('[data-coin]');
    expect(coins()).toHaveLength(12);
    expect(screen.getByRole('img', { name: '3 rows of 4 coins' })).toBeInTheDocument();
    await getIt();
    expect(coins()).toHaveLength(18);
    await getIt();
    expect(coins()).toHaveLength(27);
    cleanup();
    // 3 × 0 is taught only to a child who has missed it
    await learn(undefined, undefined, memoryFactStore({ facts: { '0x3': { last: [false], review: nextReview(undefined, false, 0) } }, times: {} }));
    expect(coins()).toHaveLength(0);
    expect(screen.getByRole('img', { name: '3 empty rows, no coins' })).toBeInTheDocument();
  });

  it('a tap while the first words are said ends them: the line after them is not said over the new ones', async () => {
    const waiting: (() => void)[] = [];
    const slow = (line: string) => new Promise<void>((resolve) => {
      said.push(line);
      waiting.push(resolve);
    });
    render(<TimesTables keep={memoryKeep(kept(allBut(4, 5, 6)))} facts={memoryFactStore()} speak={slow} />);
    await openLearn('Learn the ×3 table');
    await tap('My turn');
    await act(async () => waiting.forEach((done) => done()));
    expect(said).toEqual(['3 times 4 is 12', '3 × 4 = ?']);
  });

  it('tells the tutor he is studying the table, and no product', async () => {
    await learn(allBut(4, 5, 6));
    expect(currentScreen()?.facts).toEqual(['Studying the 3 times table']);
  });
});

describe('AC2: which facts', () => {
  it('two left, two cards; the end counts them', async () => {
    await learn(allBut(4, 9));
    const seen = new Set<string>();
    for (let i = 0; i < 4; i += 1) {
      seen.add(factOn());
      await getIt();
    }
    expect([...seen]).toEqual(['3 × 4', '3 × 9']);
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    expect(said.at(-1)).toBe('You worked on 2 facts.');
    expect(screen.queryByRole('button', { name: /more$/ })).toBeNull();
  });

  it('a row to look at again is one of them, and a nearly or known one is not', async () => {
    await learn({ '0': 'known', '1': 'nearly', '2': 'missed' });
    expect(factOn()).toBe('3 × 2');
  });

  it('none left opens the whole table, with no way to cards there are none of', async () => {
    await learn(allBut());
    expect(within(screen.getByRole('list', { name: 'The 3 times table' })).getAllByRole('listitem')).toHaveLength(13);
    expect(screen.queryByTestId('learn-card')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Back to the cards' })).toBeNull();
    expect(said).toEqual([]);
  });

  it('lit rows open the whole table', async () => {
    holdPlace({ mode: 'learn', table: 3, lit: [2] });
    render(<TimesTables keep={memoryKeep(kept())} facts={memoryFactStore()} speak={speak} />);
    const rows = within(await screen.findByRole('list', { name: 'The 3 times table' })).getAllByRole('listitem');
    expect(rows).toHaveLength(13);
    expect(rows[2]).toHaveAttribute('data-lit', 'true');
    expect(screen.queryByTestId('learn-card')).toBeNull();
  });
});

describe('AC3: the answer is hidden until the flip', () => {
  /** Every attribute in the page: a label, a picture's name, a title or a data- attribute could give it away as well as the text. */
  const attributes = (): string => [...document.body.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => `${a.name}=${a.value}`)).join(' ');

  it('is nowhere in the page after "My turn", and is shown and said after the flip', async () => {
    await learn(allBut(7, 8, 9));
    expect(document.body.textContent).toMatch(/21/);
    await tap('My turn');
    expect(screen.getByTestId('learn-fact')).toHaveTextContent(/^3 × 7 = \?$/);
    expect(document.body.textContent).not.toMatch(/21/);
    expect(attributes()).not.toMatch(/\b21\b/);
    expect(card().querySelector('[data-coin]')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
    said = [];
    await tap('Flip');
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 7 = 21');
    expect(said).toEqual(['3 times 7 is 21']);
  });

  it('a tap on the card flips it too', async () => {
    await learn(allBut(7, 8, 9));
    await tap('My turn');
    await tapTheCard();
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 7 = 21');
    expect(screen.getByRole('button', { name: 'I got it' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Not yet' })).toBeInTheDocument();
  });

  it('turns the card, and changes it with no turn under less motion', async () => {
    const animate = vi.fn();
    const original = Element.prototype.animate;
    Element.prototype.animate = animate as unknown as typeof original;
    try {
      await learn(allBut(7, 8, 9));
      await tap('My turn');
      animate.mockClear();
      await tap('Flip');
      expect(JSON.stringify(animate.mock.calls)).toContain('rotateY');
      cleanup();
      animate.mockClear();
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
      await learn(allBut(7, 8, 9));
      await tap('My turn');
      await tap('Flip');
      expect(animate).not.toHaveBeenCalled();
      expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 7 = 21');
    } finally {
      Element.prototype.animate = original;
    }
  });
});

describe('AC4: "Not yet", and each fact got twice', () => {
  it('shows the fact once more, and brings the card back after the next one', async () => {
    await learn(allBut(4, 5, 6));
    await tap('My turn');
    await tap('Flip');
    said = [];
    await tap('Not yet');
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 4 = 12');
    expect(said).toEqual(['3 times 4 is 12', 'Now you say it.']);
    expect(document.body.textContent).not.toMatch(/wrong|miss|fail/i);
    await tap('Next');
    expect(factOn()).toBe('3 × 5');
    await getIt();
    // back again, asked: he has just seen it
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 4 = ?');
    await getIt();
    expect(factOn()).toBe('3 × 6');
  });

  it('ends only when each was got twice, the second asking in another order and with no showing first', async () => {
    await learn(allBut(4, 5, 6));
    const first: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      first.push(factOn());
      await getIt();
    }
    expect(first).toEqual(['3 × 4', '3 × 5', '3 × 6']);
    const second: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      expect(screen.queryByText(/You worked on/)).toBeNull();
      expect(screen.queryByRole('button', { name: 'My turn' })).toBeNull();
      second.push(factOn());
      await getIt();
    }
    expect(screen.getByText('You worked on 3 facts.')).toBeInTheDocument();
    expect([...second].sort()).toEqual(first);
    expect(second).not.toEqual(first);
  });

  it('does not end on a fact not yet got a second time', async () => {
    await learn(allBut(4, 5, 6));
    for (let i = 0; i < 5; i += 1) await getIt();
    const last = factOn();
    await tap('Flip');
    await tap('Not yet');
    await tap('Next');
    expect(screen.queryByText(/You worked on/)).toBeNull();
    expect(screen.getByTestId('learn-fact')).toHaveTextContent(`${last} = ?`);
    await getIt();
    expect(screen.getByText('You worked on 3 facts.')).toBeInTheDocument();
  });
});

describe('AC5: the end, and nothing written', () => {
  const run = async (): Promise<void> => {
    for (let i = 0; i < 6; i += 1) await getIt();
  };

  it('leaves the keep and the facts as they were', async () => {
    const keep = memoryKeep(kept({ '0': 'known', '2': 'missed' }));
    const facts = memoryFactStore();
    const saved = [vi.spyOn(keep, 'save'), vi.spyOn(facts, 'save')];
    const before = JSON.stringify([await keep.load(), await facts.load()]);
    await learn(undefined, keep, facts);
    await tap('My turn');
    await tap('Flip');
    await tap('Not yet');
    await tap('Next');
    await run();
    expect(screen.getByText('You worked on 3 facts.')).toBeInTheDocument();
    expect(JSON.stringify([await keep.load(), await facts.load()])).toBe(before);
    for (const save of saved) expect(save).not.toHaveBeenCalled();
    await tap('Done');
    expect(await screen.findByRole('list', { name: 'Times tables' })).toBeInTheDocument();
    expect(JSON.stringify([await keep.load(), await facts.load()])).toBe(before);
  });

  it('"Try them for real" opens Drill on those rows alone', async () => {
    await learn(allBut(4, 5, 9));
    await run();
    await tap('Try them for real');
    const rows = within(screen.getByRole('list', { name: 'Drill the 3 times table' })).getAllByRole('listitem');
    expect(rows.map((row) => row.dataset.testid)).toEqual(['row-3 × 4', 'row-3 × 5', 'row-3 × 9']);
    expect(rows.map((row) => row.dataset.state)).toEqual(['blank', 'blank', 'blank']);
  });

  it('"3 more" brings the next three, then the last one is "1 more"', async () => {
    await learn(allBut(1, 2, 4, 6, 7, 8, 11));
    await run();
    await tap('3 more');
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 11 = 33');
    await run();
    await tap('1 more');
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('3 × 4 = 12');
    await getIt();
    await getIt();
    expect(screen.getByText('You worked on 1 fact.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /more$/ })).toBeNull();
  });

  it('"See the whole table" opens the chart, and its button comes back to the card he was on', async () => {
    await learn(allBut(4, 5, 6));
    await getIt();
    await tap('See the whole table');
    expect(within(screen.getByRole('list', { name: 'The 3 times table' })).getAllByRole('listitem')).toHaveLength(13);
    await tap('Back to the cards');
    expect(factOn()).toBe('3 × 5');
    expect(screen.queryByRole('list')).toBeNull();
  });
});

describe('mw-r3lxnc9.8: Drill from the cards’ end holds only the three', () => {
  const drillRows = (): HTMLElement[] => within(screen.getByRole('list', { name: 'Drill the 3 times table' })).getAllByRole('listitem');
  /** Every attribute in the page, the marks' labels among them. */
  const attributes = (): string => [...document.body.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => `${a.name}=${a.value}`)).join(' ');
  const toDrill = async () => {
    const stores = await learn();
    for (let i = 0; i < 6; i += 1) await getIt();
    await tap('Try them for real');
    return stores;
  };
  const answer = async (label: string, digits: string): Promise<void> => {
    await act(async () => void fireEvent.click(within(screen.getByTestId(`row-${label}`)).getByRole('button')));
    const form = screen.getByRole('button', { name: 'Check' }).closest('form') as HTMLFormElement;
    for (const digit of digits) await act(async () => void fireEvent.click(within(form).getByText(digit, { selector: 'button' })));
    await act(async () => void fireEvent.click(within(form).getByText('Check', { selector: 'button' })));
  };

  it('AC1: after "Try them for real" on ×3 with no marks there are three rows and no other answer, in text or label', async () => {
    await toDrill();
    expect(drillRows().map((row) => row.dataset.testid)).toEqual(['row-3 × 1', 'row-3 × 2', 'row-3 × 3']);
    expect(screen.queryByRole('img', { name: /right/i })).toBeNull();
    for (const row of [0, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
      const product = new RegExp(`\\b${3 * row}\\b`);
      expect(screen.getByRole('list', { name: 'Drill the 3 times table' }).textContent).not.toMatch(product);
      expect(document.body.textContent).not.toContain(`3 × ${row}`);
      expect(attributes()).not.toContain(`3 × ${row}`);
    }
    expect(attributes()).not.toMatch(/Right/);
  });

  it('AC2: the three answered right end the round as Drill’s round ends, and write what they wrote before', async () => {
    const { keep, facts } = await toDrill();
    const before = JSON.stringify(await keep.load());
    for (const [label, product] of [['3 × 1', '3'], ['3 × 2', '6'], ['3 × 3', '9']] as const) await answer(label, product);
    expect(screen.getByTestId('score')).toHaveTextContent('3 right, 0 missed');
    expect(screen.getByText('All done!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start again' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    expect(JSON.stringify(await keep.load())).toBe(before);
    expect((await facts.load()).facts).toEqual({});
  });

  it('"Start again" and "Drill the ones I missed" bring no other row', async () => {
    await toDrill();
    await act(async () => void fireEvent.click(within(screen.getByTestId('row-3 × 1')).getByRole('button')));
    await tap('Not sure');
    await answer('3 × 2', '6');
    await answer('3 × 3', '9');
    await tap('Drill the ones I missed (1)');
    expect(drillRows().map((row) => row.dataset.testid)).toEqual(['row-3 × 1', 'row-3 × 2', 'row-3 × 3']);
    await answer('3 × 1', '3');
    await tap('Start again');
    expect(drillRows().map((row) => row.dataset.testid)).toEqual(['row-3 × 1', 'row-3 × 2', 'row-3 × 3']);
    expect(drillRows().map((row) => row.dataset.state)).toEqual(['blank', 'blank', 'blank']);
  });
});

describe('mw-r3lxnc9.9: the cards teach the facts he does not know, look-alikes apart', () => {
  const YES = Array.from({ length: 5 }, () => true);
  /** ×3 open with ×1, ×2, ×5 and ×10 solid. */
  const solidKeep = () => memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3, 5, 10], tableTries: { '1': YES, '2': YES, '5': YES, '10': YES } });

  it('opens on 3 × 3, not 3 × 0, and its next cards begin with 3 × 9', async () => {
    await learn(undefined, solidKeep());
    expect(factOn()).toBe('3 × 3');
    const met: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      met.push(factOn());
      await getIt();
    }
    expect(met.slice(0, 3)).toEqual(['3 × 3', '3 × 4', '3 × 6']);
    await tap('2 more');
    expect(factOn()).toBe('3 × 9');
  });

  it('opens the chart when every fact of the table is at know it', async () => {
    const facts = memoryFactStore({ facts: Object.fromEntries(factsOfTable(TIMES, 3).map((key) => [key, { last: [true], review: nextReview(undefined, true, 0) }])), times: {} });
    await learn(undefined, solidKeep(), facts);
    expect(screen.queryByTestId('learn-card')).toBeNull();
    expect(screen.getByRole('list', { name: 'The 3 times table' })).toBeInTheDocument();
  });
});

describe('AC6: the cards on a family that is not times', () => {
  it('run from the first card to Drill, in its own words, with no picture and no error', async () => {
    const errors = vi.spyOn(console, 'error');
    const keep = memoryKeep({ placement: null, tries: {}, families: { take: { tables: [1, 2] } } });
    render(<TableFamilyScreen family={TAKE} keep={keep} facts={memoryFactStore()} speak={speak} />);
    await openLearn('Learn the −2 table');
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('2 − 2 = 0');
    expect(said[0]).toBe('2 take away 2 is 0');
    expect(screen.queryByRole('img')).toBeNull();
    for (let i = 0; i < 6; i += 1) await getIt();
    expect(screen.getByText('You worked on 3 facts.')).toBeInTheDocument();
    await tap('Try them for real');
    expect(screen.getByRole('list', { name: 'Drill the take 2 table' })).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
