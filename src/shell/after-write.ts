// src/shell/after-write.ts: a handler that writes rejects only when nothing was saved, since a rejection is told as 'not saved'
// (src/features/said): a failure after the write is in is not one. A write of several parts is one transaction in src/data.

/** What follows a write that is in (reading it back, a note to clear): a failure here is logged, never told as a failed write. */
export async function afterSaved(work: () => unknown): Promise<void> {
  try {
    await work();
  } catch (error) {
    console.error('Saved, but what follows it failed:', error);
  }
}
