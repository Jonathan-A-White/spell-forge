// src/features/rewards/hatch-hold.ts: a round is never interrupted. A screen that is in the middle of a round says so with useHoldPacks(true), and the pack opening
// (HatchMoment, drawn by the Shell) waits until it says false, or the screen goes (the end card of a set, the end of a round). A screen that says nothing asks nothing.
import { useEffect, useSyncExternalStore } from 'react';

let holds = 0;
const listeners = new Set<() => void>();

function change(by: number): void {
  holds = Math.max(0, holds + by);
  for (const listener of [...listeners]) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Says a round is running while `running` is true: a pack that is earned meanwhile waits for it to end. */
export function useHoldPacks(running: boolean): void {
  useEffect(() => {
    if (!running) return undefined;
    change(1);
    return () => change(-1);
  }, [running]);
}

/** Whether a screen says a round is running now. */
export function usePacksHeld(): boolean {
  return useSyncExternalStore(subscribe, () => holds > 0, () => false);
}
