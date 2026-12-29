// src/features/practice/session-summary.tsx — End-of-session celebration screen

import type { SessionLog } from '../../contracts/types';
import type { Earned } from '../../rewards';
import { EarnedLine } from '../rewards/EarnedLine';
import { unitNameOf } from '../rewards/earned-words';
import { SaidLine } from '../said';
import { PerformanceReport, type WordResult } from './performance-report';

interface SessionSummaryProps {
  session: SessionLog;
  /** What the sitting was paid; null until it is known, or when nothing said. */
  earned: Earned | null;
  /** Some word of the sitting was not saved. */
  unsaved?: boolean;
  themeId: string;
  streakCount: number;
  wordResults: WordResult[];
  totalWordsInList: number;
  onContinue: () => void;
  onDone: () => void;
}

function getHeading(wordsAttempted: number, accuracy: number): string {
  if (wordsAttempted === 0) return 'Session Complete';
  if (accuracy >= 80) return 'Amazing Work!';
  if (accuracy >= 50) return 'Good Effort!';
  return 'Keep Practicing!';
}

function getEncouragement(
  wordsCorrect: number,
  wordsAttempted: number,
  totalWordsInList: number,
): string | null {
  const remaining = totalWordsInList - wordsCorrect;
  if (remaining <= 0) return 'You nailed every word! Nothing left to conquer!';
  if (wordsAttempted === 0) return null;
  return `${remaining} word${remaining === 1 ? '' : 's'} left to master — keep going!`;
}

export function SessionSummary({
  session,
  earned,
  unsaved,
  themeId,
  streakCount,
  wordResults,
  totalWordsInList,
  onContinue,
  onDone,
}: SessionSummaryProps) {
  const accuracy = session.wordsAttempted > 0
    ? Math.round((session.wordsCorrect / session.wordsAttempted) * 100)
    : 0;

  const heading = getHeading(session.wordsAttempted, accuracy);
  const encouragement = getEncouragement(
    session.wordsCorrect,
    session.wordsAttempted,
    totalWordsInList,
  );

  const correctCount = wordResults.filter((r) => r.perfect).length;
  const incorrectCount = wordResults.filter((r) => !r.perfect).length;

  return (
    <div className="min-h-screen bg-sf-bg flex flex-col items-center gap-6 p-6 max-w-md md:max-w-3xl lg:max-w-5xl mx-auto overflow-y-auto">
      <h2 className="text-3xl font-bold text-sf-heading">{heading}</h2>

      <div className="grid grid-cols-3 gap-3 w-full">
        <div className="bg-sf-surface rounded-xl p-4 shadow-sm border border-sf-border text-center">
          <p className="text-2xl font-bold text-sf-secondary">{session.wordsAttempted}</p>
          <p className="text-xs text-sf-muted">Reviewed</p>
        </div>
        <div className="bg-sf-surface rounded-xl p-4 shadow-sm border border-sf-border text-center">
          <p className="text-2xl font-bold text-green-500">{correctCount}</p>
          <p className="text-xs text-sf-muted">Correct</p>
        </div>
        <div className="bg-sf-surface rounded-xl p-4 shadow-sm border border-sf-border text-center">
          <p className="text-2xl font-bold text-red-500">{incorrectCount}</p>
          <p className="text-xs text-sf-muted">Incorrect</p>
        </div>
      </div>

      <p className="text-xl font-bold text-sf-heading">Accuracy: {accuracy}%</p>

      {earned && <EarnedLine earned={earned} unitName={unitNameOf(themeId)} />}
      {unsaved && <SaidLine failed>Some of this practice could not be saved.</SaidLine>}

      {/* the earned line says it when today counts for the streak: the streak is named once */}
      {streakCount > 0 && !earned?.streakDay && (
        <p className="text-lg text-sf-text">
          {streakCount}-day streak! Keep it going!
        </p>
      )}

      {encouragement && (
        <p className="text-sm text-sf-muted italic">{encouragement}</p>
      )}

      <PerformanceReport wordResults={wordResults} />

      <div className="w-full flex flex-col gap-3 mt-2">
        <button
          onClick={onContinue}
          className="w-full bg-sf-primary hover:bg-sf-primary-hover text-sf-primary-text font-bold py-4 px-8 rounded-xl text-lg transition-colors"
        >
          Keep Going
        </button>
        <button
          onClick={onDone}
          className="w-full bg-sf-surface border border-sf-border hover:bg-sf-surface-hover text-sf-heading font-bold py-4 px-8 rounded-xl text-lg transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
