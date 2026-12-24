// src/worlds/maths/family-door.ts: what the Math door reads (docs/kestrel-home.md section 2, "The Math door"): the child's keep, his facts and his place in the graph, and from them
// the lines of the first button and of each family's row. The lines are the words of src/features/home/door-lines.ts; this file only finds what they are counted over.
// A family's part of the keep is the one small lens of the design: the family bound to the keep's own top-level fields reads them, any other reads `families.<id>`.
// It also finds the table whose facts are waiting for their check (`waitingTable`, mw-r3lxnc9.18), which the door's row and the list of tables both ask.
import { MEET_RULES, levelsOf, owed, settle, tableKey, tablesOfFact, type FactRecords, type Meets } from '../../learn/table-family';
import { TIMES, mathsGraph, type MathsFamily, type MathsNode } from '../../learn/maths';
import { triesSolid } from '../../learn/solid-rule';
import { doorContext } from '../../features/front-door/door-context';
import { familyDoorLine, mathsDoorLine, type DoorLine, type FamilyLineInput } from '../../features/home/door-lines';
import { storageFactStore, type FactsKept } from './fact-store';
import { familyFactStore } from './family-store';
import { dayOf, enoughToday, placeOf } from './learn-cards.ts';
import { storageGraphStore, storageKeep, timingOn, type MathsKept } from './maths-store';
import { storageMeetStore } from './meet-store';
import { openTablesIn } from './times-tables-list';

/** What a family keeps: its open tables, their tries and their paths, in the shapes the keep has always held them. */
type FamilyKept = Pick<MathsKept, 'tables' | 'tableTries' | 'tablePath'>;

const partOf = (family: MathsFamily, kept: MathsKept): FamilyKept =>
  family.id === TIMES.id ? kept : ((kept as { families?: Record<string, FamilyKept | undefined> }).families?.[family.id] ?? {});

/** Each table's level, by the family's own rule for solid. */
function levelsFor(family: MathsFamily, part: FamilyKept): ReturnType<typeof levelsOf> {
  const rule = (mathsGraph.byId.get(family.nodeId) as MathsNode | undefined)?.solid;
  return levelsOf(family, part, (tries) => rule !== undefined && triesSolid(tries, rule));
}

/** What the waiting table is found from: the family's open tables and their paths, what he has shown of each fact and the meetings. */
export interface WaitingFrom {
  open: readonly number[];
  paths: NonNullable<FamilyKept['tablePath']>;
  records: FactRecords;
  meets: Meets;
}

/**
 * The open table whose facts Learn would check at `now`, or none: none is owed, or he has had the day's sittings. It is the table he was taught them on; with facts of several,
 * that of the one owed longest. A meeting keeps no table, so it is read from the fact's sitting: the table where most of the sitting's facts have the mark it left (nearly),
 * then the one that holds most of them, then the newest.
 */
export function waitingTable(family: MathsFamily, { open, paths, records, meets }: WaitingFrom, now: number): number | undefined {
  // what another screen has seen since settles a check, as Learn does when it opens
  const met = settle(meets, records, now, dayOf);
  if (enoughToday(met, now)) return undefined;
  const facts = owed(met, now, dayOf, { ...MEET_RULES, checksMost: Number.POSITIVE_INFINITY });
  const satAt = (fact: string): number | undefined => met.facts[fact]?.meetings.at(-1)?.at;
  const marked = (table: number, fact: string): boolean => paths[tableKey(family, table)]?.rows?.[String(placeOf(family, table, open, fact).row)] === 'nearly';
  for (const oldest of facts) {
    const sitting = facts.filter((fact) => satAt(fact) === satAt(oldest));
    const score = (table: number): [number, number] => {
      const held = sitting.filter((fact) => tablesOfFact(family, fact).includes(table));
      return [held.filter((fact) => marked(table, fact)).length, held.length];
    };
    const tables = tablesOfFact(family, oldest)
      .filter((table) => open.includes(table))
      .sort((a, b) => score(b)[0] - score(a)[0] || score(b)[1] - score(a)[1] || family.order.indexOf(b) - family.order.indexOf(a));
    if (tables.length > 0) return tables[0];
  }
  return undefined;
}

/** What a family's row is counted over, from the keep and the facts as they are read. A family with no facts of its own yet has none. */
export function familyLineInput(family: MathsFamily, kept: MathsKept, facts: FactsKept, nextSkill?: string): FamilyLineInput {
  const part = partOf(family, kept);
  const levels = levelsFor(family, part);
  return {
    open: part.tables ?? [],
    solid: (table) => levels.get(`${family.code}${table}`) === 'solid',
    paths: part.tablePath ?? {},
    facts: family.id === TIMES.id ? facts.facts : {},
    timing: timingOn(kept),
    nextSkill,
  };
}

/** What the door says: the first button's lines, and the lines of each family's row in the order given. */
export interface DoorLines {
  start: DoorLine;
  families: DoorLine[];
}

/** Reads the child's keep, facts and graph place, and makes the door's lines from them. */
export async function readDoorLines(profileId: string, families: readonly MathsFamily[]): Promise<DoorLines> {
  const [kept, facts, entries, context] = await Promise.all([
    storageKeep(profileId).load(),
    storageFactStore(profileId).load(),
    storageGraphStore(profileId).entries().catch(() => new Map()),
    doorContext(profileId),
  ]);
  const nextSkill = context.progress?.maths?.next[0];
  const solidSkills = [...entries].filter(([id, state]) => mathsGraph.byId.has(id) && state?.level === 'solid').length;
  const now = Date.now();
  const rows = families.map(async (family) => {
    const [meets, own] = await Promise.all([storageMeetStore(profileId, family).load(), familyFactStore(family, profileId).load()]);
    const part = partOf(family, kept);
    const open = openTablesIn(levelsFor(family, part), family);
    const waiting = waitingTable(family, { open, paths: part.tablePath ?? {}, records: own.facts, meets }, now);
    return familyDoorLine(family, { ...familyLineInput(family, kept, facts, nextSkill), waiting });
  });
  return {
    start: mathsDoorLine({ kept, facts: facts.facts, solidSkills, nextSkill }),
    families: await Promise.all(rows),
  };
}
