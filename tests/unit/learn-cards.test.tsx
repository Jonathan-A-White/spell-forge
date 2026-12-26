// tests/unit/learn-cards.test.tsx: Learn runs a sitting of new facts, one big card at a time (mw-r3lxnc9.15; docs/make-it-stick.md, screens 1 to 4 and 6, decisions 1 and 2): two facts he does not
// know, each shown and said by itself, asked with its answer nowhere in the page, flipped, and then asked by the phone on the number pad after 1, 2 and 3 other cards, among facts he knows; the
// mend after a miss or a "Not yet", the third miss, the dots, the end and its ways on, and the early end; that a run writes nothing; and the same cards on a family that is not times. The order of
// a sitting's cards is meet-sitting.ts's (meet-sitting.test.ts). What a sitting keeps is learn-keep.test.ts's; here (mw-r3lxnc9.16) how many it teaches, the two a day, the pay and leaving. Last, the Drill that holds some rows alone (mw-r3lxnc9.8), which the cards opened until this story and Time me still does.
import { nextReview } from 'learn-kit/graph';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { TIMES, type MathsFamily } from '../../src/learn/maths';
import { emptyMeets, factsOfTable, type Meeting, type Meets, type RowMark } from '../../src/learn/table-family';
import { usePacksHeld } from '../../src/features/rewards/hatch-hold';
import type { Earned, Earning } from '../../src/rewards';
import { memoryMeetStore, type MeetStore } from '../../src/worlds/maths/meet-store';
import { memoryFactStore, type FactsKept } from '../../src/worlds/maths/fact-store';
import { cardsOver, factsAfter, factsToLearn, moreCards, startCards, tapCard, type CardRun, type CardTap, type Knows } from '../../src/worlds/maths/learn-cards.ts';
import { memoryKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { TableDrill } from '../../src/worlds/maths/times-table-drill';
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

/**
 * The button of that name, by its label or else its words, or null; two of a name are an error, as with getByRole. The taps of a sitting go through here:
 * getByRole works out the roles and styles of the whole page at each call, which was nearly all of this file's time (mw-r3lxnc9.43). An assertion about
 * what a screen offers still asks by role.
 */
const buttonNamed = (name: string, root: ParentNode = document.body): HTMLElement | null => {
  const found = [...root.querySelectorAll<HTMLElement>('button, [role="button"]')].filter(
    (button) => (button.getAttribute('aria-label') ?? button.textContent?.trim()) === name && !button.closest('[hidden], [inert], [aria-hidden="true"]'),
  );
  if (found.length > 1) throw new Error(`${found.length} buttons named ${name}`);
  return found[0] ?? null;
};
const theButton = (name: string, root?: ParentNode): HTMLElement => {
  const found = buttonNamed(name, root);
  if (!found) throw new Error(`no button named ${name}`);
  return found;
};
const tap = async (name: string): Promise<void> => {
  await act(async () => void fireEvent.click(theButton(name)));
};
/** Taps a Learn button once the list is drawn. The wait is outside act(), which would hold the draw back. */
const openLearn = async (name: string): Promise<void> => {
  await waitFor(() => theButton(name));
  await tap(name);
};
const card = (): HTMLElement => screen.getByTestId('learn-card');
const tapTheCard = async (): Promise<void> => {
  await act(async () => void fireEvent.click(card()));
};
/** The fact on the card, '3 × 4', whether it is a card he flips or the number pad's. */
const factOn = (): string => {
  const flipCard = screen.queryByTestId('learn-fact');
  const text = flipCard ? flipCard.textContent : within(screen.getByTestId('do-card')).getByText(/ = /).textContent;
  return (text ?? '').replace(/ = .*$/, '');
};
const onThePad = (): boolean => screen.queryByTestId('do-card') !== null;
/** The answer to the fact on the card, worked out as its family writes it. */
const answerTo = (fact: string): string => {
  const [a, sign, b] = fact.split(' ');
  return String(sign === '×' ? Number(a) * Number(b) : Number(a) - Number(b));
};
const typeIn = async (digits: string): Promise<void> => {
  for (const name of digits) await act(async () => void fireEvent.click(theButton(name, document.querySelector('[role="group"][aria-label="Number pad"]')!)));
};
/** A right answer on the pad, and the tap on the card that moves on at once. */
const rightOnThePad = async (): Promise<void> => {
  // held before the answer: left to itself the card moves on after a second, and a tap on one that has gone does nothing
  const drawn = screen.getByTestId('do-card');
  await typeIn(answerTo(factOn()));
  await tap('Check');
  await act(async () => void fireEvent.click(drawn));
};
/** The mend: the fact is in sight and he taps it in. */
const tapItIn = async (): Promise<void> => typeIn(answerTo(factOn()));

/** Opens Learn on ×3 from the list. */
const learn = async (rows?: Record<string, RowMark>, keep = memoryKeep(kept(rows)), facts = memoryFactStore()) => {
  render(<TimesTables keep={keep} facts={facts} speak={speak} />);
  await openLearn('Learn the ×3 table');
  return { keep, facts };
};

/** Gets the card on the screen: a card he flips from its showing or its asking, the pad's by the right answer, or the mend tapped in. */
const getIt = async (): Promise<void> => {
  if (screen.queryByText('Tap it in.')) return tapItIn();
  if (onThePad()) return rightOnThePad();
  if (buttonNamed('My turn')) await tap('My turn');
  if (buttonNamed('Flip')) await tap('Flip');
  await tap('I got it');
};
const isOver = (): boolean => screen.queryByTestId('learn-over') !== null;
/** What the card on the screen is: 'look 3 × 4', 'ask 3 × 4' or 'mend 3 × 4'. */
const cardOn = (): string => `${onThePad() ? (screen.queryByText('Tap it in.') ? 'mend' : 'ask') : 'look'} ${factOn()}`;
/** Plays the sitting to its end, or until `stop` says so, and gives the cards it showed. What `misses` holds of is met with "Show me" on the pad, or "Not yet" on the flip card. */
const play = async (misses: (card: string, nth: number) => boolean = () => false, { stop = () => false, each = () => undefined }: { stop?: () => boolean; each?: () => void } = {}): Promise<string[]> => {
  const shown: string[] = [];
  while (!isOver() && !stop()) {
    if (shown.length > 60) throw new Error(`no end after ${shown.join(', ')}`);
    const now = cardOn();
    shown.push(now);
    each();
    const missed = misses(now, shown.filter((card) => card === now).length);
    if (missed && now.startsWith('ask')) await tap('Show me');
    else if (missed && now.startsWith('look')) {
      await tap('My turn');
      await tap('Flip');
      await tap('Not yet');
    } else await getIt();
  }
  return shown;
};
/** Plays on to the next new fact's look card. */
const toTheNextLook = async (): Promise<void> => {
  const from = factOn();
  await play(undefined, { stop: () => cardOn().startsWith('look') && factOn() !== from });
};

const YES = Array.from({ length: 5 }, () => true);
/** ×3 open with ×1, ×2, ×5 and ×10 solid. */
const solidKeep = () => memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3, 5, 10], tableTries: { '1': YES, '2': YES, '5': YES, '10': YES } });
/** Facts at know it, the first given answered longest ago. */
const knowIt = (...facts: string[]): FactsKept['facts'] => Object.fromEntries(facts.map((fact, i) => [fact, { last: [true], review: nextReview(undefined, true, i * 1000) }]));

