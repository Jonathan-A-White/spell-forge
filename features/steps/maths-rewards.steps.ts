// features/steps/maths-rewards.steps.ts: runs features/maths-rewards.feature, what Math earns. The shell's Math screen (src/shell/screens/maths.tsx) is drawn over the
// child's own keep with the real rewards behind it (src/shell/services.ts), so what a right answer, a sitting, a table made solid and a fact made fast pay is read off the
// creature's progress, the streak, the session logs and the coin ledger, never off Math. Time me is drawn on its own with the same `earn` the screen is given.
import '@testing-library/react/dont-cleanup-after-each';
import { createElement } from 'react';
import { afterAll, expect, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { memoryStore } from 'learn-kit/graph';
import { AppProvider } from '../../src/shell/app-context';
import { eventBus, rewards, setBusProfile } from '../../src/shell/services';
import { setLicenceStatus } from '../../src/shell/licence-gate';
import { db } from '../../src/data/db';
import { coinRepo, profileRepo } from '../../src/data/repositories';
import { coinTransactionRepo } from '../../src/data/repositories/coin-transaction-repo';
import type { RewardEvent } from '../../src/contracts/types';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { DURATION } from '../../src/look/motion';
import { rewardTracker } from '../../src/features/rewards/reward-tracker';
import { PRICES } from '../../src/rewards';
import { monsterLabTheme } from '../../src/themes/monster-lab/theme';
import { mathsGraph, TIMES_TABLES, factOf, wrongAnswerFor, type MathsNode } from '../../src/learn/maths';
import { MathsWorld as MathsScreen } from '../../src/shell/screens/maths';
import { holdAim, clearAim } from '../../src/worlds/maths/solid-round';
import { TableTimed } from '../../src/worlds/maths/times-table-timed';
import { memoryFactStore, noteAnswers, type FactStore } from '../../src/worlds/maths/fact-store';
import { createMathsFlow, memoryKeep, type MathsFlow } from '../../src/worlds/maths/maths-flow';
import { Shell } from '../../src/shell/Shell';
import { leaveTheDoorIfShown } from '../../tests/support/leave-the-door';
import { fromHome } from '../../tests/support/from-home';

const feature = await loadFeature('features/maths-rewards.feature');

const THEME = monsterLabTheme.rewardMechanic;
const THEME_ID = monsterLabTheme.id;
const RULE = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;
const DAY = 24 * 60 * 60 * 1000;

let profileId = '';
let flow: MathsFlow;
let view: ReturnType<typeof render> | undefined;
let heard: RewardEvent[] = [];
let stopListening: (() => void) | undefined;
let progressBefore = 0;
let coinsBefore = 0;

// Each step is a test of its own, so the phone is reset once per scenario (BeforeEachScenario), not before every step.
const freshPhone = async (): Promise<void> => {
  cleanup(); // a screen left with answers says its sitting as it goes: let that settle before the tables are cleared
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 150))));
  vi.useRealTimers();
  stopListening?.();
  setLicenceStatus(undefined);
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
  clearAim();
  setBusProfile(null);
  await db.delete();
  await db.open();
  rewardTracker.resetAll();
  heard = [];
  stopListening = eventBus.on('reward:earned', (event) => heard.push(event.payload));
};

afterAll(() => {
  cleanup();
  vi.useRealTimers();
  stopListening?.();
  setLicenceStatus(undefined);
  db.close();
});

const keepKey = (): string => `sf-maths-keep:${profileId}`;

const holdKeep = (kept: Record<string, unknown>): void => {
  localStorage.setItem(keepKey(), JSON.stringify({ placement: null, tries: {}, ...kept }));
};

const solidTries = (): boolean[] => Array.from({ length: RULE.of }, () => true);
/** One right answer short of solid. */
const oneShort = (): boolean[] => Array.from({ length: RULE.right - 1 }, () => true);

const progress = (): number => rewardTracker.getProgress(profileId, THEME_ID);
const coins = async (): Promise<number> => (await coinRepo.get(profileId))?.coins ?? 0;
const settle = (): Promise<void> => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 100))));

const childOnMonsterLab = async (): Promise<void> => {
  await profileRepo.create({
    name: 'Sam',
    avatar: 'dragon-forge-1',
    themeId: THEME_ID,
    createdAt: new Date(),
    settings: { ...DEFAULT_SETTINGS },
    status: 'active',
  });
  profileId = (await profileRepo.getAll())[0].id;
  expect(progress()).toBe(0);
  coinsBefore = await coins();
};

// ─── The Math screen ──────────────────────────────────────

