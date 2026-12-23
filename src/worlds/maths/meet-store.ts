// src/worlds/maths/meet-store.ts — Where the meetings with each fact Learn has taught are kept (docs/make-it-stick.md, decision 6, What is kept): one value of its
// own beside the facts, read and written whole, sf-maths-meets:<profileId> for times and sf-maths-meets.<family>:<profileId> for another family. A new key, so a
// build one version behind cannot erase it, and nothing else he has is read or written here. A change goes through `changeMeets`, one at a time for a store.
import { TIMES } from '../../learn/maths';
import { emptyMeets, type FactMeets, type Meeting, type Meets, type TableFamily } from '../../learn/table-family';

export interface MeetStore {
  load(): Promise<Meets>;
  save(meets: Meets): Promise<void>;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const isTime = (value: unknown): value is number => Number.isFinite(value);

/** A fact's meetings as the rules can read them, or nothing when the value holds no list of meetings. A field this build does not know is carried. */
function tidyFact(value: unknown): FactMeets | undefined {
  if (!isRecord(value) || !Array.isArray(value.meetings)) return undefined;
  const { meetings, before, rest, ...more } = value;
  return {
    ...more,
    meetings: (meetings as unknown[]).filter((meeting) => isRecord(meeting) && isTime(meeting.at)) as Meeting[],
    before: isTime(before) ? before : 0,
    ...(isTime(rest) ? { rest } : {}),
  };
}

/** What a stored value makes of a Meets: anything that is not an object with its facts reads as no meetings. */
function tidy(value: unknown): Meets {
  if (!isRecord(value) || !isRecord(value.facts)) return emptyMeets();
  const facts: Record<string, FactMeets> = {};
  for (const [key, stored] of Object.entries(value.facts)) {
    const fact = tidyFact(stored);
    if (fact) facts[key] = fact;
  }
  const none = emptyMeets();
  return {
    ...value,
    facts,
    atOnce: isTime(value.atOnce) ? value.atOnce : none.atOnce,
    sittings: Array.isArray(value.sittings) ? value.sittings.filter(isTime) : none.sittings,
  };
}

/** A store in memory, for a test and for a caller given none. */
export function memoryMeetStore(initial?: Meets): MeetStore {
  let kept = structuredClone(initial ?? emptyMeets());
  return {
    load: async () => structuredClone(kept),
    save: async (next) => {
      kept = structuredClone(next);
    },
  };
}

const meetsKey = (family: Pick<TableFamily, 'id'>, profileId: string): string =>
  family.id === TIMES.id ? `sf-maths-meets:${profileId}` : `sf-maths-meets.${family.id}:${profileId}`;

/** A child's meetings of one family over a Storage (localStorage). A full or blocked storage loses the meetings, never the session. */
export function storageMeetStore(profileId: string, family: Pick<TableFamily, 'id'>, storage: Storage = localStorage): MeetStore {
  const key = meetsKey(family, profileId);
  return {
    load: async () => {
      try {
        const raw = storage.getItem(key);
        return raw === null ? emptyMeets() : tidy(JSON.parse(raw));
      } catch {
        return emptyMeets();
      }
    },
    save: async (meets) => {
      try {
        storage.setItem(key, JSON.stringify(meets));
      } catch {
        // a full or blocked storage loses the meetings, never the session
      }
    },
  };
}

// load, change, save is not atomic: two writers on one store at once would each load the same value. Each store's writes wait their turn.
const turns = new WeakMap<MeetStore, Promise<unknown>>();

/**
 * One load, change, save of a store when its earlier ones are done; it answers with the meetings as the change left them. `change` returns the Meets it was
 * given when there is nothing to do, and then nothing is saved.
 */
export function changeMeets(store: MeetStore, change: (meets: Meets) => Meets): Promise<Meets> {
  const run = async (): Promise<Meets> => {
    const before = await store.load();
    const after = change(before);
    if (after !== before) await store.save(after);
    return after;
  };
  const next = (turns.get(store) ?? Promise.resolve()).then(run, run);
  turns.set(store, next.catch(() => undefined));
  return next;
}
