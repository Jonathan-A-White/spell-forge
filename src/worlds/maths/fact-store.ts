// src/worlds/maths/fact-store.ts — Where what he has shown of each times fact is kept (docs/times-tables-path.md, Part 2, What part 2 keeps): one value of its own,
// sf-maths-facts:<profileId>, read and written whole. It is written by load, change, save at each answer and held by nobody: the flow keeps its own copy of the keep and
// saves it whole, and facts held that way would be wiped by a stale copy, so the flow holds none of these. `noteAnswers` is the one writer of a record (each answer goes
// through `noteFact`); no screen changes a record by hand.
import { isDue } from 'learn-kit/graph';
import { TIMED_RULES, TIMES, betterRun, type FactAnswer, type FactKnown, type TimedRun } from '../../learn/maths';
import { noteFact, type TableFamily } from '../../learn/table-family';

export type { TimedRun };

/** What one answer did to a fact's record: the record before and after, and whether the fact was due (or had no record) when it was answered, which is when a right answer counts. */
export interface FactChange {
  fact: string;
  before: FactKnown | undefined;
  after: FactKnown | undefined;
  due: boolean;
}

/** A table's rounds of Time me: the best by betterRun, and the last five, oldest first. */
export interface TableTimes {
  best: TimedRun;
  runs: TimedRun[];
}

/** The value under sf-maths-facts:<profileId>: what he has shown of each fact, and each table's times. */
export interface FactsKept {
  /** By the fact's key ('4x7'). A fact never answered from memory has no entry. */
  facts: Record<string, FactKnown>;
  /** By the table's number as text. A table never timed has no entry. */
  times: Record<string, TableTimes>;
}

export interface FactStore {
  load(): Promise<FactsKept>;
  save(kept: FactsKept): Promise<void>;
}

const empty = (): FactsKept => ({ facts: {}, times: {} });

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** What a stored value makes of a FactsKept: anything that is not an object reads as nothing kept, and a missing half as empty. */
function tidy(value: unknown): FactsKept {
  if (!isRecord(value)) return empty();
  return {
    facts: isRecord(value.facts) ? (value.facts as FactsKept['facts']) : {},
    times: isRecord(value.times) ? (value.times as FactsKept['times']) : {},
  };
}

/** A store in memory, for a test and for a flow given none. */
export function memoryFactStore(initial?: FactsKept): FactStore {
  let kept = structuredClone(initial ?? empty());
  return {
    load: async () => structuredClone(kept),
    save: async (next) => {
      kept = structuredClone(next);
    },
  };
}

const factsKey = (profileId: string): string => `sf-maths-facts:${profileId}`;

/** The child's times facts over a Storage (localStorage), at sf-maths-facts:<profileId>. A full or blocked storage loses the record, never the session. */
export function storageFactStore(profileId: string, storage: Storage = localStorage): FactStore {
  return factStoreAt(factsKey(profileId), storage);
}

/** A FactsKept as one value under a key of a Storage (another family's is family-store.ts's familyFactsKey). A full or blocked storage loses the record, never the session. */
export function factStoreAt(key: string, storage: Storage = localStorage): FactStore {
  return {
    load: async () => {
      try {
        const raw = storage.getItem(key);
        return raw === null ? empty() : tidy(JSON.parse(raw));
      } catch {
        return empty();
      }
    },
    save: async (kept) => {
      try {
        storage.setItem(key, JSON.stringify(kept));
      } catch {
        // a full or blocked storage loses the record, never the session
      }
    },
  };
}

// load, change, save is not atomic: two writers on one store at once would each load the same value. Each store's writes wait their turn.
const turns = new WeakMap<FactStore, Promise<unknown>>();

/** Runs one load, change, save of a store when its earlier ones are done. */
function inTurn<T>(store: FactStore, run: () => Promise<T>): Promise<T> {
  const next = (turns.get(store) ?? Promise.resolve()).then(run, run);
  turns.set(store, next.catch(() => undefined));
  return next;
}

/**
 * Some answers at `now` to facts of a family (times when none is named), each put through `noteFact` in order, into the store: loads, changes, saves. An answer that writes nothing leaves its record as it was, and when
 * none of them wrote anything nothing is saved. Records the answers did not name, and the times, are carried through untouched. It says what changed: each fact whose record
 * an answer wrote, its record before and after, in order (the caller sees a fact become fast, or whether a right answer was one that counts).
 */
export function noteAnswers(store: FactStore, answers: readonly FactAnswer[], now: number, family: TableFamily = TIMES): Promise<FactChange[]> {
  const run = async (): Promise<FactChange[]> => {
    const kept = await store.load();
    const changes: FactChange[] = [];
    for (const answer of answers) {
      const before = kept.facts[answer.fact];
      const after = noteFact(family, before, answer, now);
      if (after === before) continue;
      if (after) kept.facts[answer.fact] = after;
      else delete kept.facts[answer.fact];
      changes.push({ fact: answer.fact, before, after, due: before === undefined || isDue(before.review, now) });
    }
    if (changes.length > 0) await store.save(kept);
    return changes;
  };
  return inTurn(store, run);
}

/**
 * A round of Time me that ran to its end, into the table's times: it is kept as the last of the last five rounds (oldest first), and as the best when `betterRun`
 * says it beats the best so far (an equal round does not: the earlier stands). Loads, changes, saves. The facts are carried through untouched, and a table never
 * timed has no entry until now.
 */
export function noteRun(store: FactStore, table: number, run: TimedRun): Promise<void> {
  return inTurn(store, async () => {
    const kept = await store.load();
    const key = String(table);
    const before = kept.times[key];
    const best = before?.best && betterRun(run, before.best) ? run : (before?.best ?? run);
    const runs = [...(Array.isArray(before?.runs) ? before.runs : []), run].slice(-TIMED_RULES.keep);
    kept.times[key] = { best, runs };
    await store.save(kept);
  });
}