/** The problem on the screen as a times fact: its product is the answer. */
const problemOnScreen = async (): Promise<string> => {
  const text = (await screen.findByText(/^\d+ × \d+ = \?$/)).textContent as string;
  const fact = factOf(text) as [number, number];
  return String(fact[0] * fact[1]);
};

const give = async (answer: string): Promise<void> => {
  fireEvent.change(await screen.findByLabelText('Your answer'), { target: { value: answer } });
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Check' })));
  await screen.findByRole('status');
};

const next = async (): Promise<void> => {
  await act(async () => void fireEvent.click(await screen.findByRole('button', { name: 'Next' })));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Next' })).toBeNull());
};

const mathIsAsking = async (): Promise<void> => {
  flow = createMathsFlow({ store: memoryStore(), keep: memoryKeep(), now: () => Date.now(), seed: 3 });
  // past the placement, so what is asked is the frontier
  for (let q = await flow.question(); q && q.stage === 'placement'; q = await flow.question()) await flow.answer(q.item.answer);
  view = render(createElement(AppProvider, null, createElement(MathsScreen, { flow, forms: ['type'] })));
  await screen.findByLabelText('Your answer');
  progressBefore = progress();
};

const answeredRight = async (): Promise<void> => give((await flow.question())!.item.answer);

const answeredWrong = async (): Promise<void> => give(wrongAnswerFor((await flow.question())!.item));

const wentOnAndHelped = async (): Promise<void> => {
  await next();
  const q = (await flow.question())!;
  fireEvent.click(await screen.findByRole('button', { name: 'Hint' }));
  await give(q.item.answer);
};

const energyMore = async (): Promise<void> => {
  await waitFor(() => expect(progress()).toBe(progressBefore + THEME.progressPerCorrect));
};

const noMoreEnergy = async (): Promise<void> => {
  await settle();
  expect(progress()).toBe(progressBefore);
};

// ─── A set of 10 ──────────────────────────────────────────

const focusedOnTimes = (): void => {
  holdKeep({ tables: [1, 2], tableTries: { '1': solidTries() }, focus: 'times-tables', focusSince: Date.now() });
};

const setOfTenRight = async (): Promise<void> => {
  view = render(createElement(AppProvider, null, createElement(MathsScreen, { forms: ['type'] })));
  fireEvent.click(await screen.findByRole('button', { name: 'Start' }));
  for (let asked = 0; asked < 10; asked += 1) {
    await give(await problemOnScreen());
    await next();
  }
};

const streakCountsToday = async (): Promise<void> => {
  await waitFor(async () => {
    const streak = await db.streaks.get(profileId);
    expect(streak?.currentStreak).toBe(1);
    expect(streak?.lastSessionDate?.toDateString()).toBe(new Date().toDateString());
  });
};

const sessionLogKept = async (_ctx: unknown, subject: string): Promise<void> => {
  await waitFor(async () => {
    const logs = await db.sessionLogs.where('profileId').equals(profileId).toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0].subject).toBe(subject);
    expect(logs[0].wordsAttempted).toBe(10);
  });
};

const sittingWorth = async (): Promise<void> => {
  // the sitting's units are the theme's per session and then the streak's length (a first day is 1); an answer right is not heard on the bus
  await waitFor(() => expect(heard.map((event) => event.unitsEarned)).toContain(THEME.progressPerSession + 1));
};

// ─── A table made solid ───────────────────────────────────

const oneRightFromSolid = (): void => {
  holdKeep({ tables: [2], tableTries: { '2': oneShort() } });
};

const roundOnTable = async (table: number): Promise<void> => {
  clearAim();
  holdAim({ table });
  view = render(createElement(AppProvider, null, createElement(MathsScreen, { forms: ['type'] })));
  await give(await problemOnScreen());
  await screen.findByText(/That is the last step/);
};

const answersRoundOnTwo = (): Promise<void> => roundOnTable(2);

const slipsAndAgain = async (): Promise<void> => {
  view?.unmount();
  cleanup();
  holdKeep({ tables: [2, 3], tableTries: { '2': oneShort() } });
  await roundOnTable(2);
};

const paidFor = async (_ctx: unknown, source: string, amount: number): Promise<void> => {
  await waitFor(async () => expect(await coins()).toBe(coinsBefore + amount));
  await settle();
  expect(await coins()).toBe(coinsBefore + amount);
  const rows = (await coinTransactionRepo.getByProfileId(profileId)).filter((row) => row.source === source);
  expect(rows).toHaveLength(1);
  expect(rows[0].amount).toBe(amount);
};

const pricedTable = (_ctx: unknown, source: string): Promise<void> => paidFor(_ctx, source, PRICES.set.coins);
const oneCoin = (_ctx: unknown, count: number, source: string): Promise<void> => paidFor(_ctx, source, count * PRICES.mastered.coins);

