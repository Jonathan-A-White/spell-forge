// src/worlds/maths/maths-store.ts: where the maths world keeps a child's place in the maths graph on the phone: each node's state (learn-kit's
// GraphStore) and what the flow adds to it (the placement being done, the last tries of each node). One small JSON value for each,
// per child, in localStorage: a few hundred nodes at most, read and written whole, with no network and no Dexie version of its own.
import type { GraphStore, NodeState } from 'learn-kit/graph';
import type { PlacementState } from 'learn-kit/drill';
import { MATHS_FAMILIES, TIMES, type MathsFamily, type MathsItem, type Piece, type RowMark, type SetPool, type TableTries } from '../../learn/maths';

/** What practice and Math have shown of one table (docs/times-tables-path.md, What is kept). */
export interface TablePath {
  /** Each answered row's mark, by the row's other factor as text ('7' is 4 × 7 in the 4 times table). A row never answered has none. */
  rows?: Record<string, RowMark>;
  /** The pieces he holds, largest only, lowest first: [[0, 6], [11, 12]]. */
  held?: Piece[];
}

/**
 * What a table family keeps of its tables: which are open, the tries of each, and the path of each. The times family's is the keep's own top-level fields
 * of these names; any other family's is the keep's `families.<id>`, in these shapes. Read and written through family-store.ts, the lens.
 */
export interface FamilyPart {
  /** The tables open for the child, smallest first. */
  tables?: number[];
  /** The last tries at each open table, by table number as text. */
  tableTries?: TableTries;
  /** The path of each table, by its number as text. */
  tablePath?: Record<string, TablePath>;
}

/** A problem answered wrong and not yet put to him the second time: what a flow made again needs to ask it. */
export interface OwedAsking {
  stage: 'frontier' | 'due';
  nodeId: string;
  key: string;
  item: MathsItem;
}

/** What the flow keeps besides the graph's node states. */
export interface MathsKept {
  /** The placement, while it is being done and once it is done (its `done` says which); null before the first entry. */
  placement: PlacementState | null;
  /** The last tries at each node, oldest first: true for a right answer that counted (no hint). Cut to the node's `of` by the flow. */
  tries: Record<string, boolean[]>;
  /**
   * The times tables open for the child, smallest first (0 to 12): 'times-tables' asks only these. Absent until a grown-up places him at times-tables
   * or ticks a table, and then the node is asked as it always was (2 to 10, mixed).
   */
  tables?: number[];
  /** The last tries at each open table's own facts, by table number, true for a right answer that counted: what opens the next table. */
  tableTries?: TableTries;
  /**
   * The path of each table, by its number as text. Absent in a keep from before the path: every row new, nothing held. Written in Math by the flow's own save,
   * and by the practice screens through table-path-store.ts.
   */
  tablePath?: Record<string, TablePath>;
  /**
   * The one topic Math asks while this is set: a table family's node ('times-tables' is the times tables, as it always was); absent is all of Math (docs/times-tables-path.md,
   * Part 2; docs/kestrel-home.md, How today's times code maps onto it). Read with `focusOf`, and as a family with `focusedFamily`.
   */
  focus?: string;
  /** What a set of 10 draws on; absent is 'solid+frontier'. Read with `setPoolOf`. */
  sets?: SetPool;
  /** false when a grown-up has switched Time me off; absent is on. Read with `timingOn`. */
  timing?: false;
  /** The second asking he is owed, until it is answered: the flow is made again with its screen, so it is kept here (maths-flow.ts). */
  again?: OwedAsking;
  /** The day the focus was last turned on (ms since the epoch), for the line in Grown-ups; present only while `focus` is. */
  focusSince?: number;
  /**
   * The part of each table family but times, by the family's id (docs/kestrel-home.md, What is kept, and why nothing moves): the times tables keep theirs in the
   * top-level `tables`, `tableTries` and `tablePath` above, where they always were. Absent until another family writes. Read with family-store.ts.
   */
  families?: Record<string, FamilyPart>;
}

/** The pool a set draws on when none is kept: the list's own default (learn-kit/table's DEFAULT_EXTENT). */
export const DEFAULT_SET_POOL: SetPool = 'solid+frontier';

/** The focus a keep holds (a family's node): null for all of Math. */
export const focusOf = (kept: MathsKept): string | null => kept.focus ?? null;

/** Does a family have a table open in a keep? Its part is the top-level fields for times, `families.<id>` for any other (family-store.ts, the lens). */
const hasOpen = (kept: MathsKept, family: MathsFamily): boolean =>
  ((family.id === TIMES.id ? kept.tables : kept.families?.[family.id]?.tables)?.length ?? 0) > 0;

/** The families of a registry with a table open, in its order: what the focus selector lists beside All math. */
export const familiesOpen = (kept: MathsKept, families: readonly MathsFamily[] = MATHS_FAMILIES): MathsFamily[] => families.filter((family) => hasOpen(kept, family));

/** The family in focus: the one whose node the keep's focus names, when it has a table open; null for all of Math (a focus with no table open asks nothing of it, as before). */
export const focusedFamily = (kept: MathsKept, families: readonly MathsFamily[] = MATHS_FAMILIES): MathsFamily | null =>
  familiesOpen(kept, families).find((family) => family.nodeId === kept.focus) ?? null;

/** What a set of 10 draws on, the default when none is kept. */
export const setPoolOf = (kept: MathsKept): SetPool => kept.sets ?? DEFAULT_SET_POOL;

/** Is Time me on? It is, unless a grown-up has switched it off. */
export const timingOn = (kept: MathsKept): boolean => kept.timing !== false;

export interface MathsKeep {
  load(): Promise<MathsKept>;
  save(kept: MathsKept): Promise<void>;
}

const empty = (): MathsKept => ({ placement: null, tries: {} });

/** A keep in memory, for a test. */
export function memoryKeep(initial?: MathsKept): MathsKeep {
  let kept = structuredClone(initial ?? empty());
  return {
    load: async () => structuredClone(kept),
    save: async (next) => {
      kept = structuredClone(next);
    },
  };
}

const graphKey = (profileId: string): string => `sf-maths-graph:${profileId}`;
const keepKey = (profileId: string): string => `sf-maths-keep:${profileId}`;

function readJson<T>(storage: Storage, key: string): T | undefined {
  try {
    const raw = storage.getItem(key);
    return raw === null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

function writeJson(storage: Storage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // a full or blocked storage loses the place, never the session
  }
}

/** A GraphStore over a Storage (localStorage), one value for the child's whole graph. */
export function storageGraphStore(profileId: string, storage: Storage = localStorage): GraphStore {
  const load = (): Map<string, NodeState> => new Map(readJson<[string, NodeState][]>(storage, graphKey(profileId)) ?? []);
  const save = (states: Map<string, NodeState>): void => writeJson(storage, graphKey(profileId), [...states]);
  return {
    get: async (id) => load().get(id),
    put: async (id, state) => {
      const states = load();
      states.set(id, structuredClone(state));
      save(states);
    },
    delete: async (id) => {
      const states = load();
      states.delete(id);
      save(states);
    },
    entries: async () => load(),
  };
}

/** The flow's own keep over a Storage (localStorage). */
export function storageKeep(profileId: string, storage: Storage = localStorage): MathsKeep {
  return {
    load: async () => ({ ...empty(), ...readJson<Partial<MathsKept>>(storage, keepKey(profileId)) }),
    save: async (kept) => writeJson(storage, keepKey(profileId), kept),
  };
}
