// src/shell/after-write.ts: the two things a handler that writes must get right before it rejects, since a rejection is told as
// 'not saved' (src/features/said): a failure after the write is in is not one, and a write of two parts leaves no half behind.

/** What follows a write that is in (reading it back, a note to clear): a failure here is logged, never told as a failed write. */
export async function afterSaved(work: () => unknown): Promise<void> {
  try {
    await work();
  } catch (error) {
    console.error('Saved, but what follows it failed:', error);
  }
}

/** The rest of a write already begun. When it fails, `undo` takes the first part back, and the rest's error is what rejects. */
export async function orUndo(rest: () => Promise<unknown>, undo: () => Promise<unknown>): Promise<void> {
  try {
    await rest();
  } catch (error) {
    try {
      await undo();
    } catch (left) {
      console.error('What was half written could not be taken back:', left);
    }
    throw error;
  }
}
