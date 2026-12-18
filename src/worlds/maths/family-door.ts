// src/worlds/maths/family-door.ts: what the Math door reads (docs/kestrel-home.md section 2, "The Math door"): the child's keep, his facts and his place in the graph, and from them
// the lines of the first button and of each family's row. The lines are the words of src/features/home/door-lines.ts; this file only finds what they are counted over.
// A family's part of the keep is the one small lens of the design: the family bound to the keep's own top-level fields reads them, any other reads `families.<id>`.
import { levelsOf } from '../../learn/table-family';
import { TIMES, mathsGraph, type MathsFamily, type MathsNode } from '../../learn/maths';
import { triesSolid } from '../../learn/solid-rule';
import { doorContext } from '../../features/front-door/door-context';
import { familyDoorLine, mathsDoorLine, type DoorLine, type FamilyLineInput } from '../../features/home/door-lines';
import { storageFactStore, type FactsKept } from './fact-store';
import { storageGraphStore, storageKeep, timingOn, type MathsKept } from './maths-store';

/** What a family keeps: its open tables, their tries and their paths, in the shapes the keep has always held them. */
type FamilyKept = Pick<MathsKept, 'tables' | 'tableTries' | 'tablePath'>;

const partOf = (family: MathsFamily, kept: MathsKept): FamilyKept =>
  family.id === TIMES.id ? kept : ((kept as { families?: Record<string, FamilyKept | undefined> }).families?.[family.id] ?? {});

/** What a family's row is counted over, from the keep and the facts as they are read. A family with no facts of its own yet has none. */
export function familyLineInput(family: MathsFamily, kept: MathsKept, facts: FactsKept, nextSkill?: string): FamilyLineInput {
  const part = partOf(family, kept);
  const rule = (mathsGraph.byId.get(family.nodeId) as MathsNode | undefined)?.solid;
  const levels = levelsOf(family, part, (tries) => rule !== undefined && triesSolid(tries, rule));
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
  return {
    start: mathsDoorLine({ kept, facts: facts.facts, solidSkills, nextSkill }),
    families: families.map((family) => familyDoorLine(family, familyLineInput(family, kept, facts, nextSkill))),
  };
}