/** Later rounds make other facts fast, and each pays its own coin; the fact asked about is paid in the one transaction it had. */
const stillPaidOnce = async (_ctx: unknown, count: number, source: string): Promise<void> => {
  await settle();
  const rows = (await coinTransactionRepo.getByProfileId(profileId)).filter((row) => row.source === source);
  expect(rows).toHaveLength(1);
  expect(rows[0].amount).toBe(count * PRICES.mastered.coins);
  // and the other facts that went fast in those rounds were paid by their own ids, none of them twice
  const sources = (await coinTransactionRepo.getByProfileId(profileId)).map((row) => row.source);
  expect(new Set(sources).size).toBe(sources.length);
};

// ─── A fact made fast ─────────────────────────────────────

const TABLE = 2;
let now = 1000;
let facts: FactStore;

/** Lets what the screen wrote settle: the stores are promises, and the tick's wait is a fake timer. */
const tick = async (ms = 0): Promise<void> => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

const timeMeReady = async (): Promise<void> => {
  facts = memoryFactStore();
  // 2 × 3 was answered right in time once, a while ago: one more in time makes it fast
  await noteAnswers(facts, [{ fact: '2x3', right: true, how: 'timed', ms: 1000 }], Date.now() - 10 * DAY);
  coinsBefore = await coins();
};

const drawTimeMe = async (seed: number): Promise<void> => {
  view?.unmount();
  const keep = memoryKeep({ placement: null, tries: {}, tables: [TABLE], tableTries: { [String(TABLE)]: solidTries() } });
  const earn = (earning: Parameters<typeof rewards.earn>[1]) => rewards.earn(profileId, earning);
  view = render(createElement(TableTimed, { table: TABLE, keep, facts, clock: () => now, seed, earn }));
  await tick();
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Go' })));
  await tick();
};

/** The question on the screen: its text and its product. */
const timedQuestion = (): { problem: string; product: number } => {
  const problem = screen.getByText(/^\d+ × \d+ = \?$/).textContent as string;
  const [a, b] = factOf(problem) as [number, number];
  return { problem, product: a * b };
};

const tiles = async (digits: string, after: number): Promise<void> => {
  now += after;
  const form = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
  for (const digit of digits) fireEvent.click(within(form).getByText(digit, { selector: 'button' }));
  await act(async () => void fireEvent.click(within(form).getByText('Check', { selector: 'button' })));
};

/** A whole round, every answer right and quick, but for the facts named (`miss`), which are answered wrong and read for a long time. */
async function timeMeRound(seed: number, miss: readonly string[] = []): Promise<void> {
  // Time me's own tick is a short fake wait while the round is played; the stores, Dexie and the rewards run beneath it, and the clock is real again after
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  await drawTimeMe(seed);
  for (let asked = 0; asked < 13; asked += 1) {
    const { problem, product } = timedQuestion();
    if (miss.includes(problem.replace(' = ?', '').split(' × ').map(Number).sort((x, y) => x - y).join(' × '))) {
      await tiles(String(product + 1), 1000);
      now += 10000;
      await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Next' })));
    } else {
      await tiles(String(product), 1000);
      now += 700;
      await tick(DURATION.quick + 50);
    }
    await tick();
  }
  await tick(DURATION.quick + 50);
  vi.useRealTimers();
  await settle();
}

const roundRightInTime = (): Promise<void> => timeMeRound(7);

const missedThenFastTwice = async (): Promise<void> => {
  await timeMeRound(8, ['2 × 3']);
  await timeMeRound(9);
  await timeMeRound(10);
};

// ─── Home shows what Math earned ──────────────────────────

/** Home's coin count: the coins tile's own number, read off the screen. */
const homeCoinCount = async (): Promise<number> => {
  const tile = await screen.findByRole('button', { name: /^\$?\s*\d+$/ });
  return Number(tile.textContent?.replace(/\D/g, ''));
};

/** Home shows its row of counts (coins among them) only for a child with words in an active list: today's Home, which the three doors will change. */
const oneWordHeld = async (): Promise<void> => {
  const when = new Date();
  await db.wordLists.put({ id: 'l1', profileId, name: 'Week 1', language: 'en', testDate: null, createdAt: when, source: 'manual', active: true, archived: false });
  await db.words.put({ id: 'w1', listId: 'l1', profileId, text: 'cat', phonemes: [], syllables: [], patterns: [], imageUrl: null, imageCached: false, createdAt: when });
};

const homeIsOpen = async (_ctx: unknown, count: number): Promise<void> => {
  view = render(createElement(AppProvider, null, createElement(Shell)));
  await leaveTheDoorIfShown();
  await waitFor(async () => expect(await homeCoinCount()).toBe(count));
};

