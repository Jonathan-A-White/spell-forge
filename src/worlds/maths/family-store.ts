// src/worlds/maths/family-store.ts — The lens over the keep (docs/kestrel-home.md, What is kept, and why nothing moves): where a table family's progress is read and written.
// The times family's part is the keep's own top-level `tables`, `tableTries` and `tablePath`, and its facts the value sf-maths-facts:<profileId>, exactly where 0.2.71 kept them,
// so no value is ever moved and an older build still running reads the same places. Any other family's part is the keep's `families.<id>`, in the same three shapes, and its
// facts a value of its own, sf-maths-facts.<id>:<profileId>. A write to one family's part leaves every other family's part, and every other field of the keep, as it was.
import { TIMES } from '../../learn/maths';
import type { TableFamily } from '../../learn/table-family';
import type { FamilyPart, MathsKeep, MathsKept } from './maths-store';
import { factStoreAt, storageFactStore, type FactStore } from './fact-store';

/** The three fields of a family's part, as the keep holds them. */
const FIELDS = ['tables', 'tableTries', 'tablePath'] as const;

/** Is this the family kept at the keep's top level and the old facts key? */
const atTop = (family: Pick<TableFamily, 'id'>): boolean => family.id === TIMES.id;

/** The fields of a part that are set, and no others. */
function setFieldsOf(part: FamilyPart): FamilyPart {
  const out: FamilyPart = {};
  for (const field of FIELDS) if (part[field] !== undefined) Object.assign(out, { [field]: structuredClone(part[field]) });
  return out;
}

/** What a family has kept of its tables, read from a kept value: `{}` when it has kept nothing. A copy: changing it changes nothing kept. */
export function familyPartOf(kept: MathsKept, family: Pick<TableFamily, 'id'>): FamilyPart {
  return setFieldsOf(atTop(family) ? kept : (kept.families?.[family.id] ?? {}));
}

/**
 * A kept value with one family's part replaced by `part` (a field `part` does not set is left unset); every other field of the keep, and every other family's part, is as it was.
 * Pure. For times the part is the keep's top-level fields; for another family its `families.<id>`, the `families` field made on its first write.
 */
export function withFamilyPart(kept: MathsKept, family: Pick<TableFamily, 'id'>, part: FamilyPart): MathsKept {
  const fields = setFieldsOf(part);
  if (atTop(family)) {
    const next: MathsKept = { ...kept };
    for (const field of FIELDS) delete next[field];
    return { ...next, ...fields };
  }
  return { ...kept, families: { ...kept.families, [family.id]: fields } };
}

/** One family's part of a keep, read and written on its own: each save loads the whole keep, replaces the part and saves, so nothing else in the keep is lost. */
export interface FamilyKeep {
  load(): Promise<FamilyPart>;
  save(part: FamilyPart): Promise<void>;
}

/** The lens over a keep for one family. */
export function familyKeep(keep: MathsKeep, family: Pick<TableFamily, 'id'>): FamilyKeep {
  return {
    load: async () => familyPartOf(await keep.load(), family),
    save: async (part) => keep.save(withFamilyPart(await keep.load(), family, part)),
  };
}

/** The key of a family's facts: sf-maths-facts:<profileId> for times (the old key), sf-maths-facts.<id>:<profileId> for any other. */
export const familyFactsKey = (family: Pick<TableFamily, 'id'>, profileId: string): string =>
  atTop(family) ? `sf-maths-facts:${profileId}` : `sf-maths-facts.${family.id}:${profileId}`;

/** A family's facts over a Storage (localStorage): for times the very store of fact-store.ts, for another family a value of its own. */
export function familyFactStore(family: Pick<TableFamily, 'id'>, profileId: string, storage: Storage = localStorage): FactStore {
  return atTop(family) ? storageFactStore(profileId, storage) : factStoreAt(familyFactsKey(family, profileId), storage);
}
