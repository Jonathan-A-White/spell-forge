// Kestrel 19a (mw-79en7t.57), AC1: the maths flow runs the placement on first entry, then the frontier and the due reviews through
// @learn-kit/drill over the maths graph; an answer is checked locally against the item (no network), a right one counts toward solid
// by the node's own rule and a wrong one does not.
// Kestrel 19b (mw-79en7t.58), AC1: the hear, see and do forms of the maths drill each render an item; hear speaks the problem through
// voice-kit's speak in the language named; do takes the answer dragged (number tiles) or spoken (the Composer, typing off), and either
// is checked locally through the flow. Speech and the microphone are voice-kit's honest fakes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement, useEffect, useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { stop } from 'voice-kit/speech';
import { installSpeech, type SpeechFake } from 'voice-kit/testing/speech';
import { clips, installMic } from 'voice-kit/testing/mic';
import { actUntil } from '../support/act-until';
import { MemoryFreshStore, asked, isToConfirm, type FreshStore } from 'learn-kit/fresh';
import { DAY, memoryStore, validate, type GraphStore } from 'learn-kit/graph';
import { ALL_TABLES, checkAnswer, factOf, mathsGraph, mathsNode, problemKey, timesFact, wrongAnswerFor, type MathsItem, type MathsNode, type SetPool } from '../../src/learn/maths';
import { MathsWorld } from '../../src/worlds/maths/MathsWorld';
import { MATHS_FORM_IDS, askForms, formFor, openForm, spokenAnswer, type AskProps } from '../../src/worlds/maths/drill-forms';
import {
  createMathsFlow,
  focusOf,
  memoryKeep,
  placeAt,
  setFocus,
  setOpenTables,
  setPoolOf,
  setSetPool,
  setTiming,
  storageKeep,
  timingOn,
  triesSolid,
  type MathsFlow,
  type MathsKeep,
  type MathsQuestion,
} from '../../src/worlds/maths/maths-flow';
import { memoryFactStore, type FactStore } from '../../src/worlds/maths/fact-store';

const NOW = Date.UTC(2026, 9, 25, 9, 0, 0);
const levelOf = (id: string): number => (mathsGraph.byId.get(id) as MathsNode).level;
const nodeOf = (id: string): MathsNode => mathsGraph.byId.get(id) as MathsNode;

