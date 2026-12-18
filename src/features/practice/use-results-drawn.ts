// src/features/practice/use-results-drawn.ts: a game that draws its own results screen says so once, when the screen is drawn, not when its last button is
// tapped, so a sitting is paid however he leaves it (by the game's button or by Back to Games). The quiz does the same in spelling-quiz.tsx.
import { useEffect, useRef } from 'react';

/** Calls `onResults` with `build()` once, the first time `drawn` is true. A game that is opened again is a new mount, so it says it once more. */
export function useResultsDrawn<R>(drawn: boolean, build: () => R, onResults: ((results: R) => void) | undefined): void {
  const buildRef = useRef(build);
  const onResultsRef = useRef(onResults);
  const said = useRef(false);
  useEffect(() => {
    buildRef.current = build;
    onResultsRef.current = onResults;
  });
  useEffect(() => {
    if (!drawn || said.current) return;
    said.current = true;
    onResultsRef.current?.(buildRef.current());
  }, [drawn]);
}
