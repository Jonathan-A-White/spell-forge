// src/worlds/maths/maths-flow.ts — The maths world's flow (Kestrel 19a). On the first entry a placement (learn-kit/drill's, a bisection over the
// maths graph's levels) finds where the child is and writes what he passed as solid; after it, each sitting is a plan of the frontier's nodes
// and the reviews that are due (planDrill), two items a node. The answer is checked here, on the phone, against the item (checkAnswer): a right
// answer without a hint is a counted try, and a node is solid when its own rule holds over its last tries (`right` of `of`, 4 of 5 for most).
// A wrong answer, or a right one after a hint, is a try that did not count. The kit's review schedule is kept beside it, so a solid node comes
// back when its review is due. A problem is proved on a problem he has not seen (Kestrel 20a, learn-kit/fresh): each problem asked is noted in the
// child's seen ledger under its node (src/learn/fresh-store.ts), the maker makes problems outside it, a problem answered wrong is put to him once
// more, and a right answer on a problem he has seen after a miss marks the node to confirm and counts for nothing: the node goes solid only when
// a fresh problem's right answer is counted (docs/maths-graph.md). Nothing here touches the network or the screen: MathsWorld.tsx draws what this returns.
import { createForms, answerPlacement, applyPlacement, placementItem, planDrill, startPlacementFromStore, type DrillItem, type Forms, type ItemMaker, type PlacementState } from 'learn-kit/drill';
import { MemoryFreshStore, markAsked, recordAnswer, type FreshStore, type Verdict } from 'learn-kit/fresh';
import { below, review, setLevel, teach, type Graph, type GraphStore } from 'learn-kit/graph';
import { missedLast } from '../../learn/fresh-store';
import { triesSolid } from '../../learn/solid-rule';
import {
  TIMES_TABLES,
  allTablesSolid,
  checkAnswer,
  factKey,
  factOf,
  makeProblems,
  mathsGraph,
  SET_RULES,
  openNext,
  pickSet,
  problemKey,
  recordTableTry,
  rightsToSolid,
  tableLevels,
  tidyTables,
  timesFact,
  type MathsItem,
  type MathsNode,
  type RowMark,
  type SetPool,
} from '../../learn/maths';
import type { Earning } from '../../rewards';
import { memoryFactStore, noteAnswers, type FactStore } from './fact-store';
import { answerEarnings, factChanged, type FactHappened, type Happened } from './maths-earnings';
import type { MathsKept, MathsKeep } from './maths-store';
import { withMarks } from './table-path-store';
import { drillItem, redRoundOrder, redRowsOf } from './times-tables-list';

export { DEFAULT_SET_POOL, focusOf, memoryKeep, setPoolOf, storageGraphStore, storageKeep, timingOn } from './maths-store';
export type { MathsKept, MathsKeep } from './maths-store';

/** The form every item of this story is put in: a problem and a box for the answer. The hear, see and do forms (19b) register beside it. */
export const TYPE_FORM = 'type';

/** The registry of the maths drill forms. Its render contract is the world's to read: 19a has the one. */
export const mathsForms: Forms<{ name: string }> = createForms([{ id: TYPE_FORM, render: { name: 'type an answer' } }]);

/** Why a node is being asked: the placement, a node at the frontier, or a review that is due. */
export type MathsStage = 'placement' | 'frontier' | 'due';

/** One question for the child, and everything the screen needs to draw it. */
export interface MathsQuestion {
  /** Tells this question from another of the same node. */
  key: string;
  stage: MathsStage;
  nodeId: string;
  /** The node's name, in the words a child of its band knows. */
  nodeName: string;
  form: string;
  item: MathsItem;
  /** The problem put to him a second time, after he got it wrong. */
  repeat?: boolean;
}

export interface MathsAnswer {
  /** What the item's check made of it, on the phone. */
  right: boolean;
  /** Whether it counted toward solid: right, and without a hint. */
  counted: boolean;
  nodeId: string;
  stage: MathsStage;
  /** Whether the node is solid now. */
  solid: boolean;
  /** What learn-kit/fresh made of it: 'known' (a fresh problem right: it counts), 'to-confirm' (a problem he had seen, right after a miss), 'seen', or 'missed'. A placement question has none. */
  verdict?: Verdict;
  /** The placement ended with this answer (finished, or paused at its question limit): what follows is the frontier. */
  placementOver: boolean;
  /**
   * An aimed round only (`MathsFlowDeps.aim`): the table's own state after this answer, as the screen says it ("×4 is solid! ×6 is open now."). `solid` above is the node's
   * (all of ×1 to ×12), this is the table's: `tableSolid`, the steps left (`toGo`, 0 at solid: docs/times-tables-path.md, The steps left to solid), and the table that
   * opened with this answer, if one did (the first of the newly open, when a solid table's next was already solid too). In a round of a set `table` is the table the
   * question was asked of (a table that is not open has no tries: it is not solid, with all its steps to go).
   */
  table?: number;
  tableSolid?: boolean;
  toGo?: number;
  opened?: number;
  /**
   * What this answer says happened, for `earn` (maths-earnings.ts): a 'right' for a right answer from memory that counted, a 'mastered' for a times fact that became fast, a 'set' for
   * a table that became solid. The flow never says what any of it is worth. Empty for an answer that earns nothing.
   */
  earnings?: Earning[];
}