/** The Shell puts each question in the form its key picks: a typed answer, or number tiles to drag or tap into the answer. This gives the answer in whichever is drawn. */
const giveInAnyForm = async (answer: string): Promise<void> => {
  const field = await screen.findByLabelText('Your answer');
  if (field.tagName === 'INPUT') return give(answer);
  const form = field.closest('form') as HTMLElement;
  for (const digit of answer) fireEvent.click(within(form).getByText(digit, { selector: 'button' }));
  await act(async () => void fireEvent.click(within(form).getByText('Check', { selector: 'button' })));
  await screen.findByRole('status');
};

const opensMathAndAnswers = async (): Promise<void> => {
  clearAim();
  holdAim({ table: 2 });
  await fromHome('math');
  await screen.findByRole('heading', { name: 'Make ×2 solid' }); // the aimed round is drawn, not the screen Math opens through
  await giveInAnyForm(await problemOnScreen());
  await screen.findByText(/That is the last step/);
};

const goesBackToHome = async (): Promise<void> => {
  fireEvent.click(await screen.findByRole('button', { name: 'Go back' }));
  await screen.findByRole('heading', { name: /^Hey, / });
};

const homeShowsThePrice = async (): Promise<void> => {
  // no reload: the Shell was never remounted, and the coin was paid while Math was open
  await waitFor(async () => expect(await homeCoinCount()).toBe(coinsBefore + PRICES.set.coins));
};

describeFeature(feature, ({ Scenario, BeforeEachScenario }) => {
  BeforeEachScenario(freshPhone);

  Scenario('AC1: A right Math answer feeds the creature', ({ Given, And, When, Then }) => {
    Given('a child on Monster Lab with no progress', childOnMonsterLab);
    And('Math is asking a question', mathIsAsking);
    When('he answers it right with no hint', answeredRight);
    Then('his monster has more energy by what a right answer is worth in his theme', energyMore);
  });

  Scenario('AC1: A wrong answer, and a right one after a hint, add nothing', ({ Given, And, When, Then }) => {
    Given('a child on Monster Lab with no progress', childOnMonsterLab);
    And('Math is asking a question', mathIsAsking);
    When('he answers it wrong', answeredWrong);
    And('he goes on and answers the next with a hint, and then right', wentOnAndHelped);
    Then('his monster has no more energy', noMoreEnergy);
  });

  Scenario('AC2: A set of 10 ended counts the day', ({ Given, And, When, Then }) => {
    Given('a child on Monster Lab with no progress', childOnMonsterLab);
    And('his Math is focused on the times tables, with x1 solid and x2 open', focusedOnTimes);
    When('he answers a set of 10 right', setOfTenRight);
    Then('his streak counts today', streakCountsToday);
    And('a session log with the subject {string} is kept', sessionLogKept);
    And('his monster has more energy by what a sitting is worth in his theme', sittingWorth);
  });

  Scenario('AC3: A table made solid pays its coins once', ({ Given, And, When, Then }) => {
    Given('a child on Monster Lab with no progress', childOnMonsterLab);
    And('x2 is one right answer from solid', oneRightFromSolid);
    When('he answers the question of the round on x2 right', answersRoundOnTwo);
    Then('he has the price of a table made solid in coins, in one transaction from {string}', pricedTable);
    When('x2 slips and he makes it solid again', slipsAndAgain);
    Then('he still has the price of a table made solid in coins, in one transaction from {string}', pricedTable);
  });

  Scenario('AC4: A fact made fast pays one coin once', ({ Given, And, When, Then }) => {
    Given('a child on Monster Lab with no progress', childOnMonsterLab);
    And('Time me is ready on x2, where 2 × 3 has been answered right in time once', timeMeReady);
    When('he answers a round of Time me right and in time', roundRightInTime);
    Then('he has {int} coin, in one transaction from {string}', oneCoin);
    When('he misses 2 × 3 in a round, and then answers it right in time in two more rounds', missedThenFastTwice);
    Then('he still has {int} coin, in one transaction from {string}', stillPaidOnce);
  });

  Scenario("AC5: Home shows what Math earned", ({ Given, And, When, Then }) => {
    Given('a child on Monster Lab with no progress', childOnMonsterLab);
    And('x2 is one right answer from solid', oneRightFromSolid);
    And('his Spelling list holds one word, so Home shows his coins', oneWordHeld);
    And('Home is open, showing {int} coins', homeIsOpen);
    When('he opens Math on x2 and answers the question of the round right', opensMathAndAnswers);
    And('he goes back to Home', goesBackToHome);
    Then("Home's coin count is the price of a table made solid, with no reload", homeShowsThePrice);
  });
});
