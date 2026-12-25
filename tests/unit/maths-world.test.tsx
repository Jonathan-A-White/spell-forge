// Kestrel 19a (mw-79en7t.57), AC2: the Maths world hosts the flow's questions, tells the tutor where the child is (M37: its name and the
// node, never the answer), and runs its timers through useVisibleInterval (M10).
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { memoryStore } from 'learn-kit/graph';
import * as visibleInterval from '../../src/shell/visible-interval';
import { MathsWorld } from '../../src/worlds/maths/MathsWorld';
import type { ScreenReport } from '../../src/worlds/maths/maths-report';
import { createMathsFlow, memoryKeep, placeAt, setOpenTables, storageGraphStore, storageKeep, type MathsFlow, type MathsQuestion } from '../../src/worlds/maths/maths-flow';
import { storageFreshStore } from '../../src/learn/fresh-store';
import type { MathsKeep, MathsKept } from '../../src/worlds/maths/maths-store';
import { MathsWorld as MathsScreen } from '../../src/shell/screens/maths';
import { AppProvider } from '../../src/shell/app-context';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { MATHS_FAMILIES, SET_RULES, TIMES, factKey, problemKey, timesItem, type MathsFamily } from '../../src/learn/maths';
import { memoryFactStore } from '../../src/worlds/maths/fact-store';
import type { PracticeTable } from '../../src/worlds/maths/practice-table';
import { installDialog } from '../support/dialog';
import { mathsGraph, TIMES_TABLES, type MathsNode } from '../../src/learn/maths';

vi.mock('../../src/shell/visible-interval', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/shell/visible-interval')>();
  return { ...actual, useVisibleInterval: vi.fn(actual.useVisibleInterval) };
});

const NOW = Date.UTC(2026, 9, 25, 9, 0, 0);

let flow: MathsFlow;
let reports: ScreenReport[];

beforeEach(() => {
  flow = createMathsFlow({ store: memoryStore(), keep: memoryKeep(), now: () => NOW, seed: 3 });
  reports = [];
  vi.mocked(visibleInterval.useVisibleInterval).mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Draws the world (in the type form, the box these tests fill: 19b's other forms are tried in maths-flow.test.ts) and lets its first question arrive. */
const renderWorld = () => act(async () => void render(<MathsWorld flow={flow} forms={['type']} report={(r) => reports.push(r)} />));

/** A tap on a button, with the promises it starts let run. */
const tap = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })));

const type = (value: string) => fireEvent.change(screen.getByLabelText('Your answer'), { target: { value } });

describe('MathsWorld', () => {
  it("shows the placement's first question with a way to answer it", async () => {
    await renderWorld();
    expect(await screen.findByRole('heading', { name: 'Math' })).toBeInTheDocument();
    const q = (await flow.question())!;
    expect(await screen.findByText(q.item.problem)).toBeInTheDocument();
    expect(screen.getByLabelText('Your answer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check' })).toBeInTheDocument();
    expect(screen.getByText(/see what you know/i)).toBeInTheDocument();
  });

  it('tells the tutor its name and the node the child is on, and not the answer', async () => {
    await renderWorld();
    const q = (await flow.question())!;
    await screen.findByText(q.item.problem);
    const report = reports[reports.length - 1];
    expect(report.name).toBe('Math');
    expect(report.facts.join('\n')).toContain(q.nodeName);
    expect(report.facts.join('\n')).toContain(q.item.problem);
    expect(report.facts.join('\n')).not.toContain(`answer: ${q.item.answer}`);
    expect(JSON.stringify(report)).not.toContain(q.item.hint);
  });

  it('reports again when the question changes', async () => {
    await renderWorld();
    const first = (await flow.question())!;
    await screen.findByText(first.item.problem);
    const before = reports.length;
    type(first.item.answer);
    await tap('Check');
    await tap('Next');
    const second = (await flow.question())!;
    await screen.findByText(second.item.problem);
    expect(reports.length).toBeGreaterThan(before);
    expect(reports[reports.length - 1].facts.join('\n')).toContain(second.item.problem);
  });

  it('says so when the answer is right, and checks it on the phone', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    await renderWorld();
    const q = (await flow.question())!;
    await screen.findByText(q.item.problem);
    type(q.item.answer);
    await tap('Check');
    expect(await screen.findByRole('status')).toHaveTextContent(/right/i);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('a wrong answer gets the hint and a way on, not a dead end', async () => {
    await renderWorld();
    const q = (await flow.question())!;
    await screen.findByText(q.item.problem);
    type(`${q.item.answer}x`);
    await tap('Check');
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent(q.item.hint);
    expect(status).not.toHaveTextContent(/wrong/i);
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });

  it('"Not sure" is an answer too, so the child never has to type', async () => {
    await renderWorld();
    const q = (await flow.question())!;
    await screen.findByText(q.item.problem);
    await tap('Not sure');
    expect(await screen.findByRole('status')).toHaveTextContent(q.item.hint);
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });

  it('shows the hint on request, and a right answer after it is still met with "Right"', async () => {
    await renderWorld();
    const q = (await flow.question())!;
    await screen.findByText(q.item.problem);
    await tap('Hint');
    expect(screen.getByText(q.item.hint)).toBeInTheDocument();
    type(q.item.answer);
    await tap('Check');
    expect(await screen.findByRole('status')).toHaveTextContent(/right/i);
  });

  it('takes its timers from useVisibleInterval: paused while a question is showing', async () => {
    await renderWorld();
    const q = (await flow.question())!;
    await screen.findByText(q.item.problem);
    const calls = vi.mocked(visibleInterval.useVisibleInterval).mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    expect(calls[calls.length - 1][1]).toBeNull();
  });

  it('with nothing to ask it looks again on a visible interval, and shows the next question when one comes due', async () => {
    const asks: Array<MathsFlow['question']> = [];
    let ready = false;
    const q = (await flow.question())!;
    const waiting: MathsFlow = {
      ...flow,
      question: async () => {
        asks.push(flow.question);
        return ready ? q : null;
      },
    };
    vi.useFakeTimers();
    render(<MathsWorld flow={waiting} report={(r) => reports.push(r)} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByRole('status')).toHaveTextContent(/all done/i);
    const intervals = vi.mocked(visibleInterval.useVisibleInterval).mock.calls.map((c) => c[1]);
    expect(intervals.some((ms) => typeof ms === 'number')).toBe(true);
    ready = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61_000);
    });
    expect(screen.getByText(q.item.problem)).toBeInTheDocument();
  });
});

