// src/worlds/maths/maths-report.ts — What the Maths world tells the tutor about where the child is (M37): the screen's name and a few short facts,
// the node and the problem on the screen. Never the answer, never the hint.
import type { MathsQuestion, MathsStage } from './maths-flow';

/** What the world tells the tutor about the screen the child is on (the front door's `screen`, docs/what-the-tutor-is-told.md). */
export interface ScreenReport {
  name: string;
  facts: string[];
}

export const MATHS_SCREEN_NAME = 'Math';

/** How often a world with nothing to ask looks again for a review that has come due. */
export const IDLE_LOOK_MS = 60_000;

const STAGE_FACT: Record<MathsStage, string> = {
  placement: 'Finding out what the child already knows',
  frontier: 'Learning something new',
  due: 'Going over something learned before',
};

/** Where he is in a focused Math: choosing a set, in one (its question's place and the set's size), or at its end. */
export interface SetPlace {
  phase: 'start' | 'asking' | 'end';
  place?: number;
  size?: number;
}

export const FOCUS_FACT = 'Focus: times tables';

/**
 * The screen as the tutor is told of it: where the child is and the problem on the screen. Never the answer, never the hint. In a focused Math (`set`) it also says the focus and the
 * place in the set ("Question 4 of 10"), and never a product: the problem is '4 × 7 = ?'.
 */
export function screenReport(question: MathsQuestion | null, set?: SetPlace): ScreenReport {
  if (set) {
    const size = set.size === undefined ? '' : ` of ${set.size}`;
    if (set.phase === 'start') return { name: MATHS_SCREEN_NAME, facts: [FOCUS_FACT, 'Choosing a set of questions'] };
    if (!question || set.phase === 'end') return { name: MATHS_SCREEN_NAME, facts: [FOCUS_FACT, `Finished a set${size === '' ? '' : ` of ${set.size} questions`}`] };
    return { name: MATHS_SCREEN_NAME, facts: [FOCUS_FACT, `Question ${set.place ?? 1}${size}`, `Problem: ${question.item.problem}`] };
  }
  if (!question) return { name: MATHS_SCREEN_NAME, facts: ['Nothing to ask just now: all done for today'] };
  return {
    name: MATHS_SCREEN_NAME,
    facts: [`Working on: ${question.nodeName}`, STAGE_FACT[question.stage], `Problem: ${question.item.problem}`],
  };
}