const TRICKY = 'This one is tricky. It comes back another day.';
const TOMORROW = 'See if they are still there tomorrow.';
const TIRED = 'Good work. That is enough for now.';

beforeEach(async () => {
  cleanup();
  clearPlace();
  // Learn keeps its meetings on the phone when a test gives no store of its own; a sitting the unmount left is written a moment later, so wait before wiping
  await new Promise((done) => setTimeout(done, 0));
  localStorage.clear();
  said = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the rules of the cards', () => {
  const NOW = 1_000_000;
  const knows = (over: Partial<Knows> = {}): Knows => ({ table: 3, marks: {}, records: {}, solid: [], open: [1, 2, 3], ...over });
  const start = (over: Partial<Knows> = {}): CardRun => startCards(TIMES, knows(over), NOW)!;
  const taps = (run: CardRun, ...all: CardTap[]): CardRun => all.reduce(tapCard, run);
  const taught = (run: CardRun): string[] => run.sitting.taught.map((t) => t.fact);

  it('teaches two facts he does not know, look-alikes apart, passing by the ones met before', () => {
    expect(factsToLearn(TIMES, knows())).toEqual(['1x3', '2x3']);
    expect(factsToLearn(TIMES, knows({ solid: [1, 2, 5, 10] }))).toEqual(['3x3', '3x4']);
    // 3 × 4 and 3 × 7 are made of the same digits
    expect(factsToLearn(TIMES, knows({ marks: allBut(4, 7, 9) }))).toEqual(['3x4', '3x9']);
    expect(factsToLearn(TIMES, knows({ marks: allBut(4, 9) }), ['3x4', '3x9'])).toEqual([]);
    expect(factsToLearn(TAKE, knows({ table: 2, open: [2] }))).toEqual(['2m2', '3m2']);
  });

  it('there are no cards with nothing to teach', () => {
    expect(startCards(TIMES, knows({ marks: allBut() }), NOW)).toBeNull();
  });

  it('a look card is shown, asked and flipped before he marks it; "I got it" brings the next card and "Not yet" the mend', () => {
    const run = start({ solid: [1, 2] });
    expect(run).toMatchObject({ step: 'show', sitting: { card: { kind: 'look', fact: '3x3' } } });
    expect(tapCard(run, 'my-turn').step).toBe('ask');
    expect(taps(run, 'my-turn', 'flip').step).toBe('flipped');
    expect(taps(run, 'my-turn', 'flip', 'got-it')).toMatchObject({ step: 'show', dealt: true, sitting: { card: { kind: 'ask', fact: '0x3', cold: true } } });
    const mend = taps(run, 'my-turn', 'flip', 'not-yet');
    expect(mend).toMatchObject({ dealt: false, sitting: { card: { kind: 'mend', fact: '3x3' } } });
    expect(tapCard(mend, 'mended')).toMatchObject({ dealt: true, sitting: { card: { kind: 'ask', fact: '0x3' } } });
  });

  it('a tap that is not the step’s own changes nothing', () => {
    const run = start();
    for (const other of ['flip', 'got-it', 'not-yet', 'mended', 'right', 'miss'] as const) expect(tapCard(run, other)).toBe(run);
    const asking = taps(run, 'my-turn', 'flip', 'got-it');
    for (const other of ['my-turn', 'flip', 'got-it', 'not-yet', 'mended'] as const) expect(tapCard(asking, other)).toBe(asking);
    expect(cardsOver(asking)).toBe(false);
  });

  it('More facts is a sitting of the facts after these, and there is none with none left', () => {
    const table = knows({ marks: allBut(4, 9, 11) });
    let run = startCards(TIMES, table, NOW)!;
    expect(taught(run)).toEqual(['3x4', '3x9']);
    while (!cardsOver(run)) run = run.sitting.card.kind === 'look' ? taps(run, 'my-turn', 'flip', 'got-it') : tapCard(run, 'right');
    expect(factsAfter(TIMES, table, run)).toEqual(['3x11']);
    const more = moreCards(TIMES, table, run, NOW)!;
    expect(taught(more)).toEqual(['3x11']);
    expect(factsAfter(TIMES, table, more)).toEqual([]);
    expect(moreCards(TIMES, table, more, NOW)).toBeNull();
  });
});