/** What an aimed round is, read from the rule in code so that the screen writes no number of its own. */
export interface MathsRound {
  table: number;
  /** The rule's two numbers: `right` of the last `of` tries makes the table solid, and a round is at most `of` first askings. */
  right: number;
  of: number;
  /** The steps left to solid: the fewest right answers in a row that would make the table solid (0 at solid). */
  toGo: number;
  /** First askings so far: a problem put once more after a miss is not one. */
  asked: number;
}

/** What a round of a set is (`MathsFlowDeps.aim` of `{ set }`), read from the picked set and the rules, so that the screen writes no number of its own. */
export interface MathsSetRound {
  /** What the set draws on. */
  pool: SetPool;
  /** How many first askings the round has: the rules' size, or fewer when the pool has fewer facts (0 when it has none). */
  size: number;
  /** First askings so far: a problem put once more after a miss is not one. */
  asked: number;
  /** First askings answered right with no hint, so far: the score ("9 of 10"). */
  right: number;
}

/**
 * What a round on a table's red rows is (`MathsFlowDeps.aim` of `{ red }`), read from the keep's marks and the round's own queue, so that the screen writes no number of its own.
 * `green` and `left` are the table's rows now: the rows of this round that are Know it, and every row of the table still look again or nearly.
 */
export interface MathsRedRound {
  /** The table whose red rows are asked. */
  red: number;
  /** The rows the round asks, each twice. */
  rows: number;
  /** How many questions the round is: twice the rows, and one more of a solid fact when there is a single row (0 when no row is red). */
  size: number;
  /** Askings so far. */
  asked: number;
  /** The rows of this round that are Know it now. */
  green: number;
  /** The rows of the table still marked look again or nearly. */
  left: number;
}

export interface MathsFlow {
  /** The question to ask now (the same one until it is answered), or null when there is nothing to ask until a review comes due. */
  question(): Promise<MathsQuestion | null>;
  /** The child's answer to the question being asked, checked here. */
  answer(given: string, options?: { hinted?: boolean }): Promise<MathsAnswer>;
  /**
   * What the aimed round is, now: a table's (`MathsRound`, has `table`), a set's (`MathsSetRound`, has `pool`) or a table's red rows' (`MathsRedRound`, has `red`); null when the flow has no aim. Optional only so that a stand-in
   * flow (a test's fake) need not have one: createMathsFlow always does.
   */
  round?(): Promise<MathsRound | MathsSetRound | MathsRedRound | null>;
}

export interface MathsFlowDeps {
  store: GraphStore;
  keep: MathsKeep;
  /**
   * Where what he shows of each times fact is kept (src/worlds/maths/fact-store.ts); one in memory, lasting as long as the flow, when absent. The flow holds no copy of
   * it: each graded times fact is written through `noteAnswers`, load, change and save at that answer.
   */
  facts?: FactStore;
  /** The child's seen ledger (src/learn/fresh-store.ts); one in memory, lasting as long as the flow, when absent. */
  fresh?: FreshStore;
  graph?: Graph<MathsNode>;
  /** The clock: Date.now when absent. */
  now?: () => number;
  /** Seeds the items a sitting picks; the clock's second when absent. */
  seed?: number;
  /**
   * A round aimed at one times table (docs/times-tables-path.md, The Math round aimed at one table): no placement, no other node, only that table open for the maker, the
   * counting the same `answerDrill` as any sitting. At most `of` first askings; it is over at solid, after the last asking, or at the miss that leaves fewer askings than
   * he needs, and `question()` is then null. A table that is not open is asked nothing.
   *
   * Or a round of a set (docs/times-tables-path.md, Part 2, Sets of 10 questions): `{ set: pool }` asks the questions `pickSet` picks (`size` of them, `SET_RULES.size` when
   * absent), no placement and no other node, each counted through the same `answerDrill`, but a question whose table is not open writes no try and puts no review to the node.
   * It is over after the picked set's first askings, and `question()` is then null.
   *
   * Or `{ red: table }`, "Math on my red rows" (mw-g2cslw4.106): only the table's look-again and nearly rows, shuffled, each asked twice and never the same fact twice running (a single
   * row has one solid fact of the table between its two askings). The second asking is not a repeat: the round decides a row's mark itself (both right with no hint is Know it, one right
   * is Nearly, none is look again), each answer writes its fact record as any Math answer does, and no try is written toward solid. A table that is not open is asked nothing.
   */
  aim?: { table: number } | { set: SetPool; size?: number } | { red: number };
}