// mw-g2cslw4.39: "Practice the x4 table" leaves Math, and Math drawn again makes a new flow: the second asking he is owed is kept with his place.
describe('MathsWorld: a second asking owed', () => {
  const profileId = 'owed-kid';

  beforeEach(async () => {
    localStorage.clear();
    const keep = storageKeep(profileId);
    await placeAt({ store: storageGraphStore(profileId), keep, now: () => NOW }, TIMES_TABLES);
    await setOpenTables(keep, [4]);
    // every ×4 problem but 2 × 4 has been asked, so 2 × 4 is the fresh one the sitting opens with
    const seen = Array.from({ length: 26 }, (_, i) => problemKey(timesItem(i, [4]))).filter((key) => key !== problemKey({ problem: '2 × 4 = ?' }));
    await storageFreshStore('maths', profileId).putAsked(TIMES_TABLES, seen);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  /** Math as the shell draws it: the screen makes its own flow over the child's stores. */
  const drawMath = () => act(async () => void render(<MathsWorld profileId={profileId} forms={['type']} onPractice={vi.fn()} />));

  it('after a wrong 2 × 4, Math drawn again over the same stores asks 2 × 4 first', async () => {
    await drawMath();
    await screen.findByText('2 × 4 = ?');
    type('9');
    await tap('Check');
    expect(await screen.findByRole('button', { name: 'Practice the x4 table' })).toBeInTheDocument();
    cleanup();
    await drawMath();
    expect(await screen.findByText('2 × 4 = ?')).toBeInTheDocument();
  });

  it('left again while the second asking shows, it is still owed; once answered it is not', async () => {
    await drawMath();
    await screen.findByText('2 × 4 = ?');
    type('9');
    await tap('Check');
    cleanup();
    await drawMath();
    await screen.findByText('2 × 4 = ?');
    cleanup();
    vi.setSystemTime(NOW + 5000);
    await drawMath();
    await screen.findByText('2 × 4 = ?');
    expect((await storageKeep(profileId).load()).again?.item.problem).toBe('2 × 4 = ?');
    type('8');
    await tap('Check');
    await screen.findByRole('status');
    expect((await storageKeep(profileId).load()).again).toBeUndefined();
  });
});

// "Visualize it" after a wrong times fact (docs/times-tables-playground.md, Story 3, mw-g2cslw4.55): the button opens the playground on the fact as it was
// asked, offered with the answer already graded and never while the question is open or after a right answer.
describe('MathsWorld: Visualize it', () => {
  /** A flow that asks the one problem again and again and says right to the item's answer only. */
  const asking = (problem: string, answer: string): MathsFlow => {
    const question: MathsQuestion = {
      key: `fake:${problem}`,
      stage: 'frontier',
      nodeId: 'times-tables',
      nodeName: 'Times tables',
      form: 'type',
      item: { problem, answer, hint: 'Skip count by either number.', table: 4 },
    };
    return {
      question: async () => question,
      answer: async (given) => ({ right: given.trim() === answer, counted: given.trim() === answer, nodeId: 'times-tables', stage: 'frontier', solid: false, placementOver: false }),
    };
  };
  const drawWorld = async (problem = '2 × 4 = ?', answer = '8', extra: { onPractice?: () => void } = {}) => {
    await act(async () => void render(<MathsWorld flow={asking(problem, answer)} forms={['type']} {...extra} />));
    await screen.findByText(problem);
  };
  const VISUALIZE = { name: 'Visualize it' };

  let restoreDialog: () => void;
  beforeEach(() => {
    restoreDialog = installDialog();
  });
  afterEach(() => restoreDialog());

  it('after a wrong 2 × 4 the button shows, before "Practice the x4 table" in the page order', async () => {
    await drawWorld('2 × 4 = ?', '8', { onPractice: vi.fn() });
    type('9');
    await tap('Check');
    const visualize = await screen.findByRole('button', VISUALIZE);
    const practice = screen.getByRole('button', { name: 'Practice the x4 table' });
    expect(visualize.compareDocumentPosition(practice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(practice.compareDocumentPosition(screen.getByRole('button', { name: 'Next' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows after "Not sure" too', async () => {
    await drawWorld();
    await tap('Not sure');
    expect(await screen.findByRole('button', VISUALIZE)).toBeInTheDocument();
  });

  it('shows with no onPractice given: a fact needs no open table', async () => {
    await drawWorld();
    type('9');
    await tap('Check');
    expect(await screen.findByRole('button', VISUALIZE)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Practice the/ })).toBeNull();
  });

  it('does not show while the question is open', async () => {
    await drawWorld();
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
    await tap('Hint');
    type('9');
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
  });

  it('does not show after a right answer', async () => {
    await drawWorld();
    type('8');
    await tap('Check');
    await screen.findByRole('status');
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
  });

  it('does not show for a problem that is no times fact', async () => {
    await drawWorld('7 + 5 = ?', '12');
    type('13');
    await tap('Check');
    await screen.findByRole('status');
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
  });

  it('opens on "2 × 4 = 8", and after Done the feedback and Next are as they were and Next asks 2 × 4 again', async () => {
    await drawWorld();
    type('9');
    await tap('Check');
    const feedback = (await screen.findByRole('status')).textContent;
    await tap('Visualize it');
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByTestId('playground-fact')).toHaveTextContent('2 × 4 = 8');
    await tap('Done');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(feedback);
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(screen.getByRole('button', VISUALIZE)).toBeInTheDocument();
    await tap('Next');
    expect(await screen.findByText('2 × 4 = ?')).toBeInTheDocument();
    expect(screen.getByLabelText('Your answer')).toHaveValue('');
  });

  it('opening it submits no answer and writes nothing: the form is not sent from inside the dialog', async () => {
    await drawWorld();
    type('9');
    await tap('Check');
    const before = JSON.stringify({ ...localStorage });
    await tap('Visualize it');
    await tap('Turn it');
    await tap('Done');
    expect(JSON.stringify({ ...localStorage })).toBe(before);
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });
});

// "Make ×4 solid" (docs/times-tables-path.md, Story 4, mw-g2cslw4.43): MathsWorld takes an aim. The heading names the table, the promise is shown and spoken once, the steps to solid
// sit under the heading and fill, and when the round is over the end panel shows. Every number is the flow's, read from the rule.
describe("MathsWorld: the aimed round", () => {
  const RULE = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;
  const AIM = { table: 4 };
  const KEPT = {
    placement: null,
    tries: {},
    tables: [1, 2, 3, 4],
    tableTries: {
      "1": [true, true, true, true, true],
      "2": [true, true, true, true, true],
      "3": [true, true, true, true, true],
    },
  };

  /** The flow of a round aimed at ×4, over a keep with ×1 to ×3 solid and ×4 open. */
  const aimedFlow = (aim = AIM) =>
    createMathsFlow({
      store: memoryStore(),
      keep: memoryKeep({ ...KEPT }),
      now: () => NOW,
      seed: 3,
      aim,
    });

  /**
   * A stand-in flow with a rule of its own (`right` of `of`), for the numbers the real rule cannot show: every first asking is a fact of ×4, a right answer counts, and
   * the table opened by the last step is ×6.
   */
  const standIn = (right: number, of: number): MathsFlow => {
    let toGo = right;
    let asked = 0;
    const questionAt = (n: number): MathsQuestion => ({
      key: `fake:${n}`,
      stage: "frontier",
      nodeId: "times-tables",
      nodeName: "Times tables",
      form: "type",
      item: {
        problem: `4 × ${n + 2} = ?`,
        answer: String(4 * (n + 2)),
        hint: "Skip count by 4.",
        table: 4,
      },
    });
    return {
      question: async () =>
        toGo === 0 || asked >= of || toGo > of - asked
          ? null
          : questionAt(asked),
      answer: async (given) => {
        const ok = given.trim() === questionAt(asked).item.answer;
        asked += 1;
        if (ok) toGo -= 1;
        return {
          right: ok,
          counted: ok,
          nodeId: "times-tables",
          stage: "frontier",
          solid: false,
          placementOver: false,
          table: 4,
          tableSolid: toGo === 0,
          toGo,
          ...(toGo === 0 ? { opened: 6 } : {}),
        };
      },
      round: async () => ({ table: 4, right, of, toGo, asked }),
    };
  };

  const drawAimed = async (
    flow: MathsFlow,
    extra: Partial<React.ComponentProps<typeof MathsWorld>> = {},
  ) => {
    const speak = vi.fn(async () => undefined);
    await act(
      async () =>
        void render(
          <MathsWorld
            flow={flow}
            aim={AIM}
            forms={["type"]}
            speak={speak}
            {...extra}
          />,
        ),
    );
    await screen.findByLabelText("Your answer");
    return { speak };
  };

  /** Answers the question showing, right or wrong, then taps Next. */
  const answerOne = async (flow: MathsFlow, ok: boolean) => {
    const q = (await flow.question())!;
    type(ok ? q.item.answer : `${q.item.answer}0`);
    await tap("Check");
    await screen.findByRole("status");
    await tap("Next");
  };

  const marks = () =>
    within(screen.getByTestId("solid-marks")).getAllByTestId("solid-mark");
  const filled = () =>
    marks().filter((mark) => mark.getAttribute("data-filled") === "true")
      .length;

  it("names the table in its heading, and the promise holds the rule's two numbers", async () => {
    await drawAimed(aimedFlow());
    expect(
      screen.getByRole("heading", { name: "Make ×4 solid" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("solid-promise")).toHaveTextContent(
      `${RULE.of} questions. ${RULE.right} right makes ×4 solid.`,
    );
  });

  it("a rule of 3 of 4 changes the promise and the marks", async () => {
    await drawAimed(standIn(3, 4));
    expect(screen.getByTestId("solid-promise")).toHaveTextContent(
      "4 questions. 3 right makes ×4 solid.",
    );
    expect(marks()).toHaveLength(3);
  });

  it("the marks under the heading are `right` in number, none filled at the start, and one more is filled after a counted right", async () => {
    const flow = aimedFlow();
    await drawAimed(flow);
    expect(marks()).toHaveLength(RULE.right);
    expect(filled()).toBe(0);
    await answerOne(flow, true);
    await screen.findByLabelText("Your answer");
    expect(filled()).toBe(1);
    await answerOne(flow, true);
    await screen.findByLabelText("Your answer");
    expect(filled()).toBe(2);
  });

  it("a miss fills no mark, and a mark is a shape as well as a colour", async () => {
    const flow = aimedFlow();
    await drawAimed(flow);
    await answerOne(flow, false);
    await screen.findByLabelText("Your answer");
    expect(filled()).toBe(0);
    // the miss is put once more, and that second asking counts for nothing
    await answerOne(flow, true);
    await screen.findByLabelText("Your answer");
    expect(filled()).toBe(0);
    await answerOne(flow, true);
    await screen.findByLabelText("Your answer");
    expect(filled()).toBe(1);
    expect(marks().filter((mark) => mark.textContent === "✓")).toHaveLength(1);
    expect(
      marks()
        .filter((mark) => mark.getAttribute("data-filled") !== "true")
        .every((mark) => mark.textContent === ""),
    ).toBe(true);
  });

  it("the marks have one label in words", async () => {
    const flow = aimedFlow();
    await drawAimed(flow);
    await answerOne(flow, true);
    await screen.findByLabelText("Your answer");
    expect(screen.getByTestId("solid-marks")).toHaveAttribute(
      "aria-label",
      `1 of ${RULE.right} steps to ×4 solid`,
    );
  });

  it("shows the promise on the first question and says it once", async () => {
    const flow = standIn(4, 5);
    const { speak } = await drawAimed(flow);
    expect(speak).toHaveBeenCalledExactlyOnceWith(
      "5 questions. 4 right makes ×4 solid.",
    );
    await answerOne(flow, true);
    await screen.findByLabelText("Your answer");
    expect(screen.queryByTestId("solid-promise")).toBeNull();
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it('says "One step closer" after a right answer that counts', async () => {
    const flow = aimedFlow();
    await drawAimed(flow);
    const q = (await flow.question())!;
    type(q.item.answer);
    await tap("Check");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "One step closer.",
    );
  });

  it("at solid the status names the table and the one that opened, with a button to it", async () => {
    const flow = standIn(4, 5);
    const onOpenTable = vi.fn();
    const { speak } = await drawAimed(flow, { onOpenTable });
    for (let i = 0; i < 4; i += 1) {
      await answerOne(flow, true);
      if (i < 3) await screen.findByLabelText("Your answer");
    }
    const status = await screen.findByTestId("solid-end");
    expect(status).toHaveTextContent("×4 is solid!");
    expect(status).toHaveTextContent("×6 is open now.");
    expect(screen.queryByLabelText("Your answer")).toBeNull();
    expect(speak).toHaveBeenLastCalledWith(
      "×4 is solid! You earned that. ×6 is open now.",
    );
    await tap("Go to the ×6 table");
    expect(onOpenTable).toHaveBeenCalledExactlyOnceWith(6);
  });

  it("a real round of four right answers ends at solid", async () => {
    const flow = aimedFlow();
    await drawAimed(flow);
    for (let i = 0; i < RULE.right; i += 1) {
      await answerOne(flow, true);
      if (i < RULE.right - 1) await screen.findByLabelText("Your answer");
    }
    expect(await screen.findByTestId("solid-end")).toHaveTextContent(
      "×4 is solid!",
    );
  });

  it('a round that ends short says how many more, and keeps "Practice the x4 table"', async () => {
    const flow = aimedFlow();
    const onPractice = vi.fn();
    await drawAimed(flow, { onPractice });
    // a miss and its second asking, then another miss: solid is out of reach for this round
    for (let i = 0; i < 3 && screen.queryByLabelText("Your answer"); i += 1) {
      await answerOne(flow, false);
      await act(async () => undefined);
    }
    const end = await screen.findByTestId("solid-end");
    expect(end).toHaveTextContent(`0 right. ${RULE.right} more will do it.`);
    expect(end).not.toHaveTextContent("is solid");
    await tap("Practice the x4 table");
    expect(onPractice).toHaveBeenCalledOnce();
    expect(onPractice.mock.calls[0][0].table).toBe(4);
  });

  it("a round with one right and then out of reach counts the rights it had", async () => {
    const flow = standIn(4, 5);
    await drawAimed(flow);
    await answerOne(flow, true);
    await screen.findByLabelText("Your answer");
    await answerOne(flow, false);
    await screen.findByLabelText("Your answer");
    await answerOne(flow, false);
    expect(await screen.findByTestId("solid-end")).toHaveTextContent(
      "1 right. 3 more will do it.",
    );
  });

  it("a table that is not open asks nothing and says so", async () => {
    const flow = createMathsFlow({
      store: memoryStore(),
      keep: memoryKeep({ placement: null, tries: {}, tables: [1] }),
      now: () => NOW,
      seed: 3,
      aim: AIM,
    });
    await act(
      async () =>
        void render(
          <MathsWorld flow={flow} aim={AIM} forms={["type"]} speak={vi.fn()} />,
        ),
    );
    expect(await screen.findByTestId("solid-end")).toHaveTextContent(
      "×4 is not open yet.",
    );
  });

  it("with no aim the heading is Math, and no marks or promise show", async () => {
    await renderWorld();
    await screen.findByLabelText("Your answer");
    expect(screen.getByRole("heading", { name: "Math" })).toBeInTheDocument();
    expect(screen.queryByTestId("solid-marks")).toBeNull();
    expect(screen.queryByTestId("solid-promise")).toBeNull();
  });
});

describe('MathsWorld: sets of 10 (focus)', () => {
  const SOLID = [true, true, true, true, true];
  /** ×1 and ×2 solid, ×3 open: a set under Solid and frontier is 7 solid facts and 3 of ×3. */
  const KEPT: MathsKept = { placement: null, tries: {}, tables: [1, 2, 3], tableTries: { '1': SOLID, '2': SOLID }, focus: 'times-tables' };

  let keep: MathsKeep;
  let speak: Mock<(text: string) => Promise<void>>;
  let onBack: Mock<() => void>;
  let onSeeTables: Mock<() => void>;
  let onPractice: Mock<(place: PracticeTable) => void>;

  beforeEach(() => {
    localStorage.clear();
    keep = memoryKeep(KEPT);
    speak = vi.fn(async () => undefined);
    onBack = vi.fn();
    onSeeTables = vi.fn();
    onPractice = vi.fn();
  });

  const drawSet = async (props: Partial<React.ComponentProps<typeof MathsWorld>> = {}) => {
    let view!: ReturnType<typeof render>;
    await act(async () => {
      view = render(<MathsWorld profileId="rowan" keep={keep} aim={{ set: 'solid+frontier' }} forms={['type']} speak={speak} onBack={onBack} onSeeTables={onSeeTables} onPractice={onPractice} {...props} />);
    });
    return view;
  };

  const TIMES_FACT = /^\d+ × \d+ = \?$/;
  const problemShown = () => screen.getByText(TIMES_FACT).textContent as string;
  const productOf = (problem: string): number => {
    const [, a, b] = /^(\d+) × (\d+)/.exec(problem) as RegExpExecArray;
    return Number(a) * Number(b);
  };
  const questionShowing = () => screen.queryByLabelText('Your answer') !== null;
  const names = (pattern: RegExp) => screen.queryAllByRole('button').map((b) => b.textContent ?? '').filter((name) => pattern.test(name));

  /** Plays the set showing: the first `misses` first askings are answered wrong, a problem put once more is answered right, every other is right. Gives the problems asked and the practice buttons a miss showed. */
  const playSet = async (misses = 0) => {
    const asked: string[] = [];
    const practice: string[] = [];
    let last = '';
    while (questionShowing()) {
      const problem = problemShown();
      const again = problem === last;
      if (!again) asked.push(problem);
      const ok = again || asked.length > misses;
      last = ok ? '' : problem;
      // a wrong answer is the product and one (the product and a 0 would be right for 1 × 0)
      type(String(productOf(problem) + (ok ? 0 : 1)));
      await tap('Check');
      await screen.findByRole('status');
      if (!ok) practice.push(...names(/^Practice the x\d+ table$/));
      await tap('Next');
    }
    return { asked, practice };
  };

  const start = () => tap('Start');
  const primary = () => screen.getAllByRole('button').filter((b) => b.getAttribute('data-primary') === 'true').map((b) => b.textContent);
  const line = () => screen.getByTestId('set-end').textContent;

  it('the start card shows "10 questions", four chips with the kept one pressed, its line, and Start; no question yet', async () => {
    await drawSet();
    expect(screen.getByText(`${SET_RULES.size} questions`)).toBeInTheDocument();
    const chips = within(screen.getByRole('group', { name: 'From' })).getAllByRole('button');
    expect(chips.map((chip) => chip.textContent)).toEqual(['Any', 'Solid and frontier', 'Frontier only', 'Solid only']);
    expect(chips.filter((chip) => chip.getAttribute('aria-pressed') === 'true').map((chip) => chip.textContent)).toEqual(['Solid and frontier']);
    expect(screen.getByText('Tables you know, and the ones you are learning.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'See the tables' })).toBeInTheDocument();
    expect(questionShowing()).toBe(false);
  });

  it('after Start ten questions in a row are times facts, and the heading carries the place in the set', async () => {
    await drawSet();
    await start();
    expect(await screen.findByLabelText('Your answer')).toBeInTheDocument();
    expect(screen.queryByText(`${SET_RULES.size} questions`)).toBeNull();
    expect(screen.getByTestId('set-place')).toHaveTextContent(`1 of ${SET_RULES.size}`);
    const first = problemShown();
    type(String(productOf(first)));
    await tap('Check');
    await tap('Next');
    expect(screen.getByTestId('set-place')).toHaveTextContent(`2 of ${SET_RULES.size}`);
    const { asked } = await playSet();
    expect([first, ...asked]).toHaveLength(SET_RULES.size);
    for (const problem of [first, ...asked]) expect(problem).toMatch(TIMES_FACT);
    expect(screen.queryByText("Let's see what you know.")).toBeNull();
  });

  it('a tap on another chip is kept, and changes the line under the chips', async () => {
    await drawSet();
    await tap('Frontier only');
    expect(screen.getByRole('button', { name: 'Frontier only' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Solid and frontier' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Just the tables you are learning.')).toBeInTheDocument();
    expect(screen.queryByText('Tables you know, and the ones you are learning.')).toBeNull();
    expect((await keep.load()).sets).toBe('frontier');
    await tap('Any');
    expect(screen.getByText('Every table, even ones you have not met.')).toBeInTheDocument();
    await tap('Solid only');
    expect(screen.getByText('Tables you know.')).toBeInTheDocument();
  });

  it('a set of the kept pool draws on it: Frontier only asks only ×3 facts, solid and frontier ten', async () => {
    await drawSet({ aim: { set: 'frontier' } });
    await start();
    const { asked } = await playSet();
    expect(asked).toHaveLength(SET_RULES.size);
    for (const problem of asked) expect(problem).toMatch(/(^3 × )|( × 3 = \?$)/);
  });

  it('all right: "10 of 10." is the line, "10 more" the primary button, and "See the tables" and "Done" the quiet ones', async () => {
    await drawSet({ onPractice: undefined });
    await start();
    await playSet();
    expect(line()).toBe(`${SET_RULES.size} of ${SET_RULES.size}.`);
    expect(primary()).toEqual(['10 more']);
    expect(screen.getByRole('img', { name: `${SET_RULES.size} of ${SET_RULES.size} right` })).toBeInTheDocument();
    expect(speak).toHaveBeenCalledWith(line());
    // where a tap lands
    await tap('See the tables');
    expect(onSeeTables).toHaveBeenCalledTimes(1);
    await tap('Done');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('after "10 more" the next set starts at once: no start card is drawn', async () => {
    await drawSet();
    await start();
    await playSet();
    await tap('10 more');
    expect(await screen.findByLabelText('Your answer')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    expect(screen.queryByText(`${SET_RULES.size} questions`)).toBeNull();
    expect(screen.queryByTestId('set-end')).toBeNull();
    expect(screen.getByTestId('set-place')).toHaveTextContent(`1 of ${SET_RULES.size}`);
  });

  it('one or two missed: "8 of 10. Two to look at.", "10 more" the primary, a Practice button for the table missed, and Done', async () => {
    await drawSet();
    await start();
    await playSet(2);
    expect(line()).toBe(`${SET_RULES.size - 2} of ${SET_RULES.size}. Two to look at.`);
    expect(primary()).toEqual(['10 more']);
    const practice = names(/^Practice the x\d+ table$/);
    expect(practice.length).toBeGreaterThanOrEqual(1);
    expect(practice.length).toBeLessThanOrEqual(2);
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See the tables' })).toBeNull();
    // where a tap lands: the table in Drill, the row ringed
    await tap(practice[0]);
    expect(onPractice).toHaveBeenCalledTimes(1);
    const place = onPractice.mock.calls[0][0] as { table: number; ring: string };
    expect(`Practice the x${place.table} table`).toBe(practice[0]);
    expect(place.ring).toMatch(new RegExp(`^${place.table} × \\d+$`));
  });

  it('one missed says "One to look at."', async () => {
    await drawSet();
    await start();
    await playSet(1);
    expect(line()).toBe(`${SET_RULES.size - 1} of ${SET_RULES.size}. One to look at.`);
  });

  it('three or more missed: the hard line, Practice the table missed most as the primary, "10 more" and "Done" quiet, no gentler set under Solid and frontier', async () => {
    keep = memoryKeep({ ...KEPT, tables: [2, 3], tableTries: {} });
    await drawSet({ aim: { set: 'frontier' } });
    await start();
    const { practice } = await playSet(4);
    expect(line()).toBe('These are hard right now. That is how learning starts.');
    const counts = new Map<string, number>();
    for (const label of practice) counts.set(label, (counts.get(label) ?? 0) + 1);
    const most = Math.max(...counts.values());
    const expected = [...counts].find(([, n]) => n === most)![0];
    expect(primary()).toEqual([expected]);
    expect(screen.getByRole('button', { name: '10 more' })).not.toHaveAttribute('data-primary');
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    // Frontier only is the push: "A gentler set" is offered, and a tap puts the setting back to Solid and frontier, kept, and starts the next set at once
    await tap('A gentler set');
    expect((await keep.load()).sets).toBe('solid+frontier');
    expect(await screen.findByLabelText('Your answer')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });

  it('three or more missed under Solid and frontier offers no gentler set', async () => {
    await drawSet();
    await start();
    await playSet(3);
    expect(screen.queryByRole('button', { name: 'A gentler set' })).toBeNull();
    expect(names(/^Practice the x\d+ table$/).length).toBeGreaterThanOrEqual(1);
  });

  it('a Practice button is offered only for a table that is open', async () => {
    // Any asks facts of tables that are closed: a miss there has no table to practice
    keep = memoryKeep({ ...KEPT, tables: [1], tableTries: {} });
    // The set's seed is pinned: from the clock, a set whose later right answers make ×1 solid opens ×2 mid-set, and a miss of ×2 then has a table to practice
    const facts = memoryFactStore();
    await drawSet({ aim: { set: 'any' }, facts, makeFlow: (pool) => createMathsFlow({ store: memoryStore(), keep, facts, now: () => NOW, seed: 3, aim: { set: pool } }) });
    await start();
    await playSet(3);
    for (const label of names(/^Practice the x\d+ table$/)) expect(label).toBe('Practice the x1 table');
  });

  it('the third end card of a sitting has Done as its primary button, and "10 more" quiet', async () => {
    await drawSet();
    await start();
    for (let set = 1; set < SET_RULES.aSitting; set += 1) {
      await playSet();
      expect(primary()).toEqual(['10 more']);
      await tap('10 more');
    }
    await playSet();
    expect(line()).toContain(`That is ${SET_RULES.aSitting * SET_RULES.size} today. A good place to stop.`);
    expect(line()).toContain(`${SET_RULES.size} of ${SET_RULES.size}.`);
    expect(primary()).toEqual(['Done']);
    expect(screen.getByRole('button', { name: '10 more' })).not.toHaveAttribute('data-primary');
  }, 60_000);

  it('Solid only with no solid table says why and offers "Use Solid and frontier", and no Start', async () => {
    keep = memoryKeep({ ...KEPT, tables: [1], tableTries: {}, sets: 'solid' });
    await drawSet({ aim: { set: 'solid' } });
    expect(screen.getByText('No table is solid yet. A table goes solid when 4 of its last 5 answers in Math are right.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    await tap('Use Solid and frontier');
    expect((await keep.load()).sets).toBe('solid+frontier');
    expect(screen.getByRole('button', { name: 'Solid and frontier' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });

  it('the end card draws the square of his facts, and the cells of the facts answered in the set carry the mark of having changed', async () => {
    const facts = memoryFactStore();
    await drawSet({ facts });
    await start();
    await screen.findByLabelText('Your answer');
    const { asked } = await playSet(2);
    const square = await screen.findByTestId('fact-square');
    expect(square.querySelectorAll('[data-cell]')).toHaveLength(169);
    // the facts the set asked, each once (a fact is one cell for either way round)
    const keys = new Set(asked.map((problem) => problem.match(/^(\d+) × (\d+)/)).map((m) => factKey(Number((m as RegExpMatchArray)[1]), Number((m as RegExpMatchArray)[2]))));
    const marked = new Set([...square.querySelectorAll<HTMLElement>('[data-cell][data-changed="true"]')].map((cell) => cell.dataset.fact));
    expect(marked).toEqual(keys);
    // both halves of a fact change together, and a cell that did not change is not marked
    expect(square.querySelectorAll('[data-cell][data-changed="true"]').length).toBeGreaterThanOrEqual(keys.size);
    expect(square.querySelectorAll('[data-cell]:not([data-changed])').length).toBeGreaterThan(0);
    // what the cells show is what was kept: the two missed facts are look again, and their words count the rest as known
    expect(square.querySelectorAll('[data-state="look-again"]').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId('square-words')).toHaveTextContent(new RegExp(`^You know ${keys.size - 2} of the 91\\.`));
    // a fact to look at opens its table in Drill with the row ringed, through the screen's own way to practise
    const group = screen.getByRole('group', { name: 'Look again' });
    fireEvent.click(within(group).getAllByRole('button')[0]);
    expect(onPractice).toHaveBeenCalledWith(expect.objectContaining({ table: expect.any(Number), ring: expect.stringMatching(/^\d+ × \d+$/) }));
  });

  it('the square on the end card is drawn again for the next set, with that set\'s changed cells', async () => {
    await drawSet();
    await start();
    await screen.findByLabelText('Your answer');
    await playSet(0);
    await screen.findByTestId('fact-square');
    await tap('10 more');
    await screen.findByLabelText('Your answer');
    expect(screen.queryByTestId('fact-square')).toBeNull();
    const { asked } = await playSet(0);
    const square = await screen.findByTestId('fact-square');
    const marked = new Set([...square.querySelectorAll<HTMLElement>('[data-cell][data-changed="true"]')].map((cell) => cell.dataset.fact));
    expect(marked.size).toBeGreaterThan(0);
    expect(marked.size).toBeLessThanOrEqual(asked.length);
  });

  it('what is reported to the tutor holds "Focus: times tables" and the place in the set, and no product', async () => {
    await drawSet({ report: (r) => reports.push(r) });
    expect(reports[reports.length - 1].facts).toContain('Focus: times tables');
    await start();
    await screen.findByLabelText('Your answer');
    const told = reports[reports.length - 1];
    expect(told.name).toBe('Math');
    expect(told.facts).toContain('Focus: times tables');
    expect(told.facts).toContain(`Question 1 of ${SET_RULES.size}`);
    const problem = problemShown();
    expect(told.facts.join('\n')).toContain(problem);
    expect(told.facts.join('\n')).not.toMatch(new RegExp(`= ${productOf(problem)}\\b`));
    expect(JSON.stringify(told)).not.toContain('Skip count');
  });

  it('leaving a set in the middle loses nothing: each answer was written, and coming back shows the start card', async () => {
    const view = await drawSet();
    await start();
    const problem = problemShown();
    type(String(productOf(problem)));
    await tap('Check');
    view.unmount();
    cleanup();
    const facts = JSON.parse(localStorage.getItem('sf-maths-facts:rowan') ?? '{}') as { facts?: Record<string, unknown> };
    expect(Object.keys(facts.facts ?? {}).length).toBe(1);
    await drawSet();
    expect(screen.getByText(`${SET_RULES.size} questions`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(questionShowing()).toBe(false);
  });

  it('a table that went solid in the set is in the end line, with the one that opened', async () => {
    // ×3 has 3 counted rights of the 4 it needs; a set of ×3 facts finishes it
    keep = memoryKeep({ ...KEPT, tableTries: { '1': SOLID, '2': SOLID, '3': [true, true, true] } });
    await drawSet({ aim: { set: 'frontier' } });
    await start();
    await playSet();
    expect(line()).toContain('×3 is solid! You earned that. ×4 is open now.');
  });
});

describe('The Math screen: the focus selector', () => {
  const SOLID = [true, true, true, true, true];
  const KEPT: MathsKept = { placement: null, tries: {}, tables: [1, 2], tableTries: { '1': SOLID } };
  let profileId: string;

  beforeEach(async () => {
    localStorage.clear();
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
    await db.delete();
    await db.open();
    profileId = (await profileRepo.create({ name: 'Rowan', avatar: 'dragon-forge-1', themeId: 'dragon-forge', createdAt: new Date(), settings: { ...DEFAULT_SETTINGS }, status: 'active' })).id;
  });

  const keepIs = (kept: MathsKept) => localStorage.setItem(`sf-maths-keep:${profileId}`, JSON.stringify(kept));
  const kept = () => JSON.parse(localStorage.getItem(`sf-maths-keep:${profileId}`) ?? '{}') as MathsKept;
  const drawScreen = () => act(async () => void render(<AppProvider><MathsScreen forms={['type']} /></AppProvider>));
  const switchGroup = () => screen.findByRole('group', { name: 'Math asks' });

  it('with a table open the heading carries the selector: All math pressed when no focus is kept, and Math is as it was', async () => {
    keepIs(KEPT);
    await drawScreen();
    const group = await switchGroup();
    expect(within(group).getAllByRole('button').map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([['All math', 'true'], ['Times tables', 'false']]);
    expect(await screen.findByText(/see what you know/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });

  it('with the focus on, "Times tables" is pressed and the start card stands', async () => {
    keepIs({ ...KEPT, focus: 'times-tables' });
    await drawScreen();
    const group = await switchGroup();
    expect(within(group).getByRole('button', { name: 'Times tables' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(group).getByRole('button', { name: 'All math' })).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByText(`${SET_RULES.size} questions`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Solid and frontier' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('the selector writes the focus to the keep, and the screen changes with it, both ways', async () => {
    keepIs(KEPT);
    await drawScreen();
    const group = await switchGroup();
    await act(async () => void fireEvent.click(within(group).getByRole('button', { name: 'Times tables' })));
    expect(await screen.findByText(`${SET_RULES.size} questions`)).toBeInTheDocument();
    expect(kept().focus).toBe('times-tables');
    expect(typeof kept().focusSince).toBe('number');
    expect(within(await switchGroup()).getByRole('button', { name: 'Times tables' })).toHaveAttribute('aria-pressed', 'true');
    await act(async () => void fireEvent.click(within(await switchGroup()).getByRole('button', { name: 'All math' })));
    expect(await screen.findByText(/see what you know/i)).toBeInTheDocument();
    expect(kept().focus).toBeUndefined();
    expect(screen.queryByText(`${SET_RULES.size} questions`)).toBeNull();
  });

  it('a setting changed on the start card is still there when the focus is turned off and on again', async () => {
    keepIs({ ...KEPT, focus: 'times-tables' });
    await drawScreen();
    await screen.findByText(`${SET_RULES.size} questions`);
    await tap('Solid only');
    await act(async () => void fireEvent.click(within(await switchGroup()).getByRole('button', { name: 'All math' })));
    await act(async () => void fireEvent.click(within(await switchGroup()).getByRole('button', { name: 'Times tables' })));
    expect(await screen.findByRole('button', { name: 'Solid only' })).toHaveAttribute('aria-pressed', 'true');
    expect(kept().sets).toBe('solid');
  });

  it('with no table open there is no selector: today\'s button stands, and the focus kept asks nothing of it', async () => {
    keepIs({ placement: null, tries: {}, focus: 'times-tables' });
    await drawScreen();
    expect(await screen.findByRole('button', { name: 'Times tables' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Math asks' })).toBeNull();
    expect(screen.queryByText(`${SET_RULES.size} questions`)).toBeNull();
    expect(await screen.findByText(/see what you know/i)).toBeInTheDocument();
  });
});

// mw-g2cslw4.115: the plain sitting's flow is given every family's fact store, as the aimed and set flows are
describe('MathsWorld: a plain sitting and a second family', () => {
  /** A made-up family on the graph's 'subtract-within-20': table t, row r is (t + r) − t = r, kept as '<t+r>m<t>'. */
  const TAKE: MathsFamily = {
    ...TIMES,
    id: 'take',
    sign: '−',
    code: 'm',
    tables: [1, 2],
    rows: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    order: [1, 2],
    commutes: false,
    fact: (table, row) => ({ left: table + row, right: table, answer: row }),
    hint: () => 'Count back.',
    nodeId: 'subtract-within-20',
  };
  // the world takes its families from the registry: the test-only one is in it while these tests run
  const registry = MATHS_FAMILIES as MathsFamily[];

  beforeEach(() => {
    localStorage.clear();
    registry.push(TAKE);
  });
  afterEach(() => void registry.splice(registry.indexOf(TAKE), 1));

  it('writes an answered fact of the second family to that family\'s store', async () => {
    const keep = storageKeep('kid');
    await placeAt({ store: storageGraphStore('kid'), keep }, TAKE.nodeId);
    await setOpenTables(keep, TAKE.order, TAKE);
    await act(async () => void render(<MathsWorld profileId="kid" forms={['type']} />));
    expect(await screen.findByText(/^\d+ − [12] = \?$/)).toBeInTheDocument();
    await tap('Not sure');
    const kept = JSON.parse(localStorage.getItem('sf-maths-facts.take:kid') ?? '{}') as { facts?: Record<string, unknown> };
    expect(Object.keys(kept.facts ?? {})).toEqual([expect.stringMatching(/^\d+m[12]$/)]);
  });
});