describe('mw-r3lxnc9.15 AC1: a sitting of two new facts', () => {
  const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const NAMING = /^(aria-|data-|title$|alt$|name$|value$|placeholder$)/;
  /** What the page says and names, with the pad's digit tiles, the table's name and the question itself taken out. */
  const allButTheTiles = (question: string): string => {
    const page = document.body.cloneNode(true) as HTMLElement;
    for (const button of page.querySelectorAll('[aria-label="Number pad"] button')) if (DIGITS.includes(button.textContent ?? '')) button.remove();
    page.querySelector('h1')?.remove();
    const named = [...page.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((a) => NAMING.test(a.name)).map((a) => a.value));
    return [page.textContent, ...named].join(' ').replaceAll(question, '');
  };
  const holdsNoAnswer = (): void => {
    const fact = factOn();
    expect(screen.getByText(`${fact} = ?`)).toBeInTheDocument();
    expect(allButTheTiles(`${fact} = ?`), fact).not.toMatch(new RegExp(`\\b${answerTo(fact)}\\b`));
  };

  it('shows the 13 cards of the design’s worked sitting in order, and no asking shows or names its answer', async () => {
    await learn(undefined, solidKeep());
    const cards: string[] = [];
    while (!isOver()) {
      cards.push(cardOn());
      if (cards.at(-1)!.startsWith('look')) {
        await tap('My turn');
        holdsNoAnswer();
        expect(card().querySelector('[data-coin]')).toBeNull();
      } else {
        holdsNoAnswer();
        expect(screen.getByLabelText('Your answer')).toBeEmptyDOMElement();
        expect(said.at(-1)).toBe(`${factOn().replace('×', 'times')}?`);
      }
      await getIt();
    }
    expect(cards).toEqual([
      'look 3 × 3',
      'ask 3 × 0',
      'ask 3 × 3',
      'look 3 × 4',
      'ask 3 × 1',
      'ask 3 × 4',
      'ask 3 × 3',
      'ask 3 × 2',
      'ask 3 × 4',
      'ask 3 × 5',
      'ask 3 × 3',
      'ask 3 × 10',
      'ask 3 × 4',
    ]);
  });

  it('a fact he knows is answered with "Yes." alone, and a new one with the whole fact', async () => {
    await learn(undefined, solidKeep());
    await getIt();
    await rightOnThePad();
    expect(said).toContain('Yes.');
    expect(said.join()).not.toContain('3 times 0 is 0');
    said = [];
    await rightOnThePad();
    expect(said).toContain('Yes. 3 times 3 is 9.');
  });

  it('has a dot for each fact taught, which fills when the fact is in for today', async () => {
    await learn(undefined, solidKeep());
    const filled = (): string => screen.getAllByTestId('learn-dot').map((dot) => dot.dataset.in).join();
    const seen: string[] = [];
    await play(undefined, { each: () => void seen.push(filled()) });
    // the first fact is in after its third asking, card 11; the second after the last card, and then the end has its ticks
    expect(seen).toEqual([...Array.from({ length: 11 }, () => 'false,false'), 'true,false', 'true,false']);
    expect(screen.queryByTestId('learn-dot')).toBeNull();
  });

  it('says how the dots stand in words, with no digit that could be an answer', async () => {
    await learn(undefined, solidKeep());
    expect(screen.getByRole('group', { name: 'Facts in for today: none of two' })).toBeInTheDocument();
    await play(undefined, { stop: () => screen.queryAllByTestId('learn-dot').some((dot) => dot.dataset.in === 'true') });
    expect(screen.getByRole('group', { name: 'Facts in for today: one of two' })).toBeInTheDocument();
  });
});

describe('mw-r3lxnc9.15 AC2: a miss, a "Not yet" and the third miss', () => {
  it('"Not yet" draws the mend, and the fact is asked after one other card', async () => {
    await learn(undefined, solidKeep());
    const cards = await play((now) => now === 'look 3 × 3');
    expect(cards.slice(0, 5)).toEqual(['look 3 × 3', 'mend 3 × 3', 'ask 3 × 0', 'ask 3 × 3', 'look 3 × 4']);
  });

  it('a miss at an asking draws the mend, and the fact is asked again after one other card', async () => {
    await learn(undefined, solidKeep());
    const cards = await play((now, nth) => now === 'ask 3 × 3' && nth === 1);
    expect(cards.slice(2, 6)).toEqual(['ask 3 × 3', 'mend 3 × 3', 'look 3 × 4', 'ask 3 × 3']);
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    expect(said).not.toContain(TRICKY);
  });

  it('a wrong answer on the tiles is the same miss', async () => {
    await learn(undefined, solidKeep());
    await play(undefined, { stop: () => cardOn() === 'ask 3 × 3' });
    await typeIn('99');
    said = [];
    await tap('Check');
    expect(cardOn()).toBe('mend 3 × 3');
    expect(screen.getByText('3 × 3 = 9')).toBeInTheDocument();
    expect(said).toEqual(['3 times 3 is 9. Tap it in.']);
  });

  it('the third miss of a fact says that it is tricky, once, and the sitting still ends, on a right answer', async () => {
    await learn(undefined, solidKeep());
    const drawn: string[] = [];
    const cards = await play((now) => now === 'ask 3 × 3', { each: () => void (screen.queryByText(TRICKY) && drawn.push(cardOn())) });
    expect(cards.filter((shown) => shown === 'mend 3 × 3')).toHaveLength(3);
    expect(drawn).toEqual(['mend 3 × 3']);
    expect(said.filter((line) => line === TRICKY)).toHaveLength(1);
    // the fact and what to do are said after it, so that the last thing he hears is what to do
    expect(said[said.indexOf(TRICKY) + 1]).toBe('3 times 3 is 9. Tap it in.');
    // put down: not asked again, and the last card is one he got
    expect(cards.lastIndexOf('ask 3 × 3')).toBeLessThan(cards.lastIndexOf('mend 3 × 3'));
    expect(cards.at(-1)).toMatch(/^ask/);
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    expect(screen.getAllByTestId('learn-met').map((met) => `${met.textContent} ${met.dataset.in}`)).toEqual(['3 × 3 false', '3 × 4 true']);
    expect(screen.getByText(TOMORROW)).toBeInTheDocument();
  });

  it('a speaker tap on the tricky card says the fact again and not the line', async () => {
    await learn(undefined, solidKeep());
    await play((now) => now === 'ask 3 × 3', { stop: () => screen.queryByText(TRICKY) !== null });
    said = [];
    await act(async () => void fireEvent.click(within(screen.getByTestId('do-card')).getByRole('button', { name: /again/i })));
    expect(said).toEqual(['3 times 3 is 9. Tap it in.']);
  });

  it('with no fact in for today the end does not say to see if they are still there', async () => {
    await learn(undefined, solidKeep());
    await play((now) => now === 'ask 3 × 3' || now === 'ask 3 × 4');
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    expect(screen.queryByText(TOMORROW)).toBeNull();
    expect(said).not.toContain(TOMORROW);
    expect(said.filter((line) => line === TRICKY)).toHaveLength(2);
  });

  it('no card draws the words wrong or missed, whatever he answers', async () => {
    const noBlame = (): void => expect(document.body.innerHTML).not.toMatch(/wrong|missed|fail/i);
    await learn(undefined, solidKeep());
    await play((now) => !now.startsWith('mend'), { each: noBlame });
    noBlame();
    expect(isOver()).toBe(true);
  });
});