/** What a grown-up placement needs: the child's graph store and keep, the graph and the clock (Date.now when absent). */
export interface PlaceAtDeps {
  store: GraphStore;
  keep: MathsKeep;
  graph?: Graph<MathsNode>;
  now?: () => number;
}

/** The `how` of a node a grown-up marked solid (Grown-ups > Maths: where to start). */
export const GROWN_UP = 'grown-up';

/**
 * A grown-up places the child at a topic ("school has its own pace"): every node the topic needs, however far down, is solid with source
 * 'grown-up' (a node already solid, however it got there, is left as it is: a placement never lowers what he proved himself); the topic itself, if
 * not solid, becomes the node being learned, so the next sitting starts there (another node being learned is put back to not yet); what comes
 * after it is not touched. The placement is marked done, so the child's next sitting asks nothing of the placement test. Throws, writing nothing,
 * on a node the graph does not have.
 */
export async function placeAt(deps: PlaceAtDeps, nodeId: string): Promise<void> {
  const { store, keep } = deps;
  const graph = (deps.graph ?? mathsGraph) as Graph<MathsNode>;
  const now = (deps.now ?? Date.now)();
  const needs = below(graph, nodeId); // throws on an unknown node, before anything is written
  for (const need of needs) {
    if ((await store.get(need.id))?.level !== 'solid') await setLevel(store, graph, need.id, 'solid', GROWN_UP, now);
  }
  const notSolid = (await store.get(nodeId))?.level !== 'solid';
  if (notSolid) await teach(store, graph, nodeId, now, 'switch');
  const started = await startPlacementFromStore(graph, store);
  const kept = await keep.load();
  // at the times tables the child starts with ×1 alone, a school's way; tables a grown-up chose before are left as they are
  const tables = nodeId === TIMES_TABLES && notSolid && !(kept.tables && kept.tables.length > 0) ? { tables: [1] } : {};
  await keep.save({ ...kept, ...tables, placement: { ...started, current: null, done: 'finished' } });
}

/**
 * A grown-up's choice of the times tables open for the child (Grown-ups > Math: times tables): 'times-tables' asks only these, and the next opens
 * itself when the newest is solid. No tables at all goes back to the mix 'times-tables' asked before there were tables. Tries already kept stay.
 */
export async function setOpenTables(keep: MathsKeep, tables: readonly number[]): Promise<void> {
  const kept = await keep.load();
  const open = tidyTables(tables);
  const next: MathsKept = { ...kept };
  if (open.length > 0) next.tables = open;
  else delete next.tables;
  await keep.save(next);
}

/** Which tables a set of 10 draws on (Grown-ups > Math: Sets of 10 draw on, and the start card): loads the keep, changes `sets` and saves. The default is `DEFAULT_SET_POOL`, read by `setPoolOf`. */
export async function setSetPool(keep: MathsKeep, pool: SetPool): Promise<void> {
  const kept = await keep.load();
  await keep.save({ ...kept, sets: pool });
}

/** Time me on or off (a grown-up's switch): off writes `timing: false`, on removes it, so a keep from before reads as on. Loads the keep, changes `timing` and saves. */
export async function setTiming(keep: MathsKeep, on: boolean): Promise<void> {
  const kept = await keep.load();
  const next: MathsKept = { ...kept };
  if (on) delete next.timing;
  else next.timing = false;
  await keep.save(next);
}

/**
 * The focus (the Math screen's selector, and Grown-ups > Math: Only times tables in Math): 'times-tables' asks only sets of times facts, null is all of Math. Turning it on notes the
 * day from `now` as `focusSince` (a focus already on keeps the day it was turned on); turning it off removes both. Loads the keep, changes its own two fields and saves.
 */
export async function setFocus(keep: MathsKeep, focus: 'times-tables' | null, now: () => number = Date.now): Promise<void> {
  const kept = await keep.load();
  const next: MathsKept = { ...kept };
  if (focus === null) {
    delete next.focus;
    delete next.focusSince;
  } else {
    next.focus = focus;
    if (kept.focus === undefined || kept.focusSince === undefined) next.focusSince = now();
  }
  await keep.save(next);
}