let store: GraphStore;
let keep: MathsKeep;
let fetchSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  store = memoryStore();
  keep = memoryKeep();
  fetchSpy = vi.fn();
  vi.stubGlobal('fetch', fetchSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function flowOver(over: Partial<Parameters<typeof createMathsFlow>[0]> = {}): MathsFlow {
  return createMathsFlow({ store, keep, now: () => NOW, seed: 7, ...over });
}

/** The right answer of a question, as the child would give it. */
const rightOf = (q: MathsQuestion): string => q.item.answer;

/** Plays the placement to its end with a child who knows every node of level `knows` or below. Returns the questions asked. */
async function placeChild(flow: MathsFlow, knows: number): Promise<MathsQuestion[]> {
  const asked: MathsQuestion[] = [];
  for (let q = await flow.question(); q && q.stage === 'placement'; q = await flow.question()) {
    asked.push(q);
    await flow.answer(levelOf(q.nodeId) <= knows ? rightOf(q) : wrongAnswerFor(q.item));
    expect(asked.length).toBeLessThan(40);
  }
  return asked;
}

describe('the placement, on first entry', () => {
  it('opens with a placement question about a node, with its problem and its hint but not asking for a network', async () => {
    const q = await flowOver().question();
    expect(q).not.toBeNull();
    expect(q!.stage).toBe('placement');
    expect(q!.item.problem).not.toBe('');
    expect(q!.nodeName).toBe(nodeOf(q!.nodeId).name);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('asks the same question until it is answered', async () => {
    const flow = flowOver();
    const first = await flow.question();
    expect((await flow.question())!.key).toBe(first!.key);
  });

  it('writes what the child passed as solid, and then moves on to the frontier', async () => {
    const flow = flowOver();
    const asked = await placeChild(flow, 1);
    expect(asked.length).toBeGreaterThan(0);

    const states = await store.entries();
    const solid = [...states].filter(([, s]) => s.level === 'solid').map(([id]) => id);
    expect(solid.length).toBeGreaterThan(0);
    expect(solid.every((id) => levelOf(id) <= 1)).toBe(true);
    // the placement is over: what follows is the frontier
    const next = await flow.question();
    expect(next!.stage).toBe('frontier');
    expect(states.get(next!.nodeId)?.level).not.toBe('solid');
    // and everything its node rests on is solid
    for (const need of nodeOf(next!.nodeId).needs) expect(states.get(need)?.level).toBe('solid');
  });

  it('a child who knows nothing is placed at the bottom: the frontier is a node that needs nothing', async () => {
    const flow = flowOver();
    await placeChild(flow, -1);
    const next = await flow.question();
    expect(next!.stage).toBe('frontier');
    expect(nodeOf(next!.nodeId).needs).toEqual([]);
    expect([...(await store.entries())].some(([, s]) => s.level === 'solid')).toBe(false);
  });

  it('is asked once: a flow made again over what was kept goes straight to the frontier', async () => {
    await placeChild(flowOver(), 1);
    const again = await flowOver().question();
    expect(again!.stage).toBe('frontier');
  });

  it('is picked up where it was left: a flow made again over a half-done placement asks the next question', async () => {
    const flow = flowOver();
    const first = await flow.question();
    await flow.answer(rightOf(first!));
    const again = await flowOver().question();
    expect(again!.stage).toBe('placement');
    expect(again!.key).not.toBe(first!.key);
  });

  it('does not ask what the store already holds solid', async () => {
    const solidAlready = mathsGraph.nodes.filter((n) => n.level === 0).map((n) => n.id);
    for (const id of solidAlready) await store.put(id, { level: 'solid', since: NOW, how: 'tested-out' });
    const asked = await placeChild(flowOver(), 99);
    expect(asked.some((q) => solidAlready.includes(q.nodeId))).toBe(false);
  });
});

describe('frontier drills, checked on the phone', () => {
  async function placedAtBottom(): Promise<MathsFlow> {
    const flow = flowOver();
    await placeChild(flow, -1);
    return flow;
  }

  it('a right answer is right by the item, whether it is a number word, a digit or a spelling the checker reads', async () => {
    const flow = await placedAtBottom();
    const q = (await flow.question())!;
    const result = await flow.answer(`  ${q.item.answer.toUpperCase()}  `);
    expect(result.right).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('a right answer counts toward solid: the node is solid once it has the right count of its rule, and not before', async () => {
    const flow = await placedAtBottom();
    const first = (await flow.question())!;
    const node = nodeOf(first.nodeId);
    let rights = 0;
    // answer the node's questions right as they come; other nodes' questions are answered wrong so they stay out of the way
    for (let i = 0; i < 80 && (await store.get(node.id))?.level !== 'solid'; i++) {
      const q = (await flow.question())!;
      if (q.nodeId === node.id) {
        const before = (await store.get(node.id))?.level;
        const result = await flow.answer(rightOf(q));
        rights += 1;
        expect(result.right).toBe(true);
        expect(result.counted).toBe(true);
        if (rights < node.solid.right) expect(before).not.toBe('solid');
        expect(result.solid).toBe(rights >= node.solid.right);
      } else {
        await flow.answer(wrongAnswerFor(q.item));
      }
    }
    expect(rights).toBe(node.solid.right);
    expect((await store.get(node.id))?.level).toBe('solid');
  });

  it('a wrong answer does not count: the node stays unsolid however many are given', async () => {
    const flow = await placedAtBottom();
    const first = (await flow.question())!;
    const node = nodeOf(first.nodeId);
    let seen = 0;
    for (let i = 0; i < 60; i++) {
      const q = (await flow.question())!;
      const result = await flow.answer(wrongAnswerFor(q.item));
      expect(result.right).toBe(false);
      expect(result.counted).toBe(false);
      expect(result.solid).toBe(false);
      if (q.nodeId === node.id) seen += 1;
    }
    expect(seen).toBeGreaterThan(0);
    expect((await store.get(node.id))?.level).not.toBe('solid');
    expect([...(await store.entries())].some(([, s]) => s.level === 'solid')).toBe(false);
  });

  it('a right answer given with a hint is not counted', async () => {
    const flow = await placedAtBottom();
    const q = (await flow.question())!;
    const result = await flow.answer(rightOf(q), { hinted: true });
    expect(result.right).toBe(true);
    expect(result.counted).toBe(false);
  });

  it('keeps the tries, so a flow made again goes on from them', async () => {
    const flow = await placedAtBottom();
    const q = (await flow.question())!;
    await flow.answer(rightOf(q));
    expect((await keep.load()).tries[q.nodeId]).toEqual([true]);
    const again = flowOver();
    await again.answer(wrongAnswerFor((await again.question())!.item));
    expect(Object.values((await keep.load()).tries).flat()).toContain(false);
  });

  it('never calls the network', async () => {
    const flow = await placedAtBottom();
    for (let i = 0; i < 6; i++) await flow.answer(rightOf((await flow.question())!));
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

// Kestrel 20a (mw-16yxp1k.1), AC2 and AC4: a node is proved on a problem he has not seen (learn-kit/fresh).
describe('proving on a fresh problem', () => {
  let fresh: FreshStore;

  beforeEach(() => {
    fresh = new MemoryFreshStore();
  });

  async function placedAtBottom(over: Partial<Parameters<typeof createMathsFlow>[0]> = {}): Promise<MathsFlow> {
    const flow = flowOver({ fresh, ...over });
    await placeChild(flow, -1);
    return flow;
  }

  /** Answers the questions of other nodes wrong, until one of `nodeId` comes. */
  async function questionOf(flow: MathsFlow, nodeId: string): Promise<MathsQuestion> {
    for (let i = 0; i < 40; i += 1) {
      const q = (await flow.question())!;
      if (q.nodeId === nodeId) return q;
      await flow.answer(wrongAnswerFor(q.item));
    }
    throw new Error(`no question of ${nodeId}`);
  }

  it('marks every problem asked under its node, the placement\'s too, by the problem as it is asked', async () => {
    const flow = flowOver({ fresh });
    const q = (await flow.question())!;
    expect(q.stage).toBe('placement');
    await flow.answer(rightOf(q));
    expect(await asked(fresh, q.nodeId)).toEqual([problemKey(q.item)]);
  });

  it('a miss, then a right on the problem again, marks the node to confirm and does not go solid or count', async () => {
    const flow = await placedAtBottom();
    const q1 = (await flow.question())!;
    const missed = await flow.answer(wrongAnswerFor(q1.item));
    expect(missed.verdict).toBe('missed');

    const again = (await flow.question())!;
    expect([again.nodeId, again.item.problem, again.repeat]).toEqual([q1.nodeId, q1.item.problem, true]);
    const result = await flow.answer(rightOf(again));
    expect(result.right).toBe(true);
    expect(result.verdict).toBe('to-confirm');
    expect(result.solid).toBe(false);
    expect(await isToConfirm(fresh, q1.nodeId)).toBe(true);
    expect((await keep.load()).tries[q1.nodeId]).toEqual([false]); // the seen right is no try
    expect((await store.get(q1.nodeId))?.review?.lapses).toBe(1); // and moved nothing on
  });

  it('the next ask is a different problem, and the node is solid only after a fresh right: not on the seen one, not before the rule is met', async () => {
    const flow = await placedAtBottom();
    const q1 = (await flow.question())!;
    const node = nodeOf(q1.nodeId);
    await flow.answer(wrongAnswerFor(q1.item));
    await flow.answer(rightOf((await flow.question())!)); // the repeat: to confirm
    const seen = new Set([problemKey(q1.item)]);

    let fresh_rights = 0;
    while (fresh_rights < node.solid.right) {
      const q = await questionOf(flow, node.id);
      expect(seen.has(problemKey(q.item))).toBe(false);
      seen.add(problemKey(q.item));
      const result = await flow.answer(rightOf(q));
      fresh_rights += 1;
      expect(result.verdict).toBe('known');
      expect(await isToConfirm(fresh, node.id)).toBe(false);
      // the miss is the first of the last `of` tries: the rule holds on the `right`th fresh right with the seen right never counted
      expect(result.solid).toBe(fresh_rights >= node.solid.right);
    }
    expect((await store.get(node.id))?.level).toBe('solid');
  });

  it('a fresh problem answered wrong while the node is to confirm returns it to its due reviews, and takes the mark off', async () => {
    const flow = await placedAtBottom();
    const q1 = (await flow.question())!;
    await flow.answer(wrongAnswerFor(q1.item));
    await flow.answer(rightOf((await flow.question())!));
    expect(await isToConfirm(fresh, q1.nodeId)).toBe(true);

    const q = await questionOf(flow, q1.nodeId);
    expect(q.item.problem).not.toBe(q1.item.problem);
    const result = await flow.answer(wrongAnswerFor(q.item));
    expect(result.verdict).toBe('missed');
    expect(result.solid).toBe(false);
    expect(await isToConfirm(fresh, q1.nodeId)).toBe(false);
    const row = (await store.get(q1.nodeId))!.review!;
    expect(row.lapses).toBe(2);
    expect(row.due).toBe(NOW + DAY);
    expect((await keep.load()).tries[q1.nodeId]).toEqual([false, false]);
  });

  it('a fresh right counts as ever when the node was never missed, and a right after a hint is no proof', async () => {
    const flow = await placedAtBottom();
    const q = (await flow.question())!;
    const hinted = await flow.answer(rightOf(q), { hinted: true });
    expect([hinted.right, hinted.counted, hinted.verdict]).toEqual([true, false, 'missed']);
    expect(await asked(fresh, q.nodeId)).toContain(problemKey(q.item));
    const next = await questionOf(flow, q.nodeId);
    expect((await flow.answer(rightOf(next))).verdict).toBe('known');
  });

  it('puts a missed problem once more, not a third time', async () => {
    const flow = await placedAtBottom();
    const q1 = (await flow.question())!;
    await flow.answer(wrongAnswerFor(q1.item));
    const again = (await flow.question())!;
    await flow.answer(wrongAnswerFor(again.item));
    const third = (await flow.question())!;
    expect(third.repeat).toBeUndefined();
    expect(third.item.problem === q1.item.problem && third.nodeId === q1.nodeId).toBe(false);
  });

  it('never asks a problem of a node twice while it has others he has not seen', async () => {
    const flow = await placedAtBottom();
    const first = (await flow.question())!;
    const problems = new Set<string>();
    for (let i = 0; i < 16; i += 1) {
      const q = await questionOf(flow, first.nodeId);
      expect(problems.has(problemKey(q.item))).toBe(false);
      problems.add(problemKey(q.item));
      await flow.answer(rightOf(q));
      if ((await store.get(first.nodeId))?.level === 'solid') break;
    }
    expect(problems.size).toBeGreaterThanOrEqual(nodeOf(first.nodeId).solid.right);
  });

  it('starts a node\'s ledger over when its generator has no problem left that he has not seen, so it can still be proved', async () => {
    const tiny = mathsNode({ id: 'tiny', band: 'preK', name: 'Tiny', item: (i) => [`What is ${i % 3} + 1?`, String((i % 3) + 1), 'Count on.'], solid: { right: 3, of: 4 } });
    const flow = flowOver({ fresh, graph: validate([tiny]) as never });
    for (let q = await flow.question(); q && q.stage === 'placement'; q = await flow.question()) await flow.answer(wrongAnswerFor(q.item));
    const seen: string[] = [];
    for (let i = 0; i < 12 && (await store.get('tiny'))?.level !== 'solid'; i += 1) {
      const q = (await flow.question())!;
      seen.push(q.item.problem);
      await flow.answer(rightOf(q));
    }
    expect((await store.get('tiny'))?.level).toBe('solid');
    expect(new Set(seen).size).toBe(3);
    expect(seen.length).toBeGreaterThan(3);
  });
});

describe('the second asking a flow leaves owed (mw-g2cslw4.39)', () => {
  /** A child placed at the times tables with ×4 open: a plain sitting asks ×4 facts. */
  const atFours = async () => {
    await placeAt({ store, keep, now: () => NOW }, 'times-tables');
    await setOpenTables(keep, [4]);
  };
  const missOne = async (flow: MathsFlow): Promise<MathsQuestion> => {
    const q = (await flow.question())!;
    await flow.answer(wrongAnswerFor(q.item));
    return q;
  };

  it('a flow made again asks it first, and counts nothing for it even when the seen ledger no longer holds it', async () => {
    await atFours();
    const missed = await missOne(flowOver());
    const tries = (await keep.load()).tableTries;
    const next = flowOver({ seed: 99 });
    const again = (await next.question())!;
    expect([again.nodeId, again.item.problem, again.repeat]).toEqual([missed.nodeId, missed.item.problem, true]);
    await next.answer(rightOf(again));
    expect((await keep.load()).tableTries).toEqual(tries);
    expect((await keep.load()).again).toBeUndefined();
  });

  it('a second asking answered wrong is not owed a third time', async () => {
    await atFours();
    await missOne(flowOver());
    await missOne(flowOver());
    expect((await keep.load()).again).toBeUndefined();
  });

  it('a miss in the aimed round, left there, is asked first in the plain sitting', async () => {
    await atFours();
    const missed = await missOne(flowOver({ aim: { table: 4 } }));
    const again = (await flowOver().question())!;
    expect([again.item.problem, again.repeat]).toEqual([missed.item.problem, true]);
  });

  it('a miss that ends the aimed round is not owed', async () => {
    await atFours();
    const flow = flowOver({ aim: { table: 4 } });
    await missOne(flow);
    expect((await keep.load()).again).toBeDefined();
    await flow.answer(rightOf((await flow.question())!)); // the second asking
    await missOne(flow); // two misses of five: four right of five cannot be reached
    expect(await flow.question()).toBeNull();
    expect((await keep.load()).again).toBeUndefined();
  });

  it('a set ends when it is left: its miss is not owed', async () => {
    await atFours();
    await missOne(flowOver({ aim: { set: 'solid+frontier' } }));
    expect((await keep.load()).again).toBeUndefined();
  });

  it('a table a grown-up has closed since is not asked', async () => {
    await atFours();
    await missOne(flowOver());
    await setOpenTables(keep, [2]);
    const q = (await flowOver().question())!;
    expect([q.item.table, q.repeat]).toEqual([2, undefined]);
  });
});

describe('due reviews', () => {
  it('comes back to a solid node when its review falls due', async () => {
    const flow = flowOver();
    await placeChild(flow, 1);
    const solid = [...(await store.entries())].filter(([, s]) => s.level === 'solid');
    expect(solid.length).toBeGreaterThan(0);

    const later = createMathsFlow({ store, keep, seed: 7, now: () => NOW + 31 * DAY });
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const q = (await later.question())!;
      seen.add(q.stage);
      await later.answer(rightOf(q));
    }
    expect(seen.has('due')).toBe(true);
  });
});

describe('triesSolid', () => {
  const rule = { right: 3, of: 4 };
  it('is solid when the last tries hold the rule', () => {
    expect(triesSolid([true, true, true], rule)).toBe(true);
    expect(triesSolid([false, true, true, true], rule)).toBe(true);
  });
  it('is not solid on too few rights, or too few tries', () => {
    expect(triesSolid([true, true], rule)).toBe(false);
    expect(triesSolid([true, false, false, true], rule)).toBe(false);
    expect(triesSolid([], rule)).toBe(false);
  });
  it('looks only at the last `of` tries', () => {
    expect(triesSolid([true, true, true, false, false, true], rule)).toBe(false);
  });
});

// ─── Kestrel 19b: hear, see and do ────────────────────────

const ITEM: MathsItem = { problem: 'What is 7 plus 5?', answer: '12', hint: 'Count on from the bigger one.' };

/** A form with the answer kept as the world keeps it: `value` is the answer so far. */
function Harness(props: { form: string; item?: MathsItem; language?: string; onSpoken?: (said: string) => void; onValue?: (value: string) => void }) {
  const [value, setValue] = useState('');
  const { onValue } = props;
  useEffect(() => onValue?.(value), [onValue, value]);
  const ask: AskProps = {
    item: props.item ?? ITEM,
    language: props.language ?? 'en',
    value,
    onChange: setValue,
    onSpoken: props.onSpoken ?? (() => undefined),
  };
  return openForm(props.form as (typeof MATHS_FORM_IDS)[number], ask);
}
const show = (form: string, rest: Omit<Parameters<typeof Harness>[0], 'form'> = {}) => render(createElement(Harness, { form, ...rest }));

describe('the hear, see and do forms', () => {
  let speech: SpeechFake;
  let mic: ReturnType<typeof installMic>;

  beforeEach(async () => {
    speech = installSpeech(window, { msPerWord: 1, baseMs: 1, voicesDelayMs: 1 });
    mic = installMic(window, { clip: { ...clips.english, transcript: 'twelve' }, grantMs: 1, openMs: 1, silenceMs: 1 });
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  afterEach(() => {
    cleanup();
    act(() => stop());
    mic.uninstall();
    speech.uninstall();
    vi.restoreAllMocks();
  });

  it('registers the four forms for the kit, the type box beside the three new ones', () => {
    expect([...MATHS_FORM_IDS]).toEqual(['type', 'hear', 'see', 'do']);
    for (const id of MATHS_FORM_IDS) expect(askForms.get(id).id).toBe(id);
  });

  it('hear: draws the problem and a box, and speaks the problem in the language named', async () => {
    show('hear', { language: 'es' });
    expect(screen.getByText(ITEM.problem)).toBeInTheDocument();
    expect(screen.getByLabelText('Your answer')).toBeInTheDocument();
    await actUntil(() => expect(speech.log.length).toBeGreaterThan(0));
    expect(speech.log[0].text).toBe(ITEM.problem);
    expect(speech.log[0].lang).toBe('es-ES');
  });

  it('hear: says it again on a tap', async () => {
    show('hear');
    await actUntil(() => expect(speech.log).toHaveLength(1));
    await actUntil(() => expect(speech.log[0].outcome).toBe('ended'));
    fireEvent.click(screen.getByRole('button', { name: 'Hear it again' }));
    await actUntil(() => expect(speech.log).toHaveLength(2));
    expect(speech.log[1].lang).toBe('en-US');
  });

  it('see: draws the problem as a picture under the one scroll box, with a box for the answer', () => {
    const { container } = show('see');
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute('role')).toBe('img');
    expect(svg!.getAttribute('aria-label')).toBe(ITEM.problem);
    expect(screen.getByText(ITEM.problem)).toBeInTheDocument();
    expect(svg!.getAttribute('viewBox')).toMatch(/^0 0 \d+ \d+$/);
    // no box of its own to scroll: a fixed pixel size or overflow would fight the Shell's one scroll box
    expect(svg!.getAttribute('width')).toBeNull();
    expect(container.querySelector('[style*="overflow"]')).toBeNull();
    expect(screen.getByLabelText('Your answer')).toBeInTheDocument();
  });

  it('see: breaks a long problem into lines of the picture, and speaks nothing', () => {
    const long = { ...ITEM, problem: 'A baker puts 24 buns on trays, 6 on each tray. How many trays does the baker fill?' };
    const { container } = show('see', { item: long });
    expect(container.querySelectorAll('svg text').length).toBeGreaterThan(1);
    expect(container.querySelector('svg')!.getAttribute('aria-label')).toBe(long.problem);
    expect(speech.log).toEqual([]);
  });

  it('type: is the box it always was, with the problem as text', () => {
    show('type');
    expect(screen.getByText(ITEM.problem)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '12' } });
    expect((screen.getByLabelText('Your answer') as HTMLInputElement).value).toBe('12');
  });

  it('do: draws the problem, number tiles and a hold-to-talk bar, and no keyboard', async () => {
    show('do');
    expect(screen.getByText(ITEM.problem)).toBeInTheDocument();
    for (const symbol of '0123456789') expect(screen.getByRole('button', { name: symbol })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Hold to say it' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(speech.log).toEqual([]);
  });

  it('do: takes a dragged answer, tile after tile into the answer, and the phone checks it', () => {
    const seen = { value: '' };
    show('do', { onValue: (v) => { seen.value = v; } });
    const zone = screen.getByTestId('answer-zone');
    const elementFromPoint = vi.fn(() => zone);
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: elementFromPoint });
    for (const symbol of ['1', '2']) {
      const tile = screen.getByRole('button', { name: symbol });
      fireEvent.pointerDown(tile, { pointerId: 1, clientX: 10, clientY: 300 });
      fireEvent.pointerMove(tile, { pointerId: 1, clientX: 60, clientY: 40 });
      fireEvent.pointerUp(tile, { pointerId: 1, clientX: 60, clientY: 40 });
    }
    expect(seen.value).toBe('12');
    expect(zone.textContent).toContain('12');
    expect(checkAnswer(ITEM, seen.value)).toBe(true);
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it('do: a drag let go outside the answer places nothing, and a tap places the tile', () => {
    const seen = { value: '' };
    show('do', { onValue: (v) => { seen.value = v; } });
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => document.body });
    const tile = screen.getByRole('button', { name: '7' });
    fireEvent.pointerDown(tile, { pointerId: 1, clientX: 10, clientY: 300 });
    fireEvent.pointerUp(tile, { pointerId: 1, clientX: 200, clientY: 500 });
    expect(seen.value).toBe('');
    fireEvent.click(tile);
    expect(seen.value).toBe('7');
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it('do: takes the last tile back, and all of them', () => {
    const seen = { value: '' };
    show('do', { onValue: (v) => { seen.value = v; } });
    for (const symbol of ['3', '/', '4']) fireEvent.click(screen.getByRole('button', { name: symbol }));
    expect(seen.value).toBe('3/4');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(seen.value).toBe('3/');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(seen.value).toBe('');
  });

  it('do: takes a spoken answer by holding the bar, and the phone checks it', { timeout: 20000 }, async () => {
    const said: string[] = [];
    show('do', { onSpoken: (s) => said.push(s) });
    const bar = await screen.findByRole('button', { name: 'Hold to say it' });
    await actUntil(() => expect(screen.getByTestId('live-transcript').textContent).toBe('twelve'), () => fireEvent.pointerDown(bar, { pointerId: 1 }));
    await act(async () => {
      fireEvent.pointerUp(bar, { pointerId: 1 });
    });
    await actUntil(() => expect(said).toEqual(['twelve']));
    expect(checkAnswer(ITEM, said[0])).toBe(true);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('reads what is said as an answer: digits for number words round a point, a slash for over, no full stop', () => {
    expect(spokenAnswer('Twelve.')).toBe('twelve');
    expect(spokenAnswer(' 3 over 4 ')).toBe('3/4');
    expect(spokenAnswer('zero point three')).toBe('0.3');
    expect(spokenAnswer('2 to 3')).toBe('2 to 3');
  });

  it('chooses a form for a question the same way every time, and the tiles only for an answer made of them', () => {
    const q = { key: 'n:3', item: ITEM };
    expect(formFor(q)).toBe(formFor(q));
    const word: MathsItem = { problem: 'Which shape has three sides?', answer: 'triangle', hint: 'Count the corners.' };
    const picked = new Set<string>();
    for (let i = 0; i < 60; i++) picked.add(formFor({ key: `n:${i}`, item: word }));
    expect(picked.has('do')).toBe(false);
    expect(picked.size).toBe(3);
    const numbers = new Set<string>();
    for (let i = 0; i < 60; i++) numbers.add(formFor({ key: `n:${i}`, item: ITEM }));
    expect([...numbers].sort()).toEqual(['do', 'hear', 'see', 'type']);
    expect(formFor(q, ['type'])).toBe('type');
  });

  it('checks a dragged answer through the flow on the phone, with no call out', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const flow = flowOver();
    const q = (await flow.question())!;
    const seen = { value: '' };
    show('do', { item: q.item, onValue: (v) => { seen.value = v; } });
    for (const ch of q.item.answer) {
      const name = ch;
      if (/^[0-9./:-]$/.test(name)) fireEvent.click(screen.getByRole('button', { name }));
    }
    const answered = await flow.answer(seen.value);
    expect(answered.right).toBe(checkAnswer(q.item, q.item.answer));
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  describe('in the Maths world', () => {
    const question: MathsQuestion = { key: 'n:1', stage: 'frontier', nodeId: 'x', nodeName: 'Adding', form: 'type', item: ITEM };
    function stubFlow() {
      const given: string[] = [];
      const flow: MathsFlow = {
        question: async () => question,
        answer: async (said) => {
          given.push(said);
          return { right: checkAnswer(ITEM, said), counted: true, nodeId: 'x', stage: 'frontier', solid: false, placementOver: false };
        },
      };
      return { flow, given };
    }

    it('puts the question in the form it is given, and a spoken answer is checked at once', { timeout: 20000 }, async () => {
      const { flow, given } = stubFlow();
      await act(async () => void render(createElement(MathsWorld, { flow, forms: ['do'] })));
      const bar = await screen.findByRole('button', { name: 'Hold to say it' });
      expect(screen.queryByRole('textbox')).toBeNull();
      await actUntil(() => expect(screen.getByTestId('live-transcript').textContent).toBe('twelve'), () => fireEvent.pointerDown(bar, { pointerId: 1 }));
      await act(async () => {
        fireEvent.pointerUp(bar, { pointerId: 1 });
      });
      await actUntil(() => expect(given).toEqual(['twelve']));
      expect(await screen.findByText(/Right/)).toBeInTheDocument();
    });

    it('checks tiles placed and then Check, and speaks the problem in the world\'s language for hear', async () => {
      const { flow, given } = stubFlow();
      const view = await act(async () => render(createElement(MathsWorld, { flow, forms: ['do'], language: 'es' })));
      for (const symbol of ['1', '2']) fireEvent.click(screen.getByRole('button', { name: symbol }));
      await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Check' })));
      expect(given).toEqual(['12']);
      expect(await screen.findByText(/Right/)).toBeInTheDocument();
      view.unmount();

      const again = stubFlow();
      await act(async () => void render(createElement(MathsWorld, { flow: again.flow, forms: ['hear'], language: 'es' })));
      await actUntil(() => expect(speech.log.at(-1)?.lang).toBe('es-ES'));
      expect(speech.log.at(-1)?.text).toBe(ITEM.problem);
    });
  });
});

// mw-g2cslw4.41, AC2: every graded times fact that carries a table writes its row's mark in the keep (MathsKept.tablePath), inside the flow's own save: wrong is missed,
// right with no hint on a first asking is known, right after a hint or on the second asking is nearly. The mark is about the fact, so it does not wait on the try counting.
describe('Math writes the marks of the times table rows', () => {
  const rowOf = (q: MathsQuestion): number => {
    const [a, b] = factOf(q.item.problem) as [number, number];
    return a === q.item.table ? b : a;
  };
  const marksOf = async (table: number): Promise<Record<string, string>> => (await keep.load()).tablePath?.[String(table)]?.rows ?? {};

  /** A flow over a child with only ×4 open, whose next times question asks `row`. Seeds differ in the order the facts come, so one is found that puts the row first. */
  async function flowAskingRow(row: number): Promise<{ flow: MathsFlow; question: MathsQuestion }> {
    for (let seed = 0; seed < 80; seed += 1) {
      store = memoryStore();
      keep = memoryKeep();
      await placeAt({ store, keep, now: () => NOW }, 'times-tables');
      await setOpenTables(keep, [4]);
      const flow = flowOver({ seed });
      const question = await flow.question();
      if (question && question.nodeId === 'times-tables' && question.item.table === 4 && rowOf(question) === row) return { flow, question };
    }
    throw new Error(`no seed asks row ${row} of ×4 first`);
  }

  it('a right 3 × 4 asked of ×4 with no hint marks row 3 of ×4 known', async () => {
    const { flow, question } = await flowAskingRow(3);
    await flow.answer(question.item.answer);
    expect(await marksOf(4)).toEqual({ '3': 'known' });
  });

  it('a wrong one marks it missed, and says nothing of the other rows', async () => {
    const { flow, question } = await flowAskingRow(3);
    await flow.answer(wrongAnswerFor(question.item));
    expect(await marksOf(4)).toEqual({ '3': 'missed' });
  });

  it('a right after a hint marks it nearly', async () => {
    const { flow, question } = await flowAskingRow(3);
    await flow.answer(question.item.answer, { hinted: true });
    expect(await marksOf(4)).toEqual({ '3': 'nearly' });
  });

  it('the second asking of a missed fact, answered right, marks it nearly and not known', async () => {
    const { flow, question } = await flowAskingRow(3);
    await flow.answer(wrongAnswerFor(question.item));
    const again = (await flow.question()) as MathsQuestion;
    expect(again.repeat).toBe(true);
    expect(rowOf(again)).toBe(3);
    await flow.answer(again.item.answer);
    expect(await marksOf(4)).toEqual({ '3': 'nearly' });
  });

  it('a known row stays known after a hinted right', async () => {
    const { flow, question } = await flowAskingRow(3);
    await flow.answer(question.item.answer);
    expect(await marksOf(4)).toEqual({ '3': 'known' });
    // go on, with hints so that nothing counts and the table cannot go solid, until row 3 of ×4 comes round once more (the other order of the fact)
    let again: MathsQuestion | null = null;
    for (let i = 0; i < 60 && !again; i += 1) {
      const q = (await flow.question()) as MathsQuestion;
      if (q.nodeId === 'times-tables' && q.item.table === 4 && rowOf(q) === 3) again = q;
      else await flow.answer(q.item.answer, { hinted: true });
    }
    expect(again).not.toBeNull();
    await flow.answer(again!.item.answer, { hinted: true });
    expect((await marksOf(4))['3']).toBe('known');
  });

  it('the flow\'s later saves keep the marks it wrote (the flow holds its own copy of the keep)', async () => {
    const { flow, question } = await flowAskingRow(3);
    await flow.answer(question.item.answer);
    for (let i = 0; i < 4; i += 1) await flow.answer(((await flow.question()) as MathsQuestion).item.answer, { hinted: true });
    expect((await marksOf(4))['3']).toBe('known');
  });

  it('a question that carries no table writes no mark', async () => {
    await placeAt({ store, keep, now: () => NOW }, 'divide-equal-groups');
    const flow = flowOver();
    for (let i = 0; i < 12; i += 1) {
      const q = (await flow.question()) as MathsQuestion;
      expect(q.item.table).toBeUndefined();
      await flow.answer(i % 2 === 0 ? q.item.answer : wrongAnswerFor(q.item));
    }
    expect((await keep.load()).tablePath).toBeUndefined();
  });
});

// mw-g2cslw4.42 (docs/times-tables-path.md, Story 3): a Math round aimed at one table. No placement, the one node, the one table open for the maker, the counting of
// answerDrill untouched; question() is null when the round is over; the answer carries the table's own state; round() says what the round is.
describe('a Math round aimed at one table', () => {
  const TT = 'times-tables';
  /** The graph with the times tables' rule changed to `right` of `of`, for a test of a rule other than 4 of 5. */
  const graphWithRule = (right: number, of: number) => validate([{ ...nodeOf(TT), needs: [], solid: { right, of } }]) as never;
  /** The table's problems that no other table shares are not needed here: every problem of ×n is timesFact(n, k) for k below 26. */
  const problemsOf = (table: number): string[] => [...new Set(Array.from({ length: 26 }, (_, k) => problemKey(timesFact(table, k))))];

  /**
   * A child with only `open` tables open, and a flow aimed at `table`. An aimed round needs no placement, so the keep's is left null; a sitting with no aim (`table` undefined)
   * is first placed at the times tables, or it would run the placement test.
   */
  async function aimedFlow(table: number | undefined, over: Partial<Parameters<typeof createMathsFlow>[0]> = {}, open: number[] = [4]): Promise<MathsFlow> {
    if (table === undefined) await placeAt({ store, keep, now: () => NOW }, TT);
    await setOpenTables(keep, open);
    return flowOver({ ...(table === undefined ? {} : { aim: { table } }), ...over });
  }

  /** Answers every question of the round the way `plan` says ('right', 'wrong' or 'hinted' for a right after a hint). Returns what was asked and what came back. */
  async function play(flow: MathsFlow, plan: readonly ('right' | 'wrong' | 'hinted')[]): Promise<{ questions: MathsQuestion[]; answers: Awaited<ReturnType<MathsFlow['answer']>>[] }> {
    const questions: MathsQuestion[] = [];
    const answers: Awaited<ReturnType<MathsFlow['answer']>>[] = [];
    for (const how of plan) {
      const q = await flow.question();
      if (!q) break;
      questions.push(q);
      answers.push(await flow.answer(how === 'wrong' ? wrongAnswerFor(q.item) : q.item.answer, { hinted: how === 'hinted' }));
    }
    return { questions, answers };
  }

  it('asks only facts of ×4, no placement question, and leaves a null placement null', async () => {
    const flow = await aimedFlow(4);
    const { questions } = await play(flow, ['right', 'wrong', 'right', 'right', 'right', 'right']);
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.stage).not.toBe('placement');
      expect(q.nodeId).toBe(TT);
      expect(q.item.table).toBe(4);
      expect(factOf(q.item.problem)!.includes(4)).toBe(true);
    }
    expect((await keep.load()).placement).toBeNull();
  });

  it('four counted rights make ×4 solid: the answer says so with 0 to go, and names the table that opened', async () => {
    const flow = await aimedFlow(4);
    const { answers } = await play(flow, ['right', 'right', 'right', 'right']);
    expect(answers.map((a) => a.toGo)).toEqual([3, 2, 1, 0]);
    expect(answers.map((a) => a.tableSolid)).toEqual([false, false, false, true]);
    expect(answers[0].table).toBe(4);
    expect(answers[0].opened).toBeUndefined();
    expect(answers[3].opened).toBe(1); // the next table in the school order that is not open: only ×4 was open, so ×1
    expect((await keep.load()).tables).toContain(answers[3].opened);
  });

  it('a right after a hint does not count', async () => {
    const flow = await aimedFlow(4);
    const { answers } = await play(flow, ['hinted']);
    expect(answers[0].right).toBe(true);
    expect(answers[0].counted).toBe(false);
    expect(answers[0].toGo).toBe(4);
    expect((await keep.load()).tableTries!['4']).toEqual([false]);
  });

  it('the round is over after five first askings (a miss put once more is not one of them), and then asks nothing', async () => {
    const flow = await aimedFlow(4);
    // right, a hinted right, right, right, then a miss: five first askings and short of solid; the miss's second asking is not asked, the round is over
    const { questions } = await play(flow, ['right', 'hinted', 'right', 'right', 'wrong', 'right', 'right']);
    expect(questions.length).toBe(5);
    expect(await flow.question()).toBeNull();
    expect(await flow.round!()).toMatchObject({ table: 4, asked: 5 });
  });

  it('a miss is put once more, and that second asking is not one of the five', async () => {
    const flow = await aimedFlow(4);
    const first = await play(flow, ['right', 'wrong']);
    const again = (await flow.question())!;
    expect(again.repeat).toBe(true);
    expect(problemKey(again.item)).toBe(problemKey(first.questions[1].item));
    await flow.answer(again.item.answer);
    expect((await flow.round!())!.asked).toBe(2);
    expect(await flow.question()).not.toBeNull();
  });

  it('is over at solid, before the five are asked', async () => {
    const flow = await aimedFlow(4);
    await play(flow, ['right', 'right', 'right', 'right']);
    expect(await flow.question()).toBeNull();
    expect((await flow.round!())!.asked).toBe(4);
  });

  it('is over at the miss that puts solid out of reach', async () => {
    const flow = await aimedFlow(4);
    // one miss leaves four askings, and four rights are still needed: not out of reach. A second miss leaves three, and four are needed.
    await play(flow, ['wrong']);
    const again = (await flow.question())!;
    await flow.answer(again.item.answer); // the second asking
    expect(await flow.question()).not.toBeNull();
    await play(flow, ['wrong']);
    expect(await flow.question()).toBeNull();
    expect((await flow.round!())).toMatchObject({ asked: 2, toGo: 4 });
  });

  it('with a rule of 3 of 4 the round is four askings long and round() gives 3 and 4', async () => {
    const flow = await aimedFlow(4, { graph: graphWithRule(3, 4) });
    expect(await flow.round!()).toMatchObject({ table: 4, right: 3, of: 4, toGo: 3, asked: 0 });
    const { questions, answers } = await play(flow, ['right', 'hinted', 'right', 'wrong', 'right']);
    expect(questions.length).toBe(4);
    expect(answers[3].toGo).toBe(2);
    expect(await flow.question()).toBeNull();
    // and it is solid at three counted rights
    store = memoryStore();
    keep = memoryKeep();
    const flow2 = await aimedFlow(4, { graph: graphWithRule(3, 4) });
    const second = await play(flow2, ['right', 'right', 'right']);
    expect(second.answers[2]).toMatchObject({ toGo: 0, tableSolid: true });
    expect(await flow2.question()).toBeNull();
  });

  it('round() before any answer says the rule\'s two numbers and five steps to go from nothing', async () => {
    const flow = await aimedFlow(4);
    expect(await flow.round!()).toEqual({ table: 4, right: 4, of: 5, toGo: 4, asked: 0 });
  });

  it('an aim at a table that is not open asks nothing, and writes nothing', async () => {
    const flow = await aimedFlow(7);
    expect(await flow.question()).toBeNull();
    expect((await keep.load()).tableTries).toBeUndefined();
  });

  it('a flow with no aim has no round', async () => {
    const flow = await aimedFlow(undefined);
    expect(await flow.round!()).toBeNull();
  });

  it('the keep\'s tries and tableTries after an aimed round equal those after the same answers in a sitting with no aim', async () => {
    const plans = [
      ['right', 'wrong', 'right', 'right', 'right', 'right'], // a miss, its second asking, then four rights
      ['hinted', 'right', 'right', 'right', 'right'], // a right after a hint counts for nothing
    ] as const;
    for (const plan of plans) {
      store = memoryStore();
      keep = memoryKeep();
      const aimed = await aimedFlow(4);
      const aimedPlay = await play(aimed, plan);
      const afterAimed = await keep.load();
      expect(aimedPlay.questions.length).toBe(plan.length);

      store = memoryStore();
      keep = memoryKeep();
      const plain = await aimedFlow(undefined);
      // a sitting plans other nodes too: the same plan goes to the times tables' questions, and any other is answered after a hint, which writes nothing of the table's
      for (let step = 0, guard = 0; step < plan.length && guard < 40; guard += 1) {
        const q = (await plain.question())!;
        if (q.nodeId !== TT) {
          await plain.answer(q.item.answer, { hinted: true });
          continue;
        }
        expect(q.item.table).toBe(4);
        const how = plan[step];
        await plain.answer(how === 'wrong' ? wrongAnswerFor(q.item) : q.item.answer, { hinted: how === 'hinted' });
        step += 1;
      }
      const afterPlain = await keep.load();
      expect(afterAimed.tries[TT]).toEqual(afterPlain.tries[TT]); // the sitting's other nodes have tries of their own
      expect(afterAimed.tableTries).toEqual(afterPlain.tableTries);
      expect(afterAimed.tables).toEqual(afterPlain.tables);
    }
  });

  it('with all but two of ×4\'s problems already in the seen ledger, four rights in an aimed round still make ×4 solid, and a problem of ×7 stays in the ledger', async () => {
    const ledger = new MemoryFreshStore();
    const fours = problemsOf(4);
    const sevens = problemsOf(7).filter((p) => !fours.includes(p));
    await ledger.putAsked(TT, [...fours.slice(0, fours.length - 2), sevens[0]]);
    const flow = await aimedFlow(4, { fresh: ledger });
    const { answers } = await play(flow, ['right', 'right', 'right', 'right']);
    expect(answers.map((a) => a.verdict)).toEqual(['known', 'known', 'known', 'known']);
    expect(answers[3]).toMatchObject({ tableSolid: true, toGo: 0 });
    expect(await ledger.getAsked(TT)).toContain(sevens[0]);
  });

  it('does not reset the ledger when the table has as many fresh problems as the round needs', async () => {
    const ledger = new MemoryFreshStore();
    const fours = problemsOf(4);
    await ledger.putAsked(TT, fours.slice(0, 3));
    const flow = await aimedFlow(4, { fresh: ledger });
    const q = (await flow.question())!;
    expect(fours.slice(0, 3)).not.toContain(problemKey(q.item));
    expect(await ledger.getAsked(TT)).toEqual(expect.arrayContaining(fours.slice(0, 3)));
  });

  it('every table of ×0 to ×12 can be aimed at', async () => {
    for (const table of ALL_TABLES) {
      store = memoryStore();
      keep = memoryKeep();
      const flow = await aimedFlow(table, {}, [table]);
      const q = await flow.question();
      expect(q?.item.table).toBe(table);
    }
  });
});

// mw-g2cslw4.66 (docs/times-tables-path.md, Part 2, Story 15): Math writes what each graded times fact shows, into the fact store, beside the row's mark.
describe('Math writes the facts', () => {
  const asRow = (q: MathsQuestion): number => {
    const [a, b] = factOf(q.item.problem) as [number, number];
    return a === q.item.table ? b : a;
  };
  let facts: FactStore;
  beforeEach(() => {
    facts = memoryFactStore();
  });

  /** A flow over a child with only ×4 open, whose next times question asks 3 × 4 (either way round, as `order` says: the problem's first factor). */
  async function flowAskingThreeFour(): Promise<{ flow: MathsFlow; question: MathsQuestion }> {
    for (let seed = 0; seed < 200; seed += 1) {
      store = memoryStore();
      keep = memoryKeep();
      facts = memoryFactStore();
      await placeAt({ store, keep, now: () => NOW }, 'times-tables');
      await setOpenTables(keep, [4]);
      const flow = flowOver({ seed, facts });
      const question = await flow.question();
      if (question && question.nodeId === 'times-tables' && question.item.table === 4 && asRow(question) === 3) return { flow, question };
    }
    throw new Error('no seed asks 3 x 4 of the 4 table first');
  }
  const record = async (key: string) => (await facts.load()).facts[key];

  it('a right 3 × 4 with no hint gives 3x4 a last of one right and a review', async () => {
    const { flow, question } = await flowAskingThreeFour();
    await flow.answer(question.item.answer);
    const known = await record('3x4');
    expect(known?.last).toEqual([true]);
    expect(known?.review).toBeDefined();
    expect(Object.keys((await facts.load()).facts)).toEqual(['3x4']);
  });

  it('a right 4 × 3 writes the same fact', async () => {
    // both orders of the fact are asked of the 4 table: find one asked as '4 × 3' and one as '3 × 4'
    const seen = new Set<string>();
    for (let seed = 0; seed < 200 && seen.size < 2; seed += 1) {
      store = memoryStore();
      keep = memoryKeep();
      facts = memoryFactStore();
      await placeAt({ store, keep, now: () => NOW }, 'times-tables');
      await setOpenTables(keep, [4]);
      const flow = flowOver({ seed, facts });
      const q = (await flow.question()) as MathsQuestion;
      if (q.item.table !== 4 || asRow(q) !== 3) continue;
      const first = (factOf(q.item.problem) as [number, number])[0];
      seen.add(String(first));
      await flow.answer(q.item.answer);
      expect((await record('3x4'))?.last).toEqual([true]);
    }
    expect([...seen].sort()).toEqual(['3', '4']);
  });

  it('a miss gives it a miss and a review due the next day', async () => {
    const { flow, question } = await flowAskingThreeFour();
    await flow.answer(wrongAnswerFor(question.item));
    const known = await record('3x4');
    expect(known?.last).toEqual([false]);
    expect(known?.review.due).toBe(NOW + DAY);
  });

  it('a right after a hint writes nothing', async () => {
    const { flow, question } = await flowAskingThreeFour();
    await flow.answer(question.item.answer, { hinted: true });
    expect(await facts.load()).toEqual({ facts: {}, times: {} });
  });

  it('a right on the second asking leaves the record as the miss made it', async () => {
    const { flow, question } = await flowAskingThreeFour();
    await flow.answer(wrongAnswerFor(question.item));
    const afterMiss = await record('3x4');
    const again = (await flow.question()) as MathsQuestion;
    expect(again.repeat).toBe(true);
    await flow.answer(again.item.answer);
    expect(await record('3x4')).toEqual(afterMiss);
  });

  it('a question that is not a times fact writes nothing', async () => {
    await placeAt({ store, keep, now: () => NOW }, 'divide-equal-groups');
    const flow = flowOver({ facts });
    for (let i = 0; i < 8; i += 1) {
      const q = (await flow.question()) as MathsQuestion;
      await flow.answer(i % 2 === 0 ? q.item.answer : wrongAnswerFor(q.item));
    }
    expect(await facts.load()).toEqual({ facts: {}, times: {} });
  });

  it('a flow given no store keeps its own, and the keep does not carry the facts', async () => {
    const { flow, question } = await flowAskingThreeFour();
    await flow.answer(question.item.answer);
    expect(JSON.stringify(await keep.load())).not.toContain('3x4');
    const lone = flowOver();
    await expect(lone.question()).resolves.not.toBeUndefined();
  });

  it('two flows over one store do not undo each other\'s writes', async () => {
    // both flows load before either answers, as two screens' flows would
    const one = await flowAskingThreeFour();
    const sharedFacts = facts;
    const otherKeep = memoryKeep();
    const otherStore = memoryStore();
    await placeAt({ store: otherStore, keep: otherKeep, now: () => NOW }, 'times-tables');
    await setOpenTables(otherKeep, [7]);
    let other: { flow: MathsFlow; question: MathsQuestion } | undefined;
    for (let seed = 0; seed < 200 && !other; seed += 1) {
      const flow = createMathsFlow({ store: otherStore, keep: memoryKeep(await otherKeep.load()), now: () => NOW, seed, facts: sharedFacts });
      const question = await flow.question();
      if (question && question.item.table === 7 && factKeyOf(question) !== '3x4') other = { flow, question };
    }
    expect(other).toBeDefined();
    await one.flow.answer(one.question.item.answer);
    await other!.flow.answer(other!.question.item.answer);
    await one.flow.answer(((await one.flow.question()) as MathsQuestion).item.answer);
    const written = (await sharedFacts.load()).facts;
    expect(written['3x4']).toBeDefined();
    expect(written[factKeyOf(other!.question)]).toBeDefined();
  });
});

function factKeyOf(q: MathsQuestion): string {
  const [a, b] = factOf(q.item.problem) as [number, number];
  return `${Math.min(a, b)}x${Math.max(a, b)}`;
}

// mw-g2cslw4.68 (docs/times-tables-path.md, Part 2, Story 17): a Math round of a set. The aim widens from a table to { set: pool }: ten questions from pickSet, the one counting
// rule (answerDrill) with a guard for a table that is not open, round() says the pool, the size and the tally; and the keep gains focus, sets, timing and focusSince.
describe('a Math round of a set', () => {
  const TT = 'times-tables';
  const problemsOfTable = (table: number): string[] => [...new Set(Array.from({ length: 26 }, (_, k) => problemKey(timesFact(table, k))))];

  /** A child with only `open` tables open, a flow aimed at the set `pool` (of `size` questions when given). The keep's placement is left null: a set needs none. */
  async function setFlow(pool: SetPool, open: number[], over: Partial<Parameters<typeof createMathsFlow>[0]> = {}, size?: number): Promise<MathsFlow> {
    if (open.length > 0) await setOpenTables(keep, open);
    return flowOver({ aim: { set: pool, ...(size === undefined ? {} : { size }) }, ...over });
  }

  /** Answers the questions the way `plan` says, one entry each, stopping when nothing is asked. */
  async function play(flow: MathsFlow, plan: readonly ('right' | 'wrong' | 'hinted')[]): Promise<{ questions: MathsQuestion[]; answers: Awaited<ReturnType<MathsFlow['answer']>>[] }> {
    const questions: MathsQuestion[] = [];
    const answers: Awaited<ReturnType<MathsFlow['answer']>>[] = [];
    for (const how of plan) {
      const q = await flow.question();
      if (!q) break;
      questions.push(q);
      answers.push(await flow.answer(how === 'wrong' ? wrongAnswerFor(q.item) : q.item.answer, { hinted: how === 'hinted' }));
    }
    return { questions, answers };
  }

  const rights = (n: number): 'right'[] => Array.from({ length: n }, () => 'right' as const);

  it('asks times facts only, no placement question, and leaves a null placement null', async () => {
    const flow = await setFlow('solid+frontier', [1, 2, 3]);
    const { questions } = await play(flow, rights(10));
    expect(questions.length).toBe(10);
    for (const q of questions) {
      expect(q.stage).not.toBe('placement');
      expect(q.nodeId).toBe(TT);
      expect(factOf(q.item.problem)).not.toBeNull();
    }
    expect((await keep.load()).placement).toBeNull();
  });

  it('is over after ten first askings, and a question answered wrong is put once more and is not one of the ten', async () => {
    const flow = await setFlow('solid+frontier', [1, 2, 3]);
    const first = await play(flow, ['right', 'wrong']);
    const again = (await flow.question())!;
    expect(again.repeat).toBe(true);
    expect(problemKey(again.item)).toBe(problemKey(first.questions[1].item));
    await flow.answer(again.item.answer);
    expect(await flow.round!()).toMatchObject({ asked: 2 });
    const rest = await play(flow, rights(20));
    expect(rest.questions.length).toBe(8);
    expect(await flow.question()).toBeNull();
    expect(await flow.round!()).toMatchObject({ asked: 10, size: 10 });
  });

  it('the tenth question answered wrong is not put once more: the ten first askings are done', async () => {
    const flow = await setFlow('solid+frontier', [1, 2, 3]);
    await play(flow, [...rights(9), 'wrong']);
    expect(await flow.question()).toBeNull();
  });

  it('four counted rights to a frontier table\'s facts inside a set make that table solid, and the answer names it and the table that opened', async () => {
    // only ×4 is open and nothing is solid: every fact the set asks is a frontier fact of ×4
    const flow = await setFlow('frontier', [4]);
    const { questions, answers } = await play(flow, rights(4));
    for (const q of questions) expect(q.item.table).toBe(4);
    expect(answers.map((a) => a.toGo)).toEqual([3, 2, 1, 0]);
    expect(answers.map((a) => a.tableSolid)).toEqual([false, false, false, true]);
    expect(answers[0].opened).toBeUndefined();
    expect(answers[3]).toMatchObject({ table: 4, opened: 1 });
    expect((await keep.load()).tables).toContain(1);
  });

  it('with every problem of the pool already in the seen ledger, a right first asking still counts', async () => {
    const ledger = new MemoryFreshStore();
    await ledger.putAsked(TT, ALL_TABLES.flatMap((t) => problemsOfTable(t)));
    const flow = await setFlow('frontier', [4], { fresh: ledger });
    const { answers } = await play(flow, rights(4));
    expect(answers.map((a) => a.verdict)).toEqual(['known', 'known', 'known', 'known']);
    expect(answers[3]).toMatchObject({ tableSolid: true, toGo: 0 });
  });

  it('takes only the set\'s own problems off the ledger: another problem of the ledger stays', async () => {
    const ledger = new MemoryFreshStore();
    const flow0 = await setFlow('frontier', [4], { fresh: ledger });
    const q = (await flow0.question())!;
    // a problem no question of a set of ×4 asks: 12 × 12 shares neither table
    await ledger.putAsked(TT, ['12 × 12 = ?', problemKey(q.item)]);
    const flow = flowOver({ aim: { set: 'frontier' }, fresh: ledger, seed: 7 });
    await flow.question();
    expect(await ledger.getAsked(TT)).toContain('12 × 12 = ?');
  });

  it('round() gives the pool, the size and the tally, and a size of 6 makes the round six long', async () => {
    const flow = await setFlow('solid+frontier', [1, 2, 3], {}, 6);
    expect(await flow.round!()).toEqual({ pool: 'solid+frontier', size: 6, asked: 0, right: 0 });
    await play(flow, ['right', 'hinted', 'wrong']);
    expect(await flow.round!()).toEqual({ pool: 'solid+frontier', size: 6, asked: 3, right: 1 });
    const again = (await flow.question())!; // the miss, once more: not a first asking
    expect(again.repeat).toBe(true);
    await flow.answer(again.item.answer);
    expect(await flow.round!()).toMatchObject({ asked: 3, right: 1 });
    const rest = await play(flow, rights(10));
    expect(rest.questions.length).toBe(3);
    expect(await flow.question()).toBeNull();
    expect(await flow.round!()).toEqual({ pool: 'solid+frontier', size: 6, asked: 6, right: 4 });
  });

  it('a set with nothing to draw on asks nothing', async () => {
    const flow = await setFlow('solid', [4]);
    expect(await flow.question()).toBeNull();
    expect(await flow.round!()).toEqual({ pool: 'solid', size: 0, asked: 0, right: 0 });
  });

  it('a flow aimed at a set writes each fact\'s record', async () => {
    const facts = memoryFactStore();
    const flow = await setFlow('frontier', [4], { facts });
    const { questions } = await play(flow, rights(3));
    const written = Object.keys((await facts.load()).facts).sort();
    expect(written).toEqual(questions.map(factKeyOf).sort());
  });

  describe('under Any, a fact whose two tables are both closed', () => {
    it('leaves tries, tableTries, tables and the node\'s level equal, and gives the fact a record', async () => {
      const facts = memoryFactStore();
      await placeAt({ store, keep, now: () => NOW }, TT); // the node being learned, so its level can be compared
      await setOpenTables(keep, [4]);
      const flow = flowOver({ aim: { set: 'any' }, facts, seed: 3 });
      // find the first closed-table question and answer it right; every question before it is answered after a hint, which counts for nothing
      let closed: MathsQuestion | undefined;
      for (let i = 0; i < 10 && !closed; i += 1) {
        const q = (await flow.question())!;
        const [a, b] = factOf(q.item.problem) as [number, number];
        if (a !== 4 && b !== 4) closed = q;
        else await flow.answer(q.item.answer, { hinted: true });
      }
      expect(closed).toBeDefined();
      const before = await keep.load();
      const levelBefore = (await store.get(TT))?.level;
      const answer = await flow.answer(closed!.item.answer);
      expect(answer.right).toBe(true);
      const after = await keep.load();
      expect(after.tries).toEqual(before.tries);
      expect(after.tableTries).toEqual(before.tableTries);
      expect(after.tables).toEqual(before.tables);
      expect((await store.get(TT))?.level).toBe(levelBefore);
      expect((await facts.load()).facts[factKeyOf(closed!)]).toBeDefined();
    });

    it('puts no review to the node, even when the node is solid and the answer is right', async () => {
      await setOpenTables(keep, [4]);
      await store.put(TT, { level: 'solid', review: { step: 2, due: NOW + DAY, lastWhen: NOW - DAY, source: 'drill' } } as never);
      const flow = flowOver({ aim: { set: 'any' }, seed: 3 });
      let closed: MathsQuestion | undefined;
      for (let i = 0; i < 10 && !closed; i += 1) {
        const q = (await flow.question())!;
        const [a, b] = factOf(q.item.problem) as [number, number];
        if (a !== 4 && b !== 4) closed = q;
        else await flow.answer(q.item.answer, { hinted: true });
      }
      const before = JSON.stringify(await store.get(TT));
      await flow.answer(closed!.item.answer);
      expect(JSON.stringify(await store.get(TT))).toBe(before);
    });
  });

  it('the same answers in a set and in the aimed round of a table leave the same tries and tableTries when every question is of that table', async () => {
    const aimedKeep = memoryKeep();
    await setOpenTables(aimedKeep, [4]);
    const aimed = createMathsFlow({ store: memoryStore(), keep: aimedKeep, now: () => NOW, seed: 7, aim: { table: 4 } });
    await play(aimed, ['right', 'wrong', 'right', 'right', 'right']);
    const setKeep = memoryKeep();
    await setOpenTables(setKeep, [4]);
    const inSet = createMathsFlow({ store: memoryStore(), keep: setKeep, now: () => NOW, seed: 7, aim: { set: 'frontier' } });
    await play(inSet, ['right', 'wrong', 'right', 'right', 'right']);
    const [a, b] = [await aimedKeep.load(), await setKeep.load()];
    expect(b.tableTries).toEqual(a.tableTries);
    expect(b.tries).toEqual(a.tries);
  });
});

describe('the settings in the keep', () => {
  it('a keep in today\'s shape reads as no focus, the default pool and Time me on', async () => {
    const kept = await memoryKeep().load();
    expect(focusOf(kept)).toBeNull();
    expect(setPoolOf(kept)).toBe('solid+frontier');
    expect(timingOn(kept)).toBe(true);
    expect(kept).toEqual({ placement: null, tries: {} });
  });

  /** A keep with every other field set, so a writer that touches one touches only that one. */
  async function fullKeep(): Promise<MathsKeep> {
    const k = memoryKeep({ placement: null, tries: { 'times-tables': [true, false] }, tables: [1, 2], tableTries: { '1': [true] }, tablePath: { '1': { rows: { '3': 'known' } } } });
    return k;
  }

  it('setSetPool changes `sets` and nothing else', async () => {
    const k = await fullKeep();
    const before = await k.load();
    await setSetPool(k, 'any');
    expect(await k.load()).toEqual({ ...before, sets: 'any' });
    expect(setPoolOf(await k.load())).toBe('any');
  });

  it('setTiming off writes timing false, on removes it, and nothing else changes', async () => {
    const k = await fullKeep();
    const before = await k.load();
    await setTiming(k, false);
    expect(await k.load()).toEqual({ ...before, timing: false });
    expect(timingOn(await k.load())).toBe(false);
    await setTiming(k, true);
    expect(await k.load()).toEqual(before);
  });

  it('setFocus on sets focusSince from the clock given, and off removes both, and nothing else changes', async () => {
    const k = await fullKeep();
    const before = await k.load();
    await setFocus(k, 'times-tables', () => NOW);
    expect(await k.load()).toEqual({ ...before, focus: 'times-tables', focusSince: NOW });
    expect(focusOf(await k.load())).toBe('times-tables');
    await setFocus(k, null);
    expect(await k.load()).toEqual(before);
    expect(focusOf(await k.load())).toBeNull();
  });

  it('setFocus on again while it is on keeps the day it was turned on', async () => {
    const k = await fullKeep();
    await setFocus(k, 'times-tables', () => NOW);
    await setFocus(k, 'times-tables', () => NOW + DAY);
    expect((await k.load()).focusSince).toBe(NOW);
  });

  it('the three settings survive a storage keep and are read back', async () => {
    const storage = new Map<string, string>();
    const fake = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => void storage.set(key, value) } as unknown as Storage;
    const k = storageKeep('child', fake);
    await setSetPool(k, 'frontier');
    await setTiming(k, false);
    await setFocus(k, 'times-tables', () => NOW);
    const kept = await storageKeep('child', fake).load();
    expect([focusOf(kept), setPoolOf(kept), timingOn(kept), kept.focusSince]).toEqual(['times-tables', 'frontier', false, NOW]);
  });
});
