// features/steps/times-tables.steps.ts: runs features/times-tables.feature, the Times tables screen. The screen is drawn on its own over a keep in
// memory (what the grown-up has ticked and what the child has tried) and a spy for the voice, so nothing speaks and nothing touches the
// network; the last scenario renders the whole app to prove the way in from Math.
import '@testing-library/react/dont-cleanup-after-each';
import { createElement } from 'react';
import { afterAll, expect, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import type { TutorAnswer, TutorTurn } from '../../src/contracts';
import { tutorRepo } from '../../src/data/repositories';
import { Homework } from '../../src/worlds/maths/homework';
import type { MathsFlow, MathsQuestion } from '../../src/worlds/maths/maths-flow';
import { MathsWorld as MathsScreen } from '../../src/shell/screens/maths';
import { Shell } from '../../src/shell/Shell';
import { AppProvider } from '../../src/shell/app-context';
import { useApp } from '../../src/shell/app-state';
import { currentScreen } from '../../src/shell/report-screen';
import { setLicenceStatus } from '../../src/shell/licence-gate';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { mathsGraph, TIMES_TABLES, type MathsNode } from '../../src/learn/maths';
import { TimesTables } from '../../src/worlds/maths/TimesTables';
import { storageMeetStore } from '../../src/worlds/maths/meet-store';
import { memoryKeep, storageKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { factOf, TIMES } from '../../src/learn/maths';
import { leaveTheDoor } from '../../tests/support/leave-the-door';
import { fromHome, homePlaceOf } from '../../tests/support/from-home';
import { installDialog } from '../../tests/support/dialog';

const feature = await loadFeature('features/times-tables.feature');

const RULE = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;

let kept: MathsKept;
let spoken: string[];
let onBack: ReturnType<typeof vi.fn>;
let restoreDialog: (() => void) | undefined;

// Each step is a test of its own, so the phone is reset once per scenario (BeforeEachScenario), not before every step.
const freshPhone = async (): Promise<void> => {
  cleanup();
  // a sitting of Learn left by the unmount is written a moment later: let it land before the phone is wiped
  await new Promise((done) => setTimeout(done, 0));
  restoreDialog?.();
  restoreDialog = installDialog(); // jsdom has no modal <dialog>: "Visualize it" opens one
  setLicenceStatus(undefined);
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
  await db.delete();
  await db.open();
  kept = { placement: null, tries: {} };
  spoken = [];
  onBack = vi.fn();
};

afterAll(() => {
  cleanup();
  restoreDialog?.();
  setLicenceStatus(undefined);
  db.close();
});

/** The numbers in "1, 2 and 3" (or "1 and 2"), in order. */
const numbersIn = (text: string): number[] => (text.match(/\d+/g) ?? []).map(Number);

const opened = (_ctx: unknown, tables: string): void => {
  kept = { ...kept, tables: numbersIn(tables) };
};

const none = (): void => {
  kept = { placement: null, tries: {} };
};

const solid = (table: number): void => {
  kept = { ...kept, tableTries: { ...kept.tableTries, [String(table)]: Array.from({ length: RULE.of }, () => true) } };
};

const screenOpens = async (): Promise<void> => {
  const speak = async (text: string): Promise<void> => void spoken.push(text);
  render(createElement(TimesTables, { keep: memoryKeep(kept), speak, onBack }));
  await screen.findByRole('list', { name: 'Times tables' });
};

const row = (table: number): HTMLElement => screen.getByTestId(`table-${table}`);

const listedTables = (): number[] =>
  within(screen.getByRole('list', { name: 'Times tables' }))
    .getAllByRole('listitem')
    .map((item) => Number(item.getAttribute('data-testid')?.replace('table-', '')));

const listShows13 = (): void => {
  expect(listedTables()).toEqual(Array.from({ length: 13 }, (_, i) => i));
};

const tap = async (name: string | RegExp): Promise<void> => {
  await act(async () => void fireEvent.click(await screen.findByRole('button', { name })));
};

const learnTapped = async (table: number): Promise<void> => {
  await act(async () => void fireEvent.click(within(row(table)).getByRole('button', { name: /^Learn/ })));
  await screen.findByTestId('learn-card');
};

const wholeTableOpened = async (): Promise<void> => {
  await tap('See the whole table');
  await screen.findByRole('list', { name: /times table$/ });
};

const cardTapped = async (_ctx: unknown, name: string): Promise<void> => tap(name);

const cardShows = (fact: string): void => {
  expect(screen.getAllByTestId('learn-card')).toHaveLength(1);
  expect(screen.getByTestId('learn-fact').textContent).toBe(fact);
};

const oneCardShows = (_ctx: unknown, fact: string): void => {
  cardShows(fact);
  expect(screen.queryAllByRole('listitem')).toHaveLength(0);
};

/** The tables opened, and the first seven rows of x4 marked as known: Learn starts at 4 × 7. */
const openedKnowing = (_ctx: unknown, tables: string): void => {
  opened(_ctx, tables);
  kept = { ...kept, tablePath: { '4': { rows: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((n) => [String(n), 'known' as const])) } } };
};

const flipTheCard = async (): Promise<void> => {
  await tap('My turn');
  await tap('Flip');
  await tap('I got it');
};

const tapDigits = async (digits: string): Promise<void> => {
  for (const name of digits) {
    await act(async () => void fireEvent.click(within(screen.getByRole('group', { name: 'Number pad' })).getByRole('button', { name })));
  }
};

/** The pad asks `fact`, and with the digit tiles taken out the page holds its answer nowhere, in text or attribute. */
const padAsks = (fact: string, answer: number): void => {
  expect(within(screen.getByTestId('do-card')).getByText(fact)).toBeInTheDocument();
  const page = document.body.cloneNode(true) as HTMLElement;
  for (const button of page.querySelectorAll('button')) if (/^\d$/.test(button.textContent ?? '')) button.remove();
  expect(page.innerHTML).not.toMatch(new RegExp(`\\b${answer}\\b`));
};

/** A right answer to the pad's fact, and the tap on the card that moves on at once. It says which fact it was ('4 × 7'). */
const answerThePad = async (): Promise<string> => {
  // held before the answer: left to itself the card moves on after a second, and a tap on one that has gone does nothing
  const drawn = screen.getByTestId('do-card');
  const [fact, left, right] = /(\d+) × (\d+)/.exec(within(drawn).getByText(/ = \?$/).textContent ?? '') ?? [];
  await tapDigits(String(Number(left) * Number(right)));
  await tap('Check');
  await act(async () => void fireEvent.click(drawn));
  return fact;
};

/** Every card of the sitting got, to its end: the facts the pad asked, in order. */
const gotToTheEnd = async (): Promise<string[]> => {
  const asked: string[] = [];
  while (screen.queryByTestId('learn-over') === null) {
    if (screen.queryByTestId('do-card')) asked.push(await answerThePad());
    else await flipTheCard();
  }
  return asked;
};

const learnRows = (): HTMLElement[] => {
  const list = screen.getByRole('list', { name: /times table$/ });
  return within(list).getAllByRole('listitem');
};

// ─── Drill and Fill (mw-g2cslw4.5) ────────────────────────

const practiceTapped = async (word: 'Drill' | 'Fill', table: number): Promise<void> => {
  await act(async () => void fireEvent.click(within(row(table)).getByRole('button', { name: new RegExp(`^${word}`) })));
  await screen.findByRole('list', { name: `${word} the ${table} times table` });
};

/** A row of Drill or Fill, by its label ('4 × 7'). */
const practiceRow = (label: string): HTMLElement => screen.getByTestId(`row-${label}`);

const practiceRowTapped = async (_ctx: unknown, label: string): Promise<void> => {
  await act(async () => void fireEvent.click(within(practiceRow(label)).getByRole('button')));
};

const answerBuilt = (_ctx: unknown, answer: string): void => {
  for (const digit of answer) fireEvent.click(screen.getByRole('button', { name: digit }));
};

const checkTapped = async (): Promise<void> => {
  await tap('Check');
};

// A role query walks the whole page's accessibility tree, and the page holds the 13 rows: about 370 ms for the digit tiles and 180 ms for Check of
// each row, so a run of 13 rows took 7 s, and still about 70 ms a query inside the form alone, because the accessible name is worked out for every button. Here
// the open form is found by its answer zone and the tiles and Check by their text among its buttons: a disabled button takes no click, so a tile or Check
// that is not live still fails the step (mw-g2cslw4.14).
const everyRowAnswered = async (table: number, wrong: readonly string[]): Promise<void> => {
  for (let a = 0; a <= 12; a += 1) {
    const label = `${table} × ${a}`;
    await practiceRowTapped(undefined, label);
    const form = (await screen.findByTestId('answer-zone')).closest('form') as HTMLElement;
    for (const digit of String(a * table + (wrong.includes(label) ? 1 : 0))) {
      fireEvent.click(within(form).getByText(digit, { selector: 'button' }));
    }
    await act(async () => void fireEvent.click(within(form).getByText('Check', { selector: 'button' })));
  }
};

// ─── The ways in (mw-g2cslw4.6) ────────────────────────

/** A flow that asks the one question again and again, and says right when the answer is the item's. */
const askingOnly = (problem: string, answer: string, table?: number): MathsFlow => {
  const question: MathsQuestion = {
    key: `fake:${problem}`,
    stage: 'frontier',
    nodeId: 'times-tables',
    nodeName: 'Times tables',
    form: 'type',
    item: { problem, answer, hint: 'Skip count by either number.', ...(table === undefined ? {} : { table }) },
  };
  return {
    question: async () => question,
    answer: async (given) => ({ right: given.trim() === answer, counted: given.trim() === answer, nodeId: 'times-tables', stage: 'frontier', solid: false, placementOver: false }),
  };
};

/** The Math screen of the real wiring (screens/maths.tsx), over a flow of its own; the Times tables screen takes over when the view becomes it. */
function MathsOnItsOwn({ flow }: { flow: MathsFlow }) {
  const { view } = useApp();
  return view === 'times-tables' ? createElement(MathsScreen, { view: 'times-tables' }) : createElement(MathsScreen, { flow, forms: ['type'] });
}

const profileHeld = async (_ctx: unknown, name: string): Promise<void> => {
  await profileRepo.create({
    name,
    avatar: 'dragon-forge-1',
    themeId: 'dragon-forge',
    createdAt: new Date(),
    settings: { ...DEFAULT_SETTINGS },
    status: 'active',
  });
};

const mathAsking = async (_ctx: unknown, problem: string): Promise<void> => {
  const fact = /^(\d+) × (\d+) = \?$/.exec(problem);
  const answer = fact ? String(Number(fact[1]) * Number(fact[2])) : '8';
  render(createElement(AppProvider, null, createElement(MathsOnItsOwn, { flow: askingOnly(problem, answer, fact ? Number(fact[2]) : undefined) })));
  await screen.findByText(problem);
};

const answeredInMath = async (_ctx: unknown, problem: string, given: string): Promise<void> => {
  fireEvent.change(await screen.findByLabelText('Your answer'), { target: { value: given } });
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Check' })));
  await screen.findByRole('status');
  expect(problem).toBeTruthy();
};

const buttonShown = async (_ctx: unknown, name: string): Promise<void> => {
  expect(await screen.findByRole('button', { name })).toBeInTheDocument();
};

const noButton = (_ctx: unknown, name: string): void => {
  expect(screen.queryByRole('button', { name })).toBeNull();
};

const buttonTapped = async (_ctx: unknown, name: string): Promise<void> => {
  await tap(name);
};

// A homework problem on its own screen: the tutor's answer to it (a probe, or none yet) is a turn, and the way to a table is a spy.
let practised: ReturnType<typeof vi.fn>;

const homeworkProbed = async (_ctx: unknown, problem: string): Promise<void> => {
  await homeworkOn(problem, { action: 'math_probe', focus_words: [], prompt_to_child: 'Look at the ones. Which is bigger?', layer_diagnosis: 'math' });
};

const homeworkOn = async (problem: string, answer?: TutorAnswer): Promise<void> => {
  const session = await tutorRepo.createSession({ profileId: 'p1', strictness: 'meaning-gated', problemKind: 'plain', targetText: problem });
  const turns = answer
    ? [{ id: 't1', sessionId: session.id, index: 1, mode: 'math', sentAt: new Date(), status: 'answered', request: {}, attachments: [], answer } as unknown as TutorTurn]
    : [];
  practised = vi.fn();
  await act(async () => {
    render(createElement(Homework, { session, targetText: problem, turns, deps: { say: async () => undefined }, onFinished: () => undefined, onPracticeTable: practised }));
  });
};


describeFeature(feature, ({ Scenario, BeforeEachScenario }) => {
  BeforeEachScenario(freshPhone);

  Scenario('AC1: The list shows 13 tables, x0 to x12', ({ Given, When, Then }) => {
    Given('a child whose grown-up has opened no table', none);
    When('the Times tables screen opens', screenOpens);
    Then('the list shows 13 tables, from x0 to x12', listShows13);
  });

  Scenario('AC2: A table that is not open shows locked, with its reason', ({ Given, When, Then, And }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    Then('x4 shows locked and says {string}', (_ctx, reason: string) => {
      expect(row(4)).toHaveTextContent('Locked');
      expect(row(4)).toHaveTextContent(reason);
    });
    And('x4 has no Learn button', () => {
      expect(within(row(4)).queryByRole('button')).toBeNull();
    });
  });

  Scenario('AC2: A table the grown-up ticked is open', ({ Given, When, Then, And }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    Then('x3 is open and says {string}', (_ctx, status: string) => {
      expect(row(3)).toHaveTextContent(status);
      expect(row(3)).not.toHaveTextContent('Locked');
    });
    And('x3 has a Learn button', () => {
      expect(within(row(3)).getByRole('button', { name: /^Learn/ })).toBeInTheDocument();
    });
  });

  Scenario('AC2: A table the child has made solid says so', ({ Given, When, Then, And }) => {
    Given('a child whose grown-up has opened the tables {string}, with x1 solid', (_ctx, tables: string) => {
      opened(_ctx, tables);
      solid(1);
    });
    When('the Times tables screen opens', screenOpens);
    Then('x1 is open and says {string}', (_ctx, status: string) => {
      expect(row(1)).toHaveTextContent(status);
      expect(within(row(1)).getByRole('button', { name: /^Learn/ })).toBeInTheDocument();
    });
    And('x2 is open and says {string}', (_ctx, status: string) => {
      expect(row(2)).toHaveTextContent(status);
      expect(within(row(2)).getByRole('button', { name: /^Learn/ })).toBeInTheDocument();
    });
  });

  const solidOne = (ctx: unknown, tables: string): void => {
    opened(ctx, tables);
    solid(1);
  };
  const chipTapped = async (_ctx: unknown, chip: string): Promise<void> => {
    await tap(chip);
  };

  Scenario('AC3: The filter has three chips, and Solid and frontier is chosen first', ({ Given, When, Then, And }) => {
    Given('a child whose grown-up has opened the tables {string}, with x1 solid', solidOne);
    When('the Times tables screen opens', screenOpens);
    Then('the chips are {string}, {string} and {string}, with {string} chosen', (_ctx, a: string, b: string, c: string, chosen: string) => {
      const chips = within(screen.getByRole('group', { name: 'Show' })).getAllByRole('button');
      expect(chips.map((chip) => chip.textContent)).toEqual([a, b, c]);
      expect(chips.filter((chip) => chip.getAttribute('aria-pressed') === 'true').map((chip) => chip.textContent)).toEqual([chosen]);
    });
    And('the list shows 13 tables, from x0 to x12', listShows13);
    And('x5 shows locked and says {string}', (_ctx, reason: string) => {
      expect(row(5)).toHaveTextContent('Locked');
      expect(row(5)).toHaveTextContent(reason);
    });
  });

  Scenario('AC3: The chip Any shows every table, the ones not open as not yet', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}, with x1 solid', solidOne);
    When('the Times tables screen opens', screenOpens);
    And('the chip {string} is tapped', chipTapped);
    Then('the list shows 13 tables, from x0 to x12', listShows13);
    And('x5 says {string}', (_ctx, status: string) => {
      expect(row(5)).toHaveTextContent(status);
      expect(row(5)).not.toHaveTextContent('Locked');
    });
  });

  Scenario('AC3: The chip Solid only shows only the tables that are solid', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}, with x1 solid', solidOne);
    When('the Times tables screen opens', screenOpens);
    And('the chip {string} is tapped', chipTapped);
    Then('the list shows only x1', () => {
      expect(listedTables()).toEqual([1]);
    });
  });

  Scenario('AC3: The chip Solid and frontier brings the list back', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}, with x1 solid', solidOne);
    When('the Times tables screen opens', screenOpens);
    And('the chip {string} is tapped', chipTapped);
    And('the chip {string} is chosen again', chipTapped);
    Then('the list shows 13 tables, from x0 to x12', listShows13);
    And('x2 is open and says {string}', (_ctx, status: string) => {
      expect(row(2)).toHaveTextContent(status);
    });
  });

  Scenario('AC1: Learn on a table opens on one card, shown and said', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x4', async () => learnTapped(4));
    Then('one card shows {string} and no rows are listed', oneCardShows);
    And('{string} and {string} are said out loud, with no tap', async (_ctx, fact: string, line: string) => {
      await waitFor(() => expect(spoken).toEqual([fact, line]));
    });
  });

  Scenario('AC3: My turn hides the answer, and the flip brings it back', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}, and who knows 4 × 0 to 4 × 6', openedKnowing);
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x4', async () => learnTapped(4));
    And('"My turn" is tapped on the card', async () => tap('My turn'));
    Then('the card shows "4 × 7 = ?" and 28 is nowhere on the screen', () => {
      cardShows('4 × 7 = ?');
      expect(document.body.innerHTML).not.toMatch(/\b28\b/);
    });
    When('"Flip" is tapped on the card', async () => tap('Flip'));
    Then('the card shows "4 × 7 = 28"', () => cardShows('4 × 7 = 28'));
  });

  Scenario('AC1 (mw-r3lxnc9.11): After the flip the phone asks on the number pad, and a miss is tapped in', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}, and who knows 4 × 0 to 4 × 6', openedKnowing);
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x4', async () => learnTapped(4));
    And('he flips the card and says he got it', flipTheCard);
    And('he answers the pad right', async () => {
      // 4 × 0, a fact he is taken to know, stands between
      expect(await answerThePad()).toBe('4 × 0');
    });
    Then('the pad asks "4 × 7 = ?" and 28 is nowhere but on the digit tiles', () => padAsks('4 × 7 = ?', 28));
    When('he asks to be shown', async () => tap('Show me'));
    Then('the card says "Tap it in." under "4 × 7 = 28"', () => {
      expect(screen.getByText('4 × 7 = 28')).toBeInTheDocument();
      expect(screen.getByText('Tap it in.')).toBeInTheDocument();
    });
    When('he taps in {string}', async (_ctx, digits: string) => tapDigits(digits));
    Then('one card shows {string} and no rows are listed', oneCardShows);
    When('he flips that card and says he got it', flipTheCard);
    Then('the pad asks "4 × 7 = ?" again, after that one card', () => padAsks('4 × 7 = ?', 28));
  });

  Scenario('AC5 (mw-r3lxnc9.15): Learn runs a sitting of two new facts among facts he knows, and ends on one he got', ({ Given, When, And, Then }) => {
    let asked: string[] = [];
    Given('a child whose grown-up has opened the tables {string}, all solid but x3', (_ctx, tables: string) => {
      opened(_ctx, tables);
      for (const table of numbersIn(tables)) if (table !== 3) solid(table);
    });
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x3', async () => learnTapped(3));
    Then('one card shows {string} and no rows are listed', oneCardShows);
    When('he answers every card right to the end', async () => {
      asked = await gotToTheEnd();
    });
    Then('the pad asked {string}, in that order', (_ctx, facts: string) => {
      expect(asked).toEqual(facts.split(', '));
    });
    And('the cards end with {string} and {string}', (_ctx, line: string, after: string) => {
      expect(screen.getByTestId('learn-over')).toHaveTextContent(line);
      expect(screen.getByTestId('learn-over')).toHaveTextContent(after);
      expect(spoken.slice(-2)).toEqual([line, after]);
    });
    And('{string} and {string} are ticked as in for today', (_ctx, ...facts: string[]) => {
      const ticked = screen.getAllByTestId('learn-met').filter((met) => within(met).queryByRole('img', { name: 'in for today' }));
      expect(ticked.map((met) => met.textContent)).toEqual(facts.slice(0, 2));
    });
    When('{string} is tapped on the card', cardTapped);
    Then('the list shows 13 tables, from x0 to x12', async () => {
      await screen.findByRole('list', { name: 'Times tables' });
      listShows13();
    });
  });

  Scenario('AC3: The whole table of Learn shows 13 rows with their products', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x4', async () => learnTapped(4));
    And('the whole table is opened', wholeTableOpened);
    Then('Learn shows 13 rows, from {string} to {string}', (_ctx, first: string, last: string) => {
      const rows = learnRows();
      expect(rows).toHaveLength(13);
      expect(rows[0]).toHaveTextContent(first);
      expect(rows[12]).toHaveTextContent(last);
      for (let a = 0; a <= 12; a += 1) expect(rows[a]).toHaveTextContent(String(a * 4));
    });
    And('the row {string} shows the product {number}', (_ctx, label: string, product: number) => {
      const found = learnRows().find((item) => item.textContent?.includes(label));
      expect(found).toBeDefined();
      expect(found).toHaveTextContent(String(product));
    });
  });

  Scenario('AC3: A tap on a row of Learn says the row out loud', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x4', async () => learnTapped(4));
    And('the whole table is opened', async () => {
      await wholeTableOpened();
      spoken = [];
    });
    And('the row {string} is tapped', async (_ctx, label: string) => {
      const found = learnRows().find((item) => item.textContent?.includes(label))!;
      await act(async () => void fireEvent.click(within(found).getByRole('button')));
    });
    Then('{string} is said out loud', async (_ctx, line: string) => {
      await waitFor(() => expect(spoken).toEqual([line]));
    });
  });

  Scenario('AC3: Back from Learn is the list again', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x4', async () => learnTapped(4));
    And('the back arrow is tapped', async () => {
      await tap('Go back');
    });
    Then('the list shows 13 tables, from x0 to x12', async () => {
      await screen.findByRole('list', { name: 'Times tables' });
      listShows13();
      expect(onBack).not.toHaveBeenCalled();
    });
  });

  Scenario('AC3: Learn tells the tutor where the child is, and never the products', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Learn is tapped on x4', async () => learnTapped(4));
    Then('the tutor is told the child is on {string} studying the 4 times table', (_ctx, name: string) => {
      const report = currentScreen();
      expect(report?.name).toBe(name);
      expect(report?.facts.join('\n')).toContain('4 times table');
    });
    And('the tutor is not told a product', () => {
      const told = JSON.stringify(currentScreen());
      expect(told).not.toMatch(/\b28\b|\b48\b|= ?\d/);
    });
  });

  Scenario('AC2: The way in from Math is a Times tables button', ({ Given, When, And, Then }) => {
    Given('a phone that holds the profile {string}', async (_ctx, name: string) => {
      await profileRepo.create({
        name,
        avatar: 'dragon-forge-1',
        themeId: 'dragon-forge',
        createdAt: new Date(),
        settings: { ...DEFAULT_SETTINGS },
        status: 'active',
      });
    });
    When('SpellForge opens', async () => {
      function TutorGo({ id }: { id: string }) {
        const { go } = useApp();
        return createElement('button', { onClick: () => go(id) }, `tutor goes to ${id}`);
      }
      render(createElement(AppProvider, null, createElement(Shell), createElement(TutorGo, { id: 'maths-home' })));
      await leaveTheDoor();
      await screen.findByRole('heading', { name: /^Hey, / });
    });
    And('the tutor says go to {string}', async (_ctx, id: string) => {
      fireEvent.click(await screen.findByText(`tutor goes to ${id}`));
    });
    And('{string} is tapped', async (_ctx, name: string) => {
      await tap(name);
    });
    Then('the screen {string} is shown', async (_ctx, heading: string) => {
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    });
    And('the list shows 13 tables, from x0 to x12', async () => {
      await screen.findByRole('list', { name: 'Times tables' });
      listShows13();
    });
  });
  Scenario('AC1: Drill blanks the products and a right answer by number tiles marks the row', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Drill is tapped on x4', async () => practiceTapped('Drill', 4));
    And('the row {string} is tapped', practiceRowTapped);
    And('the answer {string} is built from the tiles', answerBuilt);
    And('Check is tapped', checkTapped);
    Then('the row {string} is marked right and shows the product {number}', (_ctx, label: string, product: number) => {
      expect(practiceRow(label)).toHaveAttribute('data-state', 'right');
      expect(practiceRow(label)).toHaveTextContent(String(product));
    });
    And('Drill shows 13 rows, from {string} to {string}, and the other 12 show no product', (_ctx, first: string, last: string) => {
      const rows = within(screen.getByRole('list', { name: 'Drill the 4 times table' })).getAllByRole('listitem');
      expect(rows).toHaveLength(13);
      expect(rows[0]).toHaveTextContent(first);
      expect(rows[12]).toHaveTextContent(last);
      const blank = rows.filter((item) => item.getAttribute('data-state') === 'blank');
      expect(blank).toHaveLength(12);
      for (const item of blank) expect(item.textContent).not.toMatch(/=\s*\d/);
    });
  });

  Scenario('AC2: A wrong answer in Drill shows the hint and does not mark the row', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Drill is tapped on x4', async () => practiceTapped('Drill', 4));
    And('the row {string} is tapped', practiceRowTapped);
    And('the answer {string} is built from the tiles', answerBuilt);
    And('Check is tapped', checkTapped);
    Then('the hint {string} is shown', (_ctx, hint: string) => {
      expect(screen.getByTestId('drill-note')).toHaveTextContent(hint);
    });
    And('the row {string} is not marked right and shows no product', (_ctx, label: string) => {
      expect(practiceRow(label)).not.toHaveAttribute('data-state', 'right');
      expect(practiceRow(label).textContent).not.toMatch(/=\s*\d/);
    });
  });

  Scenario('AC2 (mw-g2cslw4.56): A missed row in Drill, Visualize it, Done, and the round goes on', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Drill is tapped on x4', async () => practiceTapped('Drill', 4));
    And('the row {string} is tapped', practiceRowTapped);
    And('the answer {string} is built from the tiles', answerBuilt);
    And('Check is tapped', checkTapped);
    Then('the button {string} is shown', buttonShown);
    When('the button {string} is tapped', buttonTapped);
    Then('the playground shows {string}', (_ctx, fact: string) => {
      expect(screen.getByTestId('playground-fact')).toHaveTextContent(fact);
    });
    When('Done is tapped in the playground', async () => {
      await within(screen.getByRole('dialog')).findByRole('button', { name: 'Done' });
      await act(async () => void fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Done' })));
    });
    Then('the playground is gone and the row {string} is still missed and shows no product', (_ctx, label: string) => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(practiceRow(label)).toHaveAttribute('data-state', 'missed');
      expect(practiceRow(label).textContent).not.toMatch(/=\s*\d/);
    });
    When('the row {string} is answered with {string}', async (_ctx, label: string, given: string) => {
      await practiceRowTapped(undefined, label);
      answerBuilt(undefined, given);
      await checkTapped();
    });
    Then('the row {string} is marked right and shows the product {number}', (_ctx, label: string, product: number) => {
      expect(practiceRow(label)).toHaveAttribute('data-state', 'right');
      expect(practiceRow(label)).toHaveTextContent(String(product));
    });
  });

  Scenario('AC2: Drill counts the right and the missed, and Drill the ones I missed asks only the missed rows', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Drill is tapped on x4', async () => practiceTapped('Drill', 4));
    And('every row is answered, getting {string} and {string} wrong', async (_ctx, a: string, b: string) => everyRowAnswered(4, [a, b]));
    Then('the score reads {string}', (_ctx, score: string) => {
      expect(screen.getByTestId('score')).toHaveTextContent(new RegExp(`^${score}$`));
    });
    When('Drill the ones I missed is tapped with {number} missed', async (_ctx, missed: number) => tap(`Drill the ones I missed (${missed})`));
    Then('only the rows {string} and {string} are asked', (_ctx, a: string, b: string) => {
      const asked = within(screen.getByRole('list', { name: 'Drill the 4 times table' }))
        .getAllByRole('listitem')
        .filter((item) => item.getAttribute('data-state') === 'blank')
        .map((item) => item.getAttribute('data-testid'));
      expect(asked).toEqual([`row-${a}`, `row-${b}`]);
    });
    And('every other row shows its product', () => {
      const shown = within(screen.getByRole('list', { name: 'Drill the 4 times table' }))
        .getAllByRole('listitem')
        .filter((item) => item.getAttribute('data-state') !== 'blank');
      expect(shown).toHaveLength(11);
      for (const item of shown) expect(item.textContent).toMatch(/=\s*\d/);
    });
  });

  Scenario('AC3: A Drill run that is all right is scored and leaves the table as it was', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Drill is tapped on x4', async () => practiceTapped('Drill', 4));
    And('every row is answered, getting no row wrong', async () => everyRowAnswered(4, []));
    Then('the score reads {string}', (_ctx, score: string) => {
      expect(screen.getByTestId('score')).toHaveTextContent(new RegExp(`^${score}$`));
    });
    And('Drill the ones I missed is not offered', () => {
      expect(screen.queryByRole('button', { name: /^Drill the ones I missed/ })).toBeNull();
    });
  });

  Scenario('AC3: Drill tells the tutor where the child is, and never the products', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Drill is tapped on x4', async () => practiceTapped('Drill', 4));
    Then('the tutor is told the child is on {string} drilling the 4 times table', (_ctx, name: string) => {
      const report = currentScreen();
      expect(report?.name).toBe(name);
      expect(report?.facts.join('\n')).toContain('Drilling the 4 times table');
    });
    And('the tutor is not told a product', () => {
      const told = JSON.stringify(currentScreen());
      expect(told).not.toMatch(/\b28\b|\b48\b|= ?\d/);
    });
  });

  Scenario('AC3: Fill lays the products as tiles, and a wrong tile goes back and marks its row missed while a right one stays in its row', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Fill is tapped on x4', async () => practiceTapped('Fill', 4));
    And('the tile {string} is tapped', async (_ctx, form: string) => {
      const tray = screen.getByRole('list', { name: 'Tiles' });
      await act(async () => void fireEvent.click(within(tray).getAllByRole('button', { name: form })[0]));
    });
    And('the row {string} is tapped', practiceRowTapped);
    Then('the row {string} is missed and shows 24 and the tile {string} is still on the tray', (_ctx, label: string, form: string) => {
      expect(practiceRow(label)).toHaveAttribute('data-state', 'missed');
      expect(practiceRow(label)).toHaveTextContent('= 24');
      expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: form })).toHaveLength(1);
    });
    When('the tile {string} is tapped instead', async (_ctx, form: string) => {
      const tray = screen.getByRole('list', { name: 'Tiles' });
      await act(async () => void fireEvent.click(within(tray).getAllByRole('button', { name: form })[0]));
    });
    And('the row {string} is tapped with it', practiceRowTapped);
    Then('the row {string} shows {number} and stays filled', (_ctx, label: string, product: number) => {
      expect(practiceRow(label)).toHaveAttribute('data-state', 'filled');
      expect(practiceRow(label)).toHaveTextContent(String(product));
    });
    And('the tray has {number} tiles', (_ctx, count: number) => {
      expect(within(screen.getByRole('list', { name: 'Tiles' })).queryAllByRole('button')).toHaveLength(count);
    });
  });

  Scenario('AC3: Home has a Times tables tile that opens the list', ({ Given, When, And, Then }) => {
    Given('a phone that holds the profile {string}', profileHeld);
    When('SpellForge opens', async () => {
      render(createElement(AppProvider, null, createElement(Shell)));
      await leaveTheDoor();
      await screen.findByRole('heading', { name: /^Hey, / });
    });
    And('the Home tile {string} is tapped', async (_ctx, title: string) => {
      await fromHome(homePlaceOf(title));
    });
    Then('the screen {string} is shown', async (_ctx, heading: string) => {
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    });
    And('the list shows 13 tables, from x0 to x12', async () => {
      await screen.findByRole('list', { name: 'Times tables' });
      listShows13();
    });
  });

  Scenario('AC1: A wrong 2 × 4 in Math shows the button Practice the x4 table', ({ Given, And, When, Then }) => {
    Given('a phone that holds the profile {string}', profileHeld);
    And('Math is asking {string} of the 4 times table', mathAsking);
    When('{string} is answered in Math with {string}', answeredInMath);
    Then('the button {string} is shown', buttonShown);
  });

  Scenario('AC1: A right 2 × 4 in Math shows no such button', ({ Given, And, When, Then }) => {
    Given('a phone that holds the profile {string}', profileHeld);
    And('Math is asking {string} of the 4 times table', mathAsking);
    When('{string} is answered in Math with {string}', answeredInMath);
    Then('no button {string} is shown', noButton);
  });

  Scenario('AC1: A wrong answer to a problem that is not a times fact shows no such button', ({ Given, And, When, Then }) => {
    Given('a phone that holds the profile {string}', profileHeld);
    And('Math is asking {string}', mathAsking);
    When('{string} is answered in Math with {string}', answeredInMath);
    Then('no button {string} is shown', noButton);
  });

  Scenario('AC1: The button opens x4 in Drill with the row of 2 × 4 ringed and no product shown', ({ Given, And, When, Then }) => {
    Given('a phone that holds the profile {string}', profileHeld);
    And('Math is asking {string} of the 4 times table', mathAsking);
    When('{string} is answered in Math with {string}', answeredInMath);
    And('the button {string} is tapped', buttonTapped);
    Then('Drill is shown on the 4 times table', async () => {
      expect(await screen.findByRole('list', { name: 'Drill the 4 times table' })).toBeInTheDocument();
    });
    And('the row {string} is ringed', (_ctx, label: string) => {
      expect(practiceRow(label)).toHaveAttribute('data-ringed', 'true');
      expect(screen.getAllByRole('listitem').filter((item) => item.getAttribute('data-ringed') === 'true')).toHaveLength(1);
    });
    And('the row {string} shows no product', (_ctx, label: string) => {
      expect(practiceRow(label)).toHaveAttribute('data-state', 'blank');
      expect(practiceRow(label).textContent).not.toMatch(/=\s*\d/);
    });
    And('Drill shows 13 rows, none of them showing a product', () => {
      const rows = within(screen.getByRole('list', { name: 'Drill the 4 times table' })).getAllByRole('listitem');
      expect(rows).toHaveLength(13);
      for (const item of rows) expect(item.textContent).not.toMatch(/=\s*\d/);
    });
  });

  Scenario("AC1: A table's Drill opened by hand rings no row", ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('Drill is tapped on x4', async () => practiceTapped('Drill', 4));
    Then('no row is ringed', () => {
      expect(screen.queryAllByRole('listitem').filter((item) => item.hasAttribute('data-ringed'))).toHaveLength(0);
    });
  });

  Scenario('AC2: A wrong times fact in a homework probe shows the button Practice the x4 table', ({ Given, When, Then }) => {
    Given('a homework problem {string} that the tutor has probed', homeworkProbed);
    Then('the button {string} is shown', buttonShown);
    When('the button {string} is tapped', buttonTapped);
    Then('the table to practise is 4, with the row {string} ringed', (_ctx, label: string) => {
      expect(practised).toHaveBeenCalledExactlyOnceWith({ table: 4, ring: label });
    });
  });

  Scenario('AC2: A homework problem that is not a times fact shows no such button', ({ Given, Then }) => {
    Given('a homework problem {string} that the tutor has probed', homeworkProbed);
    Then('no button is offered to practise a table', () => {
      expect(screen.queryByRole('button', { name: /^Practice the x\d+ table$/ })).toBeNull();
    });
  });

  Scenario('AC2: A homework problem that is not yet probed shows no such button', ({ Given, Then }) => {
    Given('a homework problem {string} that the tutor has not yet answered', async (_ctx, problem: string) => homeworkOn(problem));
    Then('no button is offered to practise a table', () => {
      expect(screen.queryByRole('button', { name: /^Practice the x\d+ table$/ })).toBeNull();
    });
  });

  Scenario('AC2: A tap on Make x4 solid on the list lands on Math, and the first problem is a fact of x4', ({ Given, And, When, Then }) => {
    Given('a phone that holds the profile {string}', profileHeld);
    And("Math's keep has the tables {string} open, with x1, x2 and x3 solid", async (_ctx, tables: string) => {
      const [child] = await profileRepo.getAll();
      opened(undefined, tables);
      for (const table of [1, 2, 3]) solid(table);
      await storageKeep(child.id).save(kept);
    });
    When('SpellForge opens and the tutor says go to {string}', async (_ctx, id: string) => {
      function TutorGo() {
        const { go } = useApp();
        return createElement('button', { onClick: () => go(id) }, `tutor goes to ${id}`);
      }
      render(createElement(AppProvider, null, createElement(Shell), createElement(TutorGo)));
      await leaveTheDoor();
      await screen.findByRole('heading', { name: /^Hey, / });
      fireEvent.click(await screen.findByText(`tutor goes to ${id}`));
      await screen.findByRole('list', { name: 'Times tables' });
    });
    And('{string} is tapped', async (_ctx, name: string) => {
      await tap(name);
    });
    Then('the screen {string} is shown', async (_ctx, heading: string) => {
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    });
    And('the first problem is a fact of x4', async () => {
      const [shown] = await screen.findAllByText(/^\d+ × \d+ = \?$/);
      expect(factOf(shown.textContent ?? '')).toContain(4);
    });
    And('the promise {string} is shown', async (_ctx, line: string) => {
      expect(await screen.findByTestId('solid-promise')).toHaveTextContent(line);
    });
  });
  Scenario('AC2 (mw-g2cslw4.106): Math on my red rows asks each red row twice, and the table has Time me again after', ({ Given, And, When, Then }) => {
    Given('a phone that holds the profile {string}', profileHeld);
    And("Math's keep has x1 open and solid, with one row marked nearly and one marked look again", async () => {
      const [child] = await profileRepo.getAll();
      opened(undefined, '1');
      solid(1);
      kept = { ...kept, tablePath: { '1': { rows: { '4': 'nearly', '9': 'missed', '2': 'known' } } } };
      await storageKeep(child.id).save(kept);
    });
    When('SpellForge opens and the tutor says go to {string}', async (_ctx, id: string) => {
      function TutorGo() {
        const { go } = useApp();
        return createElement('button', { onClick: () => go(id) }, `tutor goes to ${id}`);
      }
      render(createElement(AppProvider, null, createElement(Shell), createElement(TutorGo)));
      await leaveTheDoor();
      await screen.findByRole('heading', { name: /^Hey, / });
      fireEvent.click(await screen.findByText(`tutor goes to ${id}`));
      await screen.findByRole('list', { name: 'Times tables' });
    });
    Then('x1 offers {string} and no {string}', async (_ctx, offered: string, absent: string) => {
      expect(await within(row(1)).findByRole('button', { name: offered })).toBeInTheDocument();
      expect(within(row(1)).queryByRole('button', { name: absent })).toBeNull();
    });
    When('{string} is tapped', async (_ctx, name: string) => {
      await tap(name);
    });
    And('the {int} questions are answered right', async (_ctx, count: number) => {
      for (let i = 0; i < count; i += 1) {
        const [shown] = await screen.findAllByText(/^\d+ × \d+ = \?$/);
        const [a, b] = factOf(shown.textContent ?? '') as [number, number];
        // the form is the screen's choice (type, hear, see or do, by the question's key): a box takes the answer typed, the tiles of do take it a digit at a time
        const box = await screen.findByLabelText('Your answer');
        if (box instanceof HTMLInputElement) fireEvent.change(box, { target: { value: String(a * b) } });
        else for (const digit of String(a * b)) fireEvent.click(within(box.closest('form') as HTMLElement).getByText(digit, { selector: 'button' }));
        // by text and not by role: a role query works out every button's accessible name, which is slow on a phone-sized page under load
        await act(async () => void fireEvent.click(screen.getByText('Check', { selector: 'button' })));
        const next = await screen.findByText('Next', { selector: 'button' });
        await act(async () => void fireEvent.click(next));
      }
    });
    Then('the round ends with {string}', async (_ctx, line: string) => {
      expect(await screen.findByTestId('solid-end')).toHaveTextContent(line);
    });
    When('the child goes back to the Times tables', async () => {
      await tap('Go back');
      await screen.findByRole('list', { name: 'Times tables' });
    });
    Then('back on the list x1 offers {string} and no {string}', async (_ctx, offered: string, absent: string) => {
      expect(await within(row(1)).findByRole('button', { name: offered })).toBeInTheDocument();
      expect(within(row(1)).queryByRole('button', { name: absent })).toBeNull();
    });
  });

  Scenario('AC2 (mw-g2cslw4.58): The child opens the playground from the list with no question asked', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    When('the Times tables screen opens', screenOpens);
    And('the button {string} is tapped', buttonTapped);
    Then('the playground shows {string}', (_ctx, fact: string) => {
      expect(screen.getByTestId('playground-fact')).toHaveTextContent(fact);
    });
    And('no question is asked', () => {
      expect(screen.queryByText(/= \?$/)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
      expect(screen.queryByRole('textbox')).toBeNull();
    });
    When('Done is tapped in the playground', async () => {
      await act(async () => void fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Done' })));
    });
    Then('the Times tables list is shown again', () => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('list', { name: 'Times tables' })).toBeInTheDocument();
    });
  });

  Scenario('AC3 (mw-g2cslw4.72): A tap on Time me on a solid table shows the ready card, and Go shows a fact of that table', ({ Given, When, And, Then }) => {
    Given('a child whose grown-up has opened the tables {string}, with x1 solid', solidOne);
    When('the Times tables screen opens', screenOpens);
    And('the button {string} is tapped', buttonTapped);
    Then('the ready card says {string}', async (_ctx, line: string) => {
      expect(await screen.findByText(line)).toBeInTheDocument();
      expect(screen.queryByText(/= \?$/)).toBeNull();
    });
    When('Go is tapped on the ready card', async () => {
      await tap('Go');
    });
    Then('the question is a fact of x1', async () => {
      const shown = await screen.findByText(/^\d+ × \d+ = \?$/);
      expect(factOf(shown.textContent ?? '')).toContain(1);
    });
  });

  Scenario('AC3 (mw-r3lxnc9.18): A table with a check owed shows Still there?, and a tap opens the check', ({ Given, And, When, Then }) => {
    Given('a child whose grown-up has opened the tables {string}', opened);
    And('two facts of x3 were in for today yesterday', async () => {
      const at = Date.now() - 24 * 3_600_000;
      const meeting = { at, way: 'coins' as const, asks: 3, misses: 0, in: true };
      // the phone's own store, under the name the screen reads when it is given no profile
      await storageMeetStore('learner', TIMES).save({
        atOnce: 2,
        sittings: [at],
        facts: { '3x4': { meetings: [meeting], before: 0 }, '3x6': { meetings: [meeting], before: 0 } },
      });
    });
    When('the Times tables screen opens', screenOpens);
    Then('the top of the list shows the button {string} for x3 and no row does', (_ctx, name: string) => {
      const button = screen.getByRole('button', { name: 'Still there? on the ×3 table' });
      expect(button).toHaveTextContent(name);
      for (const table of [2, 3]) expect(within(row(table)).queryByRole('button', { name: /^Still there\?/ })).toBeNull();
    });
    When('the button {string} is tapped', async () => {
      await act(async () => void fireEvent.click(screen.getByRole('button', { name: /^Still there\?/ })));
      await screen.findByTestId('do-card');
    });
    Then('the check asks him {string} of x3', async (_ctx, heading: string) => {
      // a fact he knows comes first, so that his first answer is a right one
      if (screen.queryByTestId('check-line') === null) await answerThePad();
      expect(screen.getAllByTestId('check-line')[0]).toHaveTextContent(heading);
      expect(within(screen.getByTestId('do-card')).getByText(/ = \?$/).textContent).toMatch(/^3 × [46] = \?$/);
    });
  });
});