/**
 * Practice on a table (Drill and Fill, src/worlds/maths/times-table-drill.tsx and -fill.tsx) writes one uncounted try for the table when a run first goes
 * wrong, and only then: rights there never count, so practice cannot make a table solid and cannot open the next one (the next opens through Math, as before).
 * The miss goes on the end of the table's own tries, cut to the node's `of`, so it can take a solid table back to learning but never the other way.
 */
export async function recordTableMiss(keep: MathsKeep, table: number): Promise<void> {
  const kept = await keep.load();
  const rule = (mathsGraph.byId.get(TIMES_TABLES) as MathsNode).solid;
  await keep.save({ ...kept, tableTries: recordTableTry(kept.tableTries ?? {}, table, false, rule.of) });
}

/** 'Redo the placement test': forgets the placement, so the child's next entry runs it again (it does not ask what is solid already). */
export async function redoPlacement(keep: MathsKeep): Promise<void> {
  const kept = await keep.load();
  await keep.save({ ...kept, placement: null });
}

/** Is the node solid by its rule (`right` of its last `of` tries)? One function for both subjects: src/learn/solid-rule.ts. */
export { triesSolid };

interface Queued {
  role: 'frontier' | 'due';
  entry: DrillItem<MathsItem>;
  /** The second asking of a problem he got wrong. */
  repeat?: boolean;
}

/** The mark a row of a red round ends on, from its two askings (each 'known' for a right with no hint, 'nearly' for a right after a hint, 'missed'): both Know it is Know it, one right is Nearly, none is look again. */
function redMarkOf(askings: readonly RowMark[]): RowMark {
  if (askings.every((how) => how === 'known')) return 'known';
  return askings.some((how) => how !== 'missed') ? 'nearly' : 'missed';
}

