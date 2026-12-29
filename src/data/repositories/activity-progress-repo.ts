import { db } from '../db';
import type { ActivityProgress, ActivityType } from '../../contracts/types';

function makeId(profileId: string, activityType: ActivityType): string {
  return `${profileId}:${activityType}`;
}

export const activityProgressRepo = {
  async save(
    profileId: string,
    activityType: ActivityType,
    state: Record<string, unknown>,
  ): Promise<ActivityProgress> {
    const id = makeId(profileId, activityType);
    const record: ActivityProgress = {
      id,
      profileId,
      activityType,
      savedAt: new Date(),
      state,
    };
    await db.activityProgress.put(record);
    return record;
  },

  async get(
    profileId: string,
    activityType: ActivityType,
  ): Promise<ActivityProgress | null> {
    const id = makeId(profileId, activityType);
    const record = await db.activityProgress.get(id);
    return record ?? null;
  },

  async clear(
    profileId: string,
    activityType: ActivityType,
  ): Promise<void> {
    const id = makeId(profileId, activityType);
    await db.activityProgress.delete(id);
  },

  async getAllForProfile(profileId: string): Promise<ActivityProgress[]> {
    return db.activityProgress.where('profileId').equals(profileId).toArray();
  },

  async clearAllForProfile(profileId: string): Promise<void> {
    await db.activityProgress.where('profileId').equals(profileId).delete();
  },
};

// keepActivity and dropActivity are for a save or a clear that nobody waits for. A refused write (storage full, the database closing) is logged and nothing
// is said on the screen, on purpose: he did not ask for this write, he loses only the offer to take the activity up again, and a sentence after every answer
// would stop a child in his drill. A caller that must know calls activityProgressRepo.save or .clear and awaits it: both still reject.
export function keepActivity(profileId: string, activityType: ActivityType, state: Record<string, unknown>): void {
  activityProgressRepo.save(profileId, activityType, state).catch((error: unknown) => {
    console.error('Could not save the unfinished activity, so it may not be offered again.', error);
  });
}

export function dropActivity(profileId: string, activityType: ActivityType): void {
  activityProgressRepo.clear(profileId, activityType).catch((error: unknown) => {
    console.error('Could not clear the unfinished activity, so it may be offered again.', error);
  });
}