describe('mw-r3lxnc9.15 AC3: the known facts between', () => {
  it('are this table’s probably-known facts first, then facts of the other open tables, and none twice while another is left', async () => {
    // ×1 and ×2 solid: 3 × 0, 3 × 1 and 3 × 2 are probably known; two facts of ×2 and ×1 are at know it, and one of ×7, which is not open
    const keep = memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': YES, '2': YES } });
    await learn(undefined, keep, memoryFactStore({ facts: knowIt('2x8', '1x9', '7x7'), times: {} }));
    const cards = await play();
    const known = cards.filter((shown) => shown.startsWith('ask') && !/3 × (3|4)$/.test(shown));
    expect(known).toEqual(['ask 3 × 0', 'ask 3 × 1', 'ask 3 × 2', 'ask 2 × 8', 'ask 1 × 9']);
  });
});

describe('mw-r3lxnc9.15 AC4: the end', () => {
  it('counts the facts, ticks each, and says to see tomorrow; Done is the large button and nothing leads to Drill', async () => {
    await learn(undefined, solidKeep());
    await play();
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    const met = screen.getAllByTestId('learn-met');
    expect(met.map((one) => one.textContent)).toEqual(['3 × 3', '3 × 4']);
    for (const one of met) expect(within(one).getByRole('img', { name: 'in for today' })).toBeInTheDocument();
    expect(screen.getByText(TOMORROW)).toBeInTheDocument();
    expect(said.slice(-2)).toEqual(['You worked on 2 facts.', TOMORROW]);
    expect(screen.getByRole('button', { name: 'See the whole table' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try them for real' })).toBeNull();
    await tap('Done');
    expect(await screen.findByRole('list', { name: 'Times tables' })).toBeInTheDocument();
  });

  it('"More facts" is another sitting, of the facts after these, unlike them', async () => {
    await learn(undefined, solidKeep());
    await play();
    await tap('More facts');
    expect(cardOn()).toBe('look 3 × 6');
    const cards = await play();
    expect(cards.filter((shown) => shown.startsWith('look'))).toEqual(['look 3 × 6', 'look 3 × 9']);
  });

  it('with no fact left there is no "More facts", and one fact is counted as one', async () => {
    await learn(allBut(4));
    await play();
    expect(screen.getByText('You worked on 1 fact.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'More facts' })).toBeNull();
  });

  it('"See the whole table" at the end comes back to the end', async () => {
    await learn(allBut(4));
    await play();
    await tap('See the whole table');
    await tap('Back to the cards');
    expect(isOver()).toBe(true);
  });

  it('two facts at know it missed running end it kindly: "Good work. That is enough for now." and no "More facts"', async () => {
    const facts = memoryFactStore({ facts: knowIt('0x3', '1x3', '2x3', '2x8'), times: {} });
    await learn(undefined, undefined, facts);
    const cards = await play((now) => /3 × (0|1|2)$/.test(now));
    expect(cards.at(-1)).toMatch(/^mend 3 × (1|2)$/);
    expect(screen.getByText(TIRED)).toBeInTheDocument();
    expect(said.at(-1)).toBe(TIRED);
    expect(screen.queryByText(/You worked on/)).toBeNull();
    expect(screen.queryByText(TOMORROW)).toBeNull();
    expect(screen.queryByRole('button', { name: 'More facts' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });

  it('mw-r3lxnc9.59: after a sitting that ended early, Learn opened again the same day starts a sitting', async () => {
    const facts = memoryFactStore({ facts: knowIt('0x3', '1x3', '2x3', '2x8'), times: {} });
    const { keep } = await learn(undefined, undefined, facts);
    await play((now) => /3 × (0|1|2)$/.test(now));
    expect(screen.getByText('Good work. That is enough for now.')).toBeInTheDocument();
    await tap('Done');
    cleanup();
    clearPlace();
    await learn(undefined, keep, facts);
    expect(isOver()).toBe(false);
    expect(screen.getByTestId('learn-card')).toBeInTheDocument();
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
    await learn(allBut(4, 9));
    const coins = () => card().querySelectorAll('[data-coin]');
    expect(coins()).toHaveLength(12);
    expect(screen.getByRole('img', { name: '3 rows of 4 coins' })).toBeInTheDocument();
    await toTheNextLook();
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
    expect(said).toEqual(['3 times 4 is 12', 'Say it out loud. Then flip.']);
  });

  it('tells the tutor he is studying the table, and no product', async () => {
    await learn(allBut(4, 5, 6));
    expect(currentScreen()?.facts).toEqual(['Studying the 3 times table']);
  });
});

describe('AC2: which facts', () => {
  it('two left, two look cards', async () => {
    await learn(allBut(4, 9));
    const cards = await play();
    expect(cards.filter((shown) => shown.startsWith('look'))).toEqual(['look 3 × 4', 'look 3 × 9']);
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'More facts' })).toBeNull();
  });

  it('a row to look at again is one of them, and a nearly or known one is not', async () => {
    await learn({ '0': 'known', '1': 'nearly', '2': 'missed' });
    expect(factOn()).toBe('3 × 2');
  });

  it('a row red on the other table of its fact is one of them, though that table is solid (mw-r3lxnc9.43)', async () => {
    const keep = memoryKeep({ placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '2': YES }, tablePath: { '2': { rows: { '3': 'missed' } }, '3': { rows: allBut(2) } } });
    await learn(undefined, keep);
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

describe('AC4: "Not yet"', () => {
  it('shows the fact to be tapped in, with no "Next", and goes on to the next card', async () => {
    await learn(allBut(4, 5, 6));
    await tap('My turn');
    await tap('Flip');
    said = [];
    await tap('Not yet');
    expect(screen.getByText('3 × 4 = 12')).toBeInTheDocument();
    expect(screen.getByText('Tap it in.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    expect(said).toEqual(['3 times 4 is 12. Tap it in.']);
    expect(document.body.textContent).not.toMatch(/wrong|miss|fail/i);
    await tapItIn();
    // the only fact he is taken to know here
    expect(cardOn()).toBe('ask 3 × 0');
  });

  it('the flip card says "Say it. Then flip.", aloud as "Say it out loud. Then flip."', async () => {
    await learn(allBut(7, 8, 9));
    said = [];
    await tap('My turn');
    expect(screen.getByText('Say it. Then flip.')).toBeInTheDocument();
    expect(said).toEqual(['Say it out loud. Then flip.']);
    await tap('Flip');
    expect(screen.queryByText('Say it. Then flip.')).toBeNull();
  });
});

describe('AC5: the end, and what is written', () => {
  it('writes no miss and no record for a new fact, raises the marks of those in for today, and writes the known facts asked cold', async () => {
    const keep = memoryKeep(kept({ '0': 'known', '2': 'missed' }));
    const facts = memoryFactStore({ facts: knowIt('1x1', '1x2', '2x2'), times: {} });
    const before = await keep.load();
    await learn(undefined, keep, facts);
    const cards = await play((now, nth) => nth === 1 && (now.startsWith('look') || now === 'ask 3 × 2' || now === 'ask 1 × 1'));
    expect(cards).toContain('mend 1 × 1');
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    const after = await keep.load();
    // 3 × 1 and 3 × 2 were the new facts
    expect(after.tablePath?.['3']?.rows).toEqual({ '0': 'known', '1': 'nearly', '2': 'nearly' });
    expect({ ...after, tablePath: undefined }).toEqual({ ...before, tablePath: undefined });
    const all = (await facts.load()).facts;
    expect(all['1x1']!.last).toEqual([true, false]);
    expect(all['1x2']!.last.length).toBeGreaterThan(1);
    expect(all['1x2']!.last).not.toContain(false);
    expect(all).not.toHaveProperty('2x3');
    await tap('Done');
    expect(await screen.findByRole('list', { name: 'Times tables' })).toBeInTheDocument();
  });

  it('"See the whole table" opens the chart, and its button comes back to the card he was on', async () => {
    await learn(allBut(4, 5, 6));
    await tap('My turn');
    await tap('Flip');
    await tap('See the whole table');
    expect(within(screen.getByRole('list', { name: 'The 3 times table' })).getAllByRole('listitem')).toHaveLength(13);
    await tap('Back to the cards');
    expect(factOn()).toBe('3 × 4');
    expect(card()).toHaveAttribute('data-step', 'flipped');
    expect(screen.queryByRole('list')).toBeNull();
    // and from the pad
    await getIt();
    const fact = factOn();
    await tap('See the whole table');
    await tap('Back to the cards');
    expect(onThePad()).toBe(true);
    expect(screen.getByText(`${fact} = ?`)).toBeInTheDocument();
  });
});

describe('mw-r3lxnc9.31: the whole table opened before a right card has moved on', () => {
  /** "Yes." is still being said, so the right card stays up until it is taken away. */
  const stillSaying = (line: string): Promise<void> => (line.startsWith('Yes') ? new Promise<void>(() => undefined) : speak(line));

  it('AC1: he comes back to the next fact, and the right answer is written once', async () => {
    const facts = memoryFactStore();
    render(<TimesTables keep={solidKeep()} facts={facts} speak={stillSaying} />);
    await openLearn('Learn the ×3 table');
    await getIt();
    expect(cardOn()).toBe('ask 3 × 0');
    await typeIn('0');
    await tap('Check');
    expect(screen.getByTestId('do-tick')).toBeInTheDocument();
    await tap('See the whole table');
    await tap('Back to the cards');
    expect(cardOn()).toBe('ask 3 × 3');
    await waitFor(async () => expect((await facts.load()).facts['0x3']?.last).toEqual([true]));
  });
});

const DAY_MS = 86_400_000;
/** Meetings of facts, one each, as a sitting `ago` ms back left them. */
const meetsOf = (all: Record<string, Partial<Meeting>>, ago = 2 * DAY_MS): Meets => ({
  ...emptyMeets(),
  facts: Object.fromEntries(Object.entries(all).map(([fact, over]) => [fact, { meetings: [{ at: Date.now() - ago, way: 'coins', asks: 3, misses: 0, in: true, ...over }], before: 0 }])),
});

const ALL_TODAY = 'That is all the new facts for today.';
const Held = () => <p data-testid="packs">{usePacksHeld() ? 'held' : 'free'}</p>;

/** Opens Learn on ×3 (×1, ×2, ×5 and ×10 solid) over a meetings store, with what is paid and whether a pack is held. */
const learnWith = async (meets: MeetStore = memoryMeetStore()) => {
  const paid: Earning[] = [];
  const earn = async (earning: Earning): Promise<Earned> => {
    paid.push(earning);
    return { units: 1, coins: 0, streakDay: false, reward: null } as unknown as Earned;
  };
  render(
    <>
      <Held />
      <TimesTables keep={solidKeep()} facts={memoryFactStore()} meets={meets} earn={earn} speak={speak} />
    </>,
  );
  await openLearn('Learn the ×3 table');
  return { meets, paid };
};
const dots = (): number => screen.getAllByTestId('learn-dot').length;
const looks = (cards: string[]): string[] => cards.filter((shown) => shown.startsWith('look'));
const reopen = async (): Promise<void> => {
  await tap('Go back');
  await openLearn('Learn the ×3 table');
};

describe('mw-r3lxnc9.16 AC4: how many, and two sittings a day', () => {
  it('teaches three when the last sitting’s facts were all held', async () => {
    await learnWith(memoryMeetStore(meetsOf({ '2x6': { next: 'held' }, '2x7': { next: 'held' } })));
    expect(dots()).toBe(3);
    expect(looks(await play())).toHaveLength(3);
    expect(screen.getByText('You worked on 3 facts.')).toBeInTheDocument();
  });

  it('after two sittings in a day the end has no "More facts" and says that is all, and Learn then opens on the table', async () => {
    const { meets } = await learnWith();
    await play();
    expect(screen.queryByText(ALL_TODAY)).toBeNull();
    await tap('More facts');
    said = [];
    await play();
    expect(screen.getByText(ALL_TODAY)).toBeInTheDocument();
    expect(said).toContain(ALL_TODAY);
    expect(screen.queryByRole('button', { name: 'More facts' })).toBeNull();
    expect((await meets.load()).sittings).toHaveLength(2);
    await tap('Done');
    await openLearn('Learn the ×3 table');
    expect(screen.queryByTestId('learn-card')).toBeNull();
    expect(screen.getByText(ALL_TODAY)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'The 3 times table' })).toBeInTheDocument();
  });

  it('a sitting he left does not count toward the two', async () => {
    const { meets } = await learnWith();
    await play(undefined, { stop: () => screen.queryAllByTestId('learn-dot').some((dot) => dot.dataset.in === 'true') });
    await reopen();
    await waitFor(async () => expect((await meets.load()).facts['3x3']?.meetings).toHaveLength(1));
    expect((await meets.load()).sittings).toEqual([]);
    await play();
    expect(screen.queryByText(ALL_TODAY)).toBeNull();
    expect(screen.getByRole('button', { name: 'More facts' })).toBeInTheDocument();
  });

  it('a fact put down in the last sitting is taught first in the next, before any new one', async () => {
    await learnWith(memoryMeetStore(meetsOf({ '3x4': { in: false, down: true, misses: 3 } })));
    expect(looks(await play())).toEqual(['look 3 × 4', 'look 3 × 3']);
  });
});

describe('mw-r3lxnc9.61: a fact taken as known that he misses is taught from then on', () => {
  it('"More facts" right after teaches it, before any new one', async () => {
    await learnWith();
    let asked = '';
    // the first fact asked that is not one of the sitting's two, both of which have had their look before it
    const taught = new Set<string>();
    await play((card) => {
      const [kind, ...words] = card.split(' ');
      const fact = words.join(' ');
      if (kind === 'look') taught.add(fact);
      else if (kind === 'ask' && !asked && !taught.has(fact)) asked = fact;
      else return false;
      return kind === 'ask';
    });
    expect(asked).not.toBe('');
    await tap('More facts');
    expect(looks(await play())[0]).toBe(`look ${asked}`);
  });
});

describe('mw-r3lxnc9.40: a fact put down comes back another day, as its card says', () => {
  beforeEach(() => {
    // the clock alone is faked, at a noon, so that no run of this test crosses a midnight
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 24, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('neither "More facts" nor Learn opened again the same day teaches it, and the next day it is taught first', async () => {
    await learnWith();
    said = [];
    await play((now) => now === 'ask 3 × 4');
    expect(said).toContain(TRICKY);
    await tap('More facts');
    expect(cardOn()).toMatch(/^look /);
    expect(cardOn()).not.toBe('look 3 × 4');
    // left before anything is asked: nothing is kept of it
    await reopen();
    expect(looks(await play())).not.toContain('look 3 × 4');
    await tap('Done');
    vi.setSystemTime(new Date(2026, 11, 25, 12));
    await openLearn('Learn the ×3 table');
    expect(looks(await play())[0]).toBe('look 3 × 4');
  });

  it('when it was the only one left to learn, the end has no "More facts" and Learn then opens on the whole table', async () => {
    await learn(allBut(4));
    await play((now) => now === 'ask 3 × 4');
    expect(isOver()).toBe(true);
    expect(screen.queryByRole('button', { name: 'More facts' })).toBeNull();
    await tap('Done');
    await openLearn('Learn the ×3 table');
    expect(await screen.findByRole('list', { name: 'The 3 times table' })).toBeInTheDocument();
    expect(screen.queryByTestId('learn-card')).toBeNull();
    expect(screen.queryByTestId('do-card')).toBeNull();
    expect(screen.queryByTestId('learn-over')).toBeNull();
  });
});

describe('mw-r3lxnc9.16: the sitting’s pay, and the pack held while it runs', () => {
  it('pays the sitting once at its end, holds the pack until then, and draws what was earned under the cards', async () => {
    const { paid } = await learnWith();
    expect(screen.getByTestId('packs')).toHaveTextContent('held');
    await tap('My turn');
    await tap('Flip');
    await tap('I got it');
    expect(paid).toEqual([]);
    expect(screen.queryByTestId('earned-line')).toBeNull();
    await play();
    await waitFor(() => expect(paid.filter((earning) => earning.kind === 'sitting')).toHaveLength(1));
    // ten askings the phone checked: the new facts' six and the four known ones between
    expect(paid.at(-1)).toMatchObject({ kind: 'sitting', answered: 11, right: 11 });
    expect(screen.getByTestId('packs')).toHaveTextContent('free');
    expect(await screen.findByTestId('earned-line')).toBeInTheDocument();
  });

  it('leaving in the middle pays the sitting for what he answered, keeps its meetings and lets the pack go', async () => {
    const { paid, meets } = await learnWith();
    await play(undefined, { stop: () => cardOn() === 'look 3 × 4' });
    await tap('Go back');
    await waitFor(() => expect(paid.filter((earning) => earning.kind === 'sitting')).toHaveLength(1));
    expect(paid.at(-1)).toMatchObject({ answered: 2, right: 2 });
    expect(Object.keys((await meets.load()).facts)).toEqual(['3x3']);
    expect(screen.getByTestId('packs')).toHaveTextContent('free');
  });
});

describe('mw-r3lxnc9.46: the speaker on the look card, and the earned line said', () => {
  it('has "Say it again" on the shown and on the flipped card, which says the fact, and none while he is asked', async () => {
    await learn();
    const speaker = () => screen.queryByRole('button', { name: 'Say it again' });
    const tapSpeaker = async (): Promise<void> => {
      said = [];
      await tap('Say it again');
      expect(said).toEqual(['3 times 1 is 3']);
    };
    expect(speaker()).toBeInTheDocument();
    await tapSpeaker();
    await tap('My turn');
    expect(speaker()).toBeNull();
    await tap('Flip');
    expect(speaker()).toBeInTheDocument();
    await tapSpeaker();
    // it says the fact and marks nothing
    expect(card()).toHaveAttribute('data-step', 'flipped');
  });

  it('says the earned line once, after the end’s other lines, when the pay arrives after the end is drawn', async () => {
    let payTheSitting = (): void => undefined;
    let sittings = 0;
    const one: Earned = { units: 1, coins: 0, streakDay: false, reward: { themeId: 'dragon-forge' } } as unknown as Earned;
    // each cold answer is paid as it comes, so a part of the sum is drawn before the sitting's own pay is in
    const earn = (earning: Earning): Promise<Earned> => {
      if (earning.kind !== 'sitting') return Promise.resolve(one);
      sittings += 1;
      return new Promise((resolve) => (payTheSitting = () => resolve(one)));
    };
    render(<TimesTables keep={solidKeep()} facts={memoryFactStore()} meets={memoryMeetStore()} earn={earn} speak={speak} />);
    await openLearn('Learn the ×3 table');
    await play();
    await waitFor(() => expect(sittings).toBe(1));
    const earned = () => said.filter((line) => line.startsWith('You fed your monster'));
    expect(screen.getByTestId('earned-line')).toBeInTheDocument();
    expect(earned()).toEqual([]);
    expect(said.at(-1)).toBe(TOMORROW);
    const part = screen.getByTestId('earned-line').textContent;
    await act(async () => payTheSitting());
    const line = screen.getByTestId('earned-line').textContent!;
    expect(line).not.toBe(part);
    expect(earned()).toEqual([line]);
    expect(said.slice(-3)).toEqual(['You worked on 2 facts.', TOMORROW, line]);
  });
});

describe('mw-r3lxnc9.39: the page is hidden or closed in the middle of a sitting, and nothing unmounts', () => {
  /** What a phone does when the app is put away or closed: the document goes hidden, then pagehide. */
  const hide = async (): Promise<void> => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
  };
  const pageHide = async (): Promise<void> => act(async () => void window.dispatchEvent(new Event('pagehide')));
  const comeBack = async (): Promise<void> => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
  };
  afterEach(() => void delete (document as { visibilityState?: string }).visibilityState);

  /** Plays until the taught fact 3 × 3 has been asked on the pad and answered. */
  const untilAsked = async (): Promise<void> => {
    let asked = false;
    await play(undefined, {
      stop: () => asked,
      each: () => void (asked = asked || cardOn() === 'ask 3 × 3'),
    });
  };
  const meetingsOf = async (meets: MeetStore): Promise<Record<string, readonly Meeting[]>> =>
    Object.fromEntries(Object.entries((await meets.load()).facts).map(([fact, one]) => [fact, one!.meetings]));
  const sittingPay = (paid: Earning[]) => paid.filter((earning) => earning.kind === 'sitting');

  it('AC1: keeps one meeting for the taught fact he was asked', async () => {
    const { meets, paid } = await learnWith();
    await untilAsked();
    await hide();
    await waitFor(async () => expect((await meetingsOf(meets))['3x3']).toHaveLength(1));
    expect((await meetingsOf(meets))['3x3'][0]).toMatchObject({ asks: 1, misses: 0, in: false });
    expect((await meets.load()).sittings).toEqual([]);
    expect(sittingPay(paid)).toEqual([]);
  });

  it('pagehide alone keeps it too', async () => {
    const { meets } = await learnWith();
    await untilAsked();
    await pageHide();
    await waitFor(async () => expect((await meetingsOf(meets))['3x3']).toHaveLength(1));
  });

  it('AC2: he comes back and finishes: one meeting a fact with the end’s values, one sitting in the day, paid once', async () => {
    const { meets, paid } = await learnWith();
    await untilAsked();
    await hide();
    await comeBack();
    await play();
    await waitFor(() => expect(sittingPay(paid)).toHaveLength(1));
    const met = await meetingsOf(meets);
    expect(Object.keys(met).sort()).toEqual(['3x3', '3x4']);
    for (const fact of ['3x3', '3x4']) {
      expect(met[fact]).toHaveLength(1);
      expect(met[fact][0]).toMatchObject({ in: true, misses: 0 });
      expect(met[fact][0].asks).toBeGreaterThanOrEqual(3);
    }
    expect((await meets.load()).sittings).toEqual([met['3x3'][0].at]);
    expect(sittingPay(paid)).toHaveLength(1);
  });

  it('AC3: hidden twice in one sitting leaves one meeting a fact, and leaving after it does too', async () => {
    const { meets } = await learnWith();
    await untilAsked();
    await hide();
    await pageHide();
    await comeBack();
    await getIt();
    await hide();
    await tap('Go back');
    await new Promise((done) => setTimeout(done, 0));
    for (const meetings of Object.values(await meetingsOf(meets))) expect(meetings).toHaveLength(1);
    expect(Object.keys(await meetingsOf(meets))).toContain('3x3');
  });

  it('AC3: hidden before any asking writes nothing', async () => {
    const meets = memoryMeetStore();
    const save = vi.spyOn(meets, 'save');
    await learnWith(meets);
    await hide();
    await pageHide();
    expect(save).not.toHaveBeenCalled();
  });

  it('AC3: hidden after the end writes nothing more', async () => {
    const meets = memoryMeetStore();
    const save = vi.spyOn(meets, 'save');
    const { paid } = await learnWith(meets);
    await play();
    await waitFor(() => expect(sittingPay(paid)).toHaveLength(1));
    const writes = save.mock.calls.length;
    await hide();
    await pageHide();
    expect(save.mock.calls.length).toBe(writes);
  });
});

describe('mw-r3lxnc9.8: a Drill of rows he has not been asked holds only those', () => {
  const drillRows = (): HTMLElement[] => within(screen.getByRole('list', { name: 'Drill the 3 times table' })).getAllByRole('listitem');
  /** Every attribute in the page, the marks' labels among them. */
  const attributes = (): string => [...document.body.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => `${a.name}=${a.value}`)).join(' ');
  const toDrill = async () => {
    const keep = memoryKeep(kept());
    const facts = memoryFactStore();
    render(<TableDrill family={TIMES} table={3} keep={keep} facts={facts} only={['3 × 1', '3 × 2', '3 × 3']} alone onDone={() => undefined} />);
    await screen.findByRole('list', { name: 'Drill the 3 times table' });
    return { keep, facts };
  };
  const answer = async (label: string, digits: string): Promise<void> => {
    await act(async () => void fireEvent.click(within(screen.getByTestId(`row-${label}`)).getByRole('button')));
    const form = screen.getByRole('button', { name: 'Check' }).closest('form') as HTMLFormElement;
    for (const digit of digits) await act(async () => void fireEvent.click(within(form).getByText(digit, { selector: 'button' })));
    await act(async () => void fireEvent.click(within(form).getByText('Check', { selector: 'button' })));
  };

  it('AC1: of three rows of ×3 with no marks there are three rows and no other answer, in text or label', async () => {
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
  it('opens the chart when every fact of the table is at know it', async () => {
    const facts = memoryFactStore({ facts: Object.fromEntries(factsOfTable(TIMES, 3).map((key) => [key, { last: [true], review: nextReview(undefined, true, 0) }])), times: {} });
    await learn(undefined, solidKeep(), facts);
    expect(screen.queryByTestId('learn-card')).toBeNull();
    expect(screen.getByRole('list', { name: 'The 3 times table' })).toBeInTheDocument();
  });
});

describe('AC6: the cards on a family that is not times', () => {
  it('run from the first card to the end, in its own words, with no picture and no error', async () => {
    const errors = vi.spyOn(console, 'error');
    const keep = memoryKeep({ placement: null, tries: {}, families: { take: { tables: [1, 2] } } });
    render(<TableFamilyScreen family={TAKE} keep={keep} facts={memoryFactStore()} speak={speak} />);
    await openLearn('Learn the −2 table');
    expect(screen.getByTestId('learn-fact')).toHaveTextContent('2 − 2 = 0');
    expect(said[0]).toBe('2 take away 2 is 0');
    expect(screen.queryByRole('img')).toBeNull();
    const cards = await play();
    expect(cards.filter((shown) => shown.startsWith('look'))).toEqual(['look 2 − 2', 'look 3 − 2']);
    expect(screen.getByText('You worked on 2 facts.')).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe('mw-r3lxnc9.45: the check leaves nothing new to teach, with a sure fact missed in it', () => {
  const FACTS_KEY = 'sf-maths-facts:kit';
  /** ×3 with every row known and nothing solid, two sure facts, and 3 × 4 owed its check from two days ago. */
  const openOnTheCheck = async (rest?: number): Promise<void> => {
    const owedOne = meetsOf({ '3x4': {} });
    localStorage.setItem('sf-maths-keep:kit', JSON.stringify(kept(allBut())));
    localStorage.setItem(FACTS_KEY, JSON.stringify({ facts: knowIt('2x3', '3x5'), times: {} }));
    localStorage.setItem('sf-maths-meets:kit', JSON.stringify({ ...owedOne, facts: { '3x4': { ...owedOne.facts['3x4'], rest } } }));
    render(<TimesTables profileId="kit" speak={speak} />);
    await openLearn('Learn the ×3 table');
  };

  // a missed owed fact is taught again in the same sitting, so only a resting one leaves nothing to teach with every answer missed
  it('AC1: with every answer missed asks a second sure fact, and ends tired with the facts byte for byte', async () => {
    await openOnTheCheck(Date.now() + DAY_MS);
    const before = localStorage.getItem(FACTS_KEY);
    expect(await play((now) => now.startsWith('ask'))).toEqual(['ask 3 × 2', 'mend 3 × 2', 'ask 3 × 4', 'mend 3 × 4', 'ask 3 × 5', 'mend 3 × 5']);
    expect(screen.getByText(TIRED)).toBeInTheDocument();
    await tap('Done');
    expect(localStorage.getItem(FACTS_KEY)).toBe(before);
  });

  it('asks a second sure fact when the owed one is still there, and ends on its right answer', async () => {
    await openOnTheCheck();
    expect(await play((now) => now === 'ask 3 × 2')).toEqual(['ask 3 × 2', 'mend 3 × 2', 'ask 3 × 4', 'ask 3 × 5']);
    expect(screen.queryByText(TIRED)).toBeNull();
  });
});