export function createMathsFlow(deps: MathsFlowDeps): MathsFlow {
  const { store, keep } = deps;
  const fresh = deps.fresh ?? new MemoryFreshStore();
  const facts = deps.facts ?? memoryFactStore();
  const graph = (deps.graph ?? mathsGraph) as Graph<MathsNode>;
  const now = deps.now ?? Date.now;
  const seedOf = (): number => deps.seed ?? Math.floor(now() / 1000);

  /**
   * The item maker for the kit: a node's problems, `count` of them from a place in its generator that the seed picks, outside the node's seen
   * ledger. A node whose generator has no problem left that he has not seen (a few nodes make only a handful) starts its ledger over, so that it
   * can be proved at all.
   */
  const itemMaker = (useTables: boolean): ItemMaker<MathsItem> => async (node, ask) => {
    const maths = node as MathsNode;
    const avoid = ask.avoid ?? [...(await fresh.getAsked(maths.id))];
    // the times tables a grown-up has open (none: the node as it always was); the placement test never narrows to them
    const open = useTables && maths.openItem ? (await load()).tables : undefined;
    let made = makeProblems(maths, { count: ask.count, seed: ask.seed, avoid, open });
    if (avoid.length > 0 && !made.some((m) => m.fresh)) {
      await fresh.putAsked(maths.id, []);
      made = makeProblems(maths, { count: ask.count, seed: ask.seed, open });
    }
    return made.map(({ index, item }) => ({ key: `${maths.id}:${index}${open && open.length > 0 ? `:t${open.join('.')}` : ''}`, form: TYPE_FORM, payload: item }));
  };
  const makeItems = itemMaker(true);
  const makePlacementItems = itemMaker(false);

  let kept: MathsKept | undefined;
  let current: MathsQuestion | null = null;
  let queue: Queued[] = [];
  let sittings = 0;
  let lastPlacementKey: string | undefined;

  // question() and answer() are taken one at a time: a screen that asks twice at once gets the one question
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T>(task: () => Promise<T>): Promise<T> => {
    const run = chain.then(task);
    chain = run.then(() => undefined, () => undefined);
    return run;
  };

  const load = async (): Promise<MathsKept> => (kept ??= await keep.load());
  const save = async (next: MathsKept): Promise<void> => {
    kept = next;
    await keep.save(next);
  };

  const questionOf = (stage: MathsStage, key: string, item: MathsItem, nodeId: string, repeat?: boolean): MathsQuestion => ({
    key,
    stage,
    nodeId,
    nodeName: (graph.byId.get(nodeId) as MathsNode).name,
    form: TYPE_FORM,
    item,
    ...(repeat ? { repeat } : {}),
  });

  async function placementQuestion(state: PlacementState): Promise<MathsQuestion | null> {
    const made = await placementItem(graph, state, makePlacementItems, mathsForms, lastPlacementKey ? { key: lastPlacementKey, form: TYPE_FORM, payload: null } : undefined);
    if (!made) return null;
    lastPlacementKey = made.key;
    return questionOf('placement', made.key, made.payload as MathsItem, state.current as string);
  }

  /** Writes what a placement found, and keeps its state (done, finished or paused). */
  async function endPlacement(state: PlacementState, kept0: MathsKept): Promise<void> {
    await applyPlacement(store, graph, state, now());
    await save({ ...kept0, placement: state });
  }

  // The aimed round (deps.aim): its first askings so far, and whether its queue of problems has been made
  const aim = deps.aim && 'table' in deps.aim ? deps.aim : undefined;
  const setAim = deps.aim && 'set' in deps.aim ? deps.aim : undefined;
  const redAim = deps.aim && 'red' in deps.aim ? deps.aim : undefined;
  const timesNode = graph.byId.get(TIMES_TABLES) as MathsNode | undefined;
  let aimAsked = 0;
  let aimMade = false;
  // The round of a set: the picked questions' count, its first askings that went right, and whether its questions have been picked
  let setSize = 0;
  let setRight = 0;
  let setMade = false;

  // The round on the red rows: the rows it asks (each twice), how each has been answered so far, its askings so far, and whether its questions have been made
  let redRows: number[] = [];
  let redSize = 0;
  let redAsked = 0;
  let redMade = false;
  const redGot = new Map<number, RowMark[]>();

  const aimOpen = async (): Promise<boolean> => !!aim && (await load()).tables?.includes(aim.table) === true;
  const aimTries = async (): Promise<boolean[]> => (aim ? (await load()).tableTries?.[String(aim.table)] ?? [] : []);

  /** Has the aimed round come to its end: at solid, after the last of `of` first askings, or when the steps left are more than the askings left. */
  async function aimOver(): Promise<boolean> {
    if (!aim || !timesNode) return true;
    const rule = timesNode.solid;
    const toGo = rightsToSolid(await aimTries(), rule);
    return toGo === 0 || aimAsked >= rule.of || toGo > rule.of - aimAsked;
  }

  /**
   * The round's problems: the table's own, in the maker's order with fresh ones first. A try counts only on a problem he has not been asked before, so when fewer than
   * `of` of the table's problems are fresh the table's own problems are taken off the seen ledger first (the other tables' stay), and every asking of the round can count.
   */
  async function makeAimedQueue(): Promise<void> {
    const node = timesNode as MathsNode;
    const table = (aim as { table: number }).table;
    const mine = new Set(Array.from({ length: 2 * 13 }, (_, i) => problemKey(timesFact(table, i))));
    let avoid = [...(await fresh.getAsked(node.id))];
    if ([...mine].filter((key) => !avoid.includes(key)).length < node.solid.of) {
      avoid = avoid.filter((key) => !mine.has(key));
      await fresh.putAsked(node.id, avoid);
    }
    const made = makeProblems(node, { count: node.solid.of, seed: seedOf(), avoid, open: [table] });
    queue = made.map(({ index, item }) => ({ role: 'frontier' as const, entry: { key: `${node.id}:${index}:t${table}`, form: TYPE_FORM, payload: item, nodeId: node.id } }));
    aimMade = true;
  }

  async function aimedQuestion(): Promise<MathsQuestion | null> {
    if (!(await aimOpen()) || (await aimOver())) return null;
    if (!aimMade) await makeAimedQueue();
    const next = queue.shift();
    return next ? questionOf('frontier', next.entry.key, next.entry.payload, next.entry.nodeId, next.repeat) : null;
  }

  /**
   * The round's ten questions, picked from the levels of the tables, the facts' records and the day (`pickSet`), and taken off the seen ledger: a try counts only on a problem
   * he has not been asked in Math before, and a focused child uses a table's problems up in days. Only these problems leave the ledger (remembering the answer is the skill of
   * a times fact). Picked once, at the first call.
   */
  async function makeSetQueue(): Promise<void> {
    if (setMade || !setAim) return;
    setMade = true;
    const node = timesNode as MathsNode;
    const rules = { ...SET_RULES, ...(setAim.size === undefined ? {} : { size: setAim.size }) };
    const picks = pickSet({ pool: setAim.set, levels: tableLevels(await load()), facts: (await facts.load()).facts, now: now(), seed: seedOf(), rules });
    const taken = new Set(picks.map((pick) => problemKey(pick.item)));
    const asked = [...(await fresh.getAsked(node.id))];
    if (asked.some((key) => taken.has(key))) await fresh.putAsked(node.id, asked.filter((key) => !taken.has(key)));
    setSize = picks.length;
    queue = picks.map((pick, i) => ({ role: 'frontier' as const, entry: { key: `${node.id}:set${i}:${pick.fact}:t${pick.table}`, form: TYPE_FORM, payload: pick.item, nodeId: node.id } }));
  }

  async function setQuestion(): Promise<MathsQuestion | null> {
    await makeSetQueue();
    if (aimAsked >= setSize) return null;
    const next = queue.shift();
    return next ? questionOf('frontier', next.entry.key, next.entry.payload, next.entry.nodeId, next.repeat) : null;
  }

  /** The red round's questions: the table's look-again and nearly rows as they stand when the round starts, in `redRoundOrder`. Made once, at the first call. */
  async function makeRedQueue(): Promise<void> {
    if (redMade || !redAim) return;
    redMade = true;
    const node = timesNode as MathsNode;
    const path = (await load()).tablePath?.[String(redAim.red)] ?? {};
    redRows = redRowsOf(path);
    const order = redRoundOrder(path, seedOf());
    redSize = order.length;
    queue = order.map((row, i) => ({ role: 'frontier' as const, entry: { key: `${node.id}:red${i}:${row}:t${redAim.red}`, form: TYPE_FORM, payload: drillItem(redAim.red, row), nodeId: node.id } }));
  }

  async function redQuestion(): Promise<MathsQuestion | null> {
    if (!redAim || (await load()).tables?.includes(redAim.red) !== true) return null;
    await makeRedQueue();
    const next = queue.shift();
    return next ? questionOf('frontier', next.entry.key, next.entry.payload, next.entry.nodeId) : null;
  }

  async function nextQuestion(): Promise<MathsQuestion | null> {
    if (setAim) return setQuestion();
    if (redAim) return redQuestion();
    if (aim) return aimedQuestion();
    const k = await load();
    if (k.placement === null) {
      const started = await startPlacementFromStore(graph, store, { seed: seedOf() });
      if (started.done !== null) await endPlacement(started, k);
      else await save({ ...k, placement: started });
    }
    const placement = (await load()).placement as PlacementState;
    if (placement.done === null) return placementQuestion(placement);

    for (let planned = 0; planned < 2; planned += 1) {
      while (queue.length > 0) {
        const next = queue.shift() as Queued;
        const level = (await store.get(next.entry.nodeId))?.level;
        if (next.role === 'frontier' && level === 'solid') continue; // made solid by this sitting: no more of it
        return questionOf(next.role, next.entry.key, next.entry.payload, next.entry.nodeId, next.repeat);
      }
      const plan = await planDrill<MathsItem>({ graph, store, forms: mathsForms, make: makeItems, fresh, seed: seedOf() + sittings * 131, now: now() });
      sittings += 1;
      queue = plan.entries.flatMap((e) => e.items.map((entry) => ({ role: e.role, entry })));
    }
    return null;
  }

  async function placementAnswered(counted: boolean): Promise<boolean> {
    const k = await load();
    const state = answerPlacement(graph, k.placement as PlacementState, counted);
    if (state.done !== null) {
      await endPlacement(state, k);
      return true;
    }
    await save({ ...k, placement: state });
    return false;
  }

  /**
   * A graded times fact that carries a table writes its row's mark (docs/times-tables-path.md): wrong is look again, right with no hint on a first asking is know it, right
   * after a hint or on the second asking is nearly. The mark is about the fact, so it does not wait on the try counting (a right answer on a problem he has seen is known
   * too). It goes into the flow's own copy of the keep and its own save, never through table-path-store's writers: the flow saves its copy whole, which would wipe it.
   */
  async function markTableRow(question: MathsQuestion, right: boolean, hinted: boolean): Promise<void> {
    const table = question.item.table;
    const fact = table === undefined ? null : factOf(question.item.problem);
    if (table === undefined || !fact) return;
    const row = fact[0] === table ? fact[1] : fact[0];
    if (fact[0] !== table && fact[1] !== table) return;
    const answer: RowMark = !right ? 'missed' : hinted || question.repeat ? 'nearly' : 'known';
    await save(withMarks(await load(), table, { [String(row)]: answer }));
  }

  /**
   * A graded times fact is written to the fact store, beside its row's mark and whether or not it carries a table: right with no hint on a first asking, or wrong, is an
   * answer from memory; right after a hint or on the second asking writes nothing (he was helped). Any other problem writes nothing. The write is the store's own load,
   * change and save at this answer (`noteAnswers`): the flow keeps no copy of the facts, so a save of the keep cannot undo it.
   */
  async function noteTimesFact(question: MathsQuestion, right: boolean, hinted: boolean): Promise<Pick<Happened, 'how' | 'fact'> | undefined> {
    const fact = factOf(question.item.problem);
    if (!fact) return undefined;
    const how = right && (hinted || question.repeat) ? 'helped' : 'recalled';
    const [changed] = await noteAnswers(facts, [{ fact: factKey(fact[0], fact[1]), right, how }], now());
    return { how, ...(changed ? { fact: factChanged(changed) as FactHappened } : {}) };
  }

  /** What happened at a graded answer, from how it was given: a times fact says how it was written, any other problem is from memory unless a hint or a second asking helped. */
  const happened = (question: MathsQuestion, right: boolean, hinted: boolean, noted: Pick<Happened, 'how' | 'fact'> | undefined, solidTable?: number): Happened => ({
    right,
    how: noted?.how ?? (right && (hinted || question.repeat) ? 'helped' : 'recalled'),
    ...(noted?.fact ? { fact: noted.fact } : {}),
    ...(solidTable === undefined ? {} : { solidTable }),
  });

  /**
   * An answer of the red round. The fact's record is written as in any Math answer; nothing else of Math's counting is: no seen ledger, no try, no review, no table opened. A red
   * row's mark goes in after each asking (a wrong answer sets look again, a right one is Nearly so far), and at its second asking the round sets it by the rule (`redMarkOf`);
   * the second asking is not a repeat, and a wrong answer is not put again. A solid fact between (a single red row) is marked as any answer would mark it.
   */
  async function answerRed(question: MathsQuestion, right: boolean, hinted: boolean): Promise<Happened> {
    const table = (redAim as { red: number }).red;
    const noted = await noteTimesFact(question, right, hinted);
    const said = happened(question, right, hinted, noted);
    const fact = factOf(question.item.problem);
    const row = fact ? (fact[0] === table ? fact[1] : fact[0]) : undefined;
    if (row === undefined || !redRows.includes(row)) {
      await markTableRow(question, right, hinted);
      return said;
    }
    const askings = [...(redGot.get(row) ?? []), (!right ? 'missed' : hinted ? 'nearly' : 'known') as RowMark];
    redGot.set(row, askings);
    if (askings.length < 2) {
      await markTableRow(question, right, true);
      return said;
    }
    const k = await load();
    const entry = k.tablePath?.[String(table)] ?? {};
    await save({ ...k, tablePath: { ...k.tablePath, [String(table)]: { ...entry, rows: { ...entry.rows, [String(row)]: redMarkOf(askings) } } } });
    return said;
  }

  /**
   * Grades a drill answer through learn-kit/fresh's recordAnswer, with `missedBefore` read from the node's review row. A right answer without a
   * hint on a fresh problem is 'known': the one try that counts, and the node can go solid on it. A right on a problem he has seen is 'to-confirm'
   * after a miss (the node is marked, nothing advances) and 'seen' otherwise (nothing counts, but a solid node whose review is due is answered).
   * A wrong answer, or a right one after a hint, is a try that did not count and returns the node to its due reviews. A problem answered wrong is
   * put to him once more at the front of the sitting, now that he has read the nudge.
   */
  async function answerDrill(question: MathsQuestion, right: boolean, hinted: boolean): Promise<{ verdict: Verdict; said: Happened }> {
    const node = graph.byId.get(question.nodeId) as MathsNode;
    const key = problemKey(question.item);
    const missedBefore = missedLast(await store.get(node.id));
    let verdict: Verdict;
    if (right && hinted) {
      await markAsked(fresh, node.id, key);
      verdict = 'missed';
    } else {
      verdict = await recordAnswer(fresh, node.id, key, right, { missedBefore });
    }
    const wasSolid = (await store.get(node.id))?.level === 'solid';
    // In a round of a set a question may be asked of a table that is not open (Any asks facts of two closed tables): it is the fact's answer and nothing else. What is open stays the
    // grown-up's, so no try is written for the table or the node, no table opens from it and the node is put to no review; its row's mark is not written either.
    const closed = !!setAim && question.item.table !== undefined && !((await load()).tables ?? []).includes(question.item.table);
    if (!closed) await markTableRow(question, right, hinted);
    const noted = await noteTimesFact(question, right, hinted);
    let solidTable: number | undefined;
    if (!closed && (verdict === 'missed' || verdict === 'known')) {
      const k = await load();
      const counted = verdict === 'known';
      const tries = [...(k.tries[node.id] ?? []), counted].slice(-node.solid.of);
      // the times tables a grown-up has open: the try is also the table's own, the next table opens when the newest is solid, and the node is solid
      // only when all of ×1 to ×12 are open and solid (the node's own tries do not decide it)
      const tabled = node.id === TIMES_TABLES && (k.tables?.length ?? 0) > 0 && question.item.table !== undefined;
      const isSolid = (t: readonly boolean[]): boolean => triesSolid(t, node.solid);
      let tableTries = k.tableTries ?? {};
      let tables = k.tables;
      if (tabled) {
        const was = isSolid(tableTries[String(question.item.table)] ?? []);
        tableTries = recordTableTry(tableTries, question.item.table as number, counted, node.solid.of);
        // a table made solid by this answer: it was not solid, and its own tries are solid now
        if (!was && isSolid(tableTries[String(question.item.table)] ?? [])) solidTable = question.item.table;
        tables = openNext(k.tables as number[], tableTries, isSolid);
      }
      await save({ ...k, tries: { ...k.tries, [node.id]: tries }, ...(tabled ? { tables, tableTries } : {}) });
      const nodeSolid = tabled ? allTablesSolid(tables as number[], tableTries, isSolid) : triesSolid(tries, node.solid);
      // learn-kit's review makes a node solid from its own schedule: a times-tables node with tables closed, or not yet solid, is not put to it
      const held = tabled && !nodeSolid && !wasSolid;
      if (!held) await review(store, graph, node.id, counted, now());
      if (counted && nodeSolid && (await store.get(node.id))?.level !== 'solid') {
        await setLevel(store, graph, node.id, 'solid', 'drill', now());
      }
    } else if (!closed && verdict === 'seen' && wasSolid) {
      await review(store, graph, node.id, true, now());
    }
    if (!right && !hinted && !question.repeat && question.stage !== 'placement') {
      queue.unshift({ role: question.stage, entry: { key: question.key, form: question.form, payload: question.item, nodeId: node.id }, repeat: true });
    }
    return { verdict, said: happened(question, right, hinted, noted, solidTable) };
  }

  /** The table's own state after an answer of the aimed round (of a table, or of the table a set's question was asked of); a problem put once more is not a first asking. */
  async function aimedState(question: MathsQuestion, tablesBefore: readonly number[], counted: boolean): Promise<Pick<MathsAnswer, 'table' | 'tableSolid' | 'toGo' | 'opened'>> {
    const table = aim ? aim.table : (question.item.table as number);
    if (!question.repeat) aimAsked += 1;
    if (setAim && !question.repeat && counted) setRight += 1;
    const tries = aim ? await aimTries() : (await load()).tableTries?.[String(table)] ?? [];
    const toGo = rightsToSolid(tries, (timesNode as MathsNode).solid);
    const opened = ((await load()).tables ?? []).find((t) => !tablesBefore.includes(t));
    return { table, tableSolid: toGo === 0, toGo, ...(opened === undefined ? {} : { opened }) };
  }

  return {
    question: () =>
      serial(async () => {
        current ??= await nextQuestion();
        return current;
      }),
    answer: (given, options) =>
      serial(async () => {
        current ??= await nextQuestion();
        const question = current;
        if (!question) throw new Error('There is no question to answer');
        const right = checkAnswer(question.item, given);
        const counted = right && !options?.hinted;
        current = null;
        const placing = question.stage === 'placement';
        const placementOver = placing ? await placementAnswered(counted) : false;
        if (placing) await markAsked(fresh, question.nodeId, problemKey(question.item));
        const before = aim || setAim ? [...((await load()).tables ?? [])] : [];
        let verdict: Verdict | undefined;
        let said: Happened;
        if (placing) said = { right, how: counted ? 'recalled' : 'helped' };
        else if (redAim) {
          said = await answerRed(question, right, !counted && right);
          redAsked += 1;
        } else {
          const graded = await answerDrill(question, right, !counted && right);
          verdict = graded.verdict;
          said = graded.said;
        }
        const solid = placing ? false : (await store.get(question.nodeId))?.level === 'solid';
        const tableState = aim || setAim ? await aimedState(question, before, counted) : {};
        return { right, counted, nodeId: question.nodeId, stage: question.stage, solid, ...(verdict ? { verdict } : {}), placementOver, ...tableState, earnings: answerEarnings(said) };
      }),
    round: () =>
      serial(async () => {
        if (redAim) {
          await makeRedQueue();
          const rows = ((await load()).tablePath?.[String(redAim.red)]?.rows ?? {}) as Record<string, RowMark>;
          return { red: redAim.red, rows: redRows.length, size: redSize, asked: redAsked, green: redRows.filter((row) => rows[String(row)] === 'known').length, left: redRowsOf({ rows }).length };
        }
        if (setAim) {
          await makeSetQueue();
          return { pool: setAim.set, size: setSize, asked: aimAsked, right: setRight };
        }
        if (!aim || !timesNode) return null;
        const { right, of } = timesNode.solid;
        return { table: aim.table, right, of, toGo: rightsToSolid(await aimTries(), timesNode.solid), asked: aimAsked };
      }),
  };
}
