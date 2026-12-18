// src/features/dashboard/sitting-counts.ts: what a day's sittings held, by subject. A Math log counts answers; any other (absent is Spelling) counts words.
// Pure, and in its own file because a helper exported from a component file fails the react-refresh lint rule.
import type { SessionLog } from '../../contracts/types';
import { isMathsSubject } from './subject-of';

/** Is this sitting a Math one? A log from before has no subject, and is Spelling's. */
export const isMathsSitting = (session: Pick<SessionLog, 'subject'>): boolean => isMathsSubject(session.subject);

/** 'Math: 10 answers', 'Math: 1 answer': the line a Math sitting says where a Spelling one says its words. */
export function mathsAnswersLine(session: Pick<SessionLog, 'wordsAttempted'>): string {
  const n = session.wordsAttempted;
  return `Math: ${n} ${n === 1 ? 'answer' : 'answers'}`;
}

/** What some sittings held: Spelling's words attempted, Math's answers, and how many of each were right. */
export interface SittingCounts {
  words: number;
  wordsCorrect: number;
  answers: number;
  answersCorrect: number;
  /** Both, for an accuracy across the sittings. */
  attempted: number;
  correct: number;
  /** Whether any sitting was Math's, and whether any was Spelling's. */
  hasMaths: boolean;
  hasSpelling: boolean;
}

export function countSittings(sessions: readonly Pick<SessionLog, 'subject' | 'wordsAttempted' | 'wordsCorrect'>[]): SittingCounts {
  const counts: SittingCounts = { words: 0, wordsCorrect: 0, answers: 0, answersCorrect: 0, attempted: 0, correct: 0, hasMaths: false, hasSpelling: false };
  for (const session of sessions) {
    if (isMathsSitting(session)) {
      counts.hasMaths = true;
      counts.answers += session.wordsAttempted;
      counts.answersCorrect += session.wordsCorrect;
    } else {
      counts.hasSpelling = true;
      counts.words += session.wordsAttempted;
      counts.wordsCorrect += session.wordsCorrect;
    }
  }
  counts.attempted = counts.words + counts.answers;
  counts.correct = counts.wordsCorrect + counts.answersCorrect;
  return counts;
}
