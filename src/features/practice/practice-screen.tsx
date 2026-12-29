// src/features/practice/practice-screen.tsx — Main practice session screen

import { useState, useCallback, useEffect, useRef } from 'react';
import { SpellingInput } from './spelling-input';
import { SuccessFlash } from './success-flash';
import { SessionSummary } from './session-summary';
import type {
  Word,
  WordStats,
  WordList,
  SessionLog,
  Profile,
} from '../../contracts/types';
import type { WordResult } from './performance-report';
import { useSittingEarned, type SessionEnd, type WordPaid } from './use-sitting-earned';
import { useHoldPacks } from '../rewards/hatch-hold';
import {
  createSession,
  recordAttempt,
  endSession,
  type SessionState,
  type SessionConfig,
} from './session-controller';
import { getScaffoldingHints } from './scaffolding-hints';
import { activityProgressRepo, keepActivity, dropActivity } from '../../data/repositories/activity-progress-repo';
import { learningProgressRepo } from '../../data/repositories/learning-progress-repo';

interface PracticeScreenProps {
  profile: Profile;
  activeList: WordList | null;
  allWords: Word[];
  allStats: WordStats[];
  daysUntilTest: number | null;
  streakCount: number;
  onSessionEnd: SessionEnd;
  onStatsUpdate?: (stats: WordStats) => WordPaid;
  onBack: () => void;
  onSpeak?: (word: string) => void;
  audioBusy?: boolean;
}

/** Build word-level results from session state. Each word may have 1-3 attempts;
 *  the final attempt determines whether the word counted as correct.
 *  A word is "perfect" only if correct with zero mistakes (consistent with accuracy). */
function buildWordResults(state: SessionState): WordResult[] {
  const wordResults: WordResult[] = [];
  let wordIdx = 0;
  let attemptCount = 0;

  for (const result of state.results) {
    if (wordIdx >= state.words.length) break;
    attemptCount++;

    const corrected = !result.correct && (result.mistakeCount ?? 0) > 0;
    const shouldAdvance = result.correct || corrected || attemptCount >= 3;
    if (shouldAdvance) {
      const perfect = result.correct && (result.mistakeCount ?? 0) === 0;
      wordResults.push({ word: state.words[wordIdx], result, perfect });
      wordIdx++;
      attemptCount = 0;
    }
  }

  return wordResults;
}

/** Serialize SessionState for IndexedDB storage */
function serializeSession(state: SessionState): Record<string, unknown> {
  return {
    ...state,
    startedAt: state.startedAt.toISOString(),
    results: state.results.map((r) => ({
      ...r,
      timestamp: r.timestamp.toISOString(),
    })),
    words: state.words.map((w) => ({
      ...w,
      createdAt: w.createdAt instanceof Date ? w.createdAt.toISOString() : w.createdAt,
    })),
    currentWord: state.currentWord
      ? {
          ...state.currentWord,
          createdAt: state.currentWord.createdAt instanceof Date
            ? state.currentWord.createdAt.toISOString()
            : state.currentWord.createdAt,
        }
      : null,
  };
}

/** Deserialize SessionState from IndexedDB storage */
function deserializeSession(data: Record<string, unknown>): SessionState {
  const raw = data as Record<string, unknown>;
  const words = (raw.words as Record<string, unknown>[]).map((w) => ({
    ...w,
    createdAt: new Date(w.createdAt as string),
  })) as unknown as Word[];
  const currentWord = raw.currentWord
    ? {
        ...(raw.currentWord as Record<string, unknown>),
        createdAt: new Date((raw.currentWord as Record<string, unknown>).createdAt as string),
      } as unknown as Word
    : null;
  const results = (raw.results as Record<string, unknown>[]).map((r) => ({
    ...r,
    timestamp: new Date(r.timestamp as string),
  })) as unknown as SessionState['results'];

  return {
    sessionId: raw.sessionId as string,
    profileId: raw.profileId as string,
    words,
    currentIndex: raw.currentIndex as number,
    results,
    startedAt: new Date(raw.startedAt as string),
    wordsCorrect: raw.wordsCorrect as number,
    wordsAttempted: raw.wordsAttempted as number,
    isComplete: raw.isComplete as boolean,
    endReason: raw.endReason as SessionState['endReason'],
    currentWord,
    attemptCount: raw.attemptCount as number,
    scaffoldingActive: raw.scaffoldingActive as boolean,
    // Fields added after launch — default for sessions saved by older versions
    requeueCounts: (raw.requeueCounts as Record<string, number>) ?? {},
    scaffoldWordIds: (raw.scaffoldWordIds as string[]) ?? [],
  };
}

export function PracticeScreen({
  profile,
  activeList,
  allWords,
  allStats,
  daysUntilTest,
  streakCount,
  onSessionEnd,
  onStatsUpdate,
  onBack,
  onSpeak,
  audioBusy,
}: PracticeScreenProps) {
  const [session, setSession] = useState<SessionState | null>(null);
  const [sessionLog, setSessionLog] = useState<SessionLog | null>(null);
  const { earned, unsaved, end, note } = useSittingEarned(onSessionEnd);
  const [wordResults, setWordResults] = useState<WordResult[]>([]);
  const [resumePrompt, setResumePrompt] = useState<SessionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const pendingComplete = useRef<{ correct: boolean; responseTimeMs: number; mistakes: number; userInput?: string } | null>(null);

  // Stable ref for onSpeak so callback identity changes don't re-trigger speech
  const onSpeakRef = useRef(onSpeak);
  useEffect(() => {
    onSpeakRef.current = onSpeak;
  }, [onSpeak]);

  // On mount: check for saved progress
  useEffect(() => {
    let cancelled = false;
    async function checkSavedProgress() {
      const saved = await activityProgressRepo.get(profile.id, 'practice');
      if (cancelled) return;

      if (saved) {
        const restored = deserializeSession(saved.state);
        // Discard the saved session if any of its words are no longer in the
        // current active set (e.g. their list was archived or words deleted).
        // allWords is already filtered upstream to non-archived lists, so a
        // missing id means the word is stale.
        const validIds = new Set(allWords.map((w) => w.id));
        const wordsStillValid =
          restored.words.every((w) => validIds.has(w.id)) &&
          (!restored.currentWord || validIds.has(restored.currentWord.id));
        // Only offer resume if session isn't already complete and words are still valid
        if (!restored.isComplete && restored.currentWord && wordsStillValid) {
          setResumePrompt(restored);
          setLoading(false);
          return;
        }
        // Stale/complete saved progress — clear it
        await activityProgressRepo.clear(profile.id, 'practice');
      }

      // No saved progress (or it was stale) — start fresh
      const config: Partial<SessionConfig> = {
        maxMinutes: profile.settings.sessionMaxMinutes,
        adaptive: profile.settings.sessionAdaptive,
      };
      // Gate practice to words the user has encountered in learning mode
      const encountered = await learningProgressRepo.getEncountered(profile.id);
      const encounteredWordIds = new Set(encountered.map((p) => p.wordId));

      const newSession = createSession(
        profile.id,
        activeList,
        allWords,
        allStats,
        daysUntilTest,
        config,
        encounteredWordIds,
      );
      if (!cancelled) {
        setSession(newSession);
        setLoading(false);
      }
    }
    checkSavedProgress();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startFreshSession = useCallback(async () => {
    const config: Partial<SessionConfig> = {
      maxMinutes: profile.settings.sessionMaxMinutes,
      adaptive: profile.settings.sessionAdaptive,
    };
    // Gate practice to words the user has encountered in learning mode
    const encountered = await learningProgressRepo.getEncountered(profile.id);
    const encounteredWordIds = new Set(encountered.map((p) => p.wordId));

    const newSession = createSession(
      profile.id,
      activeList,
      allWords,
      allStats,
      daysUntilTest,
      config,
      encounteredWordIds,
    );
    setSession(newSession);
    setResumePrompt(null);
    dropActivity(profile.id, 'practice');
  }, [profile, activeList, allWords, allStats, daysUntilTest]);

  const handleContinue = useCallback(() => {
    if (resumePrompt) {
      setSession(resumePrompt);
      setResumePrompt(null);
    }
  }, [resumePrompt]);

  const handleReset = useCallback(() => {
    startFreshSession();
  }, [startFreshSession]);

  // Auto-speak the word when it changes or on first load. currentIndex is a
  // dependency because a re-queued word is the same object at a new position.
  const currentWord = session?.currentWord ?? null;
  const currentIndex = session?.currentIndex ?? 0;
  useEffect(() => {
    if (currentWord && !sessionLog) {
      onSpeakRef.current?.(currentWord.text);
    }
  }, [currentWord, currentIndex, sessionLog]);

  // Auto-save session progress after each state change
  useEffect(() => {
    if (session && !session.isComplete && session.currentWord) {
      keepActivity(
        profile.id,
        'practice',
        serializeSession(session),
      );
    }
  }, [session, profile.id]);

  const advanceSession = useCallback(
    (correct: boolean, responseTimeMs: number, mistakes: number, userInput?: string) => {
      if (!session || !session.currentWord) return;

      const struggled = responseTimeMs > 15000 || mistakes > 0;
      const currentWordStats = allStats.find(
        (s) => s.wordId === session.currentWord!.id,
      ) ?? null;
      const scaffoldingShown =
        session.scaffoldingActive ||
        session.scaffoldWordIds.includes(session.currentWord.id);
      const { state: newState, updatedStats } = recordAttempt(
        session,
        correct,
        responseTimeMs,
        struggled,
        scaffoldingShown,
        { maxMinutes: profile.settings.sessionMaxMinutes, adaptive: profile.settings.sessionAdaptive },
        currentWordStats,
        mistakes,
        userInput,
      );

      if (updatedStats) {
        note(onStatsUpdate?.(updatedStats));
      }

      setSession(newState);

      if (newState.isComplete) {
        const log = endSession(newState);
        setSessionLog(log);
        setWordResults(buildWordResults(newState));
        end(log);
        // Clear saved progress on completion
        dropActivity(profile.id, 'practice');
      }
    },
    [session, profile, allStats, end, note, onStatsUpdate],
  );

  const handleSuccessFlashDone = useCallback(() => {
    setShowSuccess(false);
    if (pendingComplete.current) {
      const { correct, responseTimeMs, mistakes, userInput } = pendingComplete.current;
      pendingComplete.current = null;
      advanceSession(correct, responseTimeMs, mistakes, userInput);
    }
  }, [advanceSession]);

  const handleWordComplete = useCallback(
    (correct: boolean, responseTimeMs: number, mistakes: number, userInput?: string) => {
      if (!session || !session.currentWord) return;

      if (correct && mistakes === 0) {
        // Correct on first try — show success animation before advancing
        pendingComplete.current = { correct, responseTimeMs, mistakes, userInput };
        setShowSuccess(true);
      } else {
        // Incorrect or corrected — advance immediately (comparison flow already provided feedback)
        advanceSession(correct, responseTimeMs, mistakes, userInput);
      }
    },
    [session, advanceSession],
  );

  const handleQuit = useCallback(() => {
    if (session) {
      const log = endSession(session, 'user-quit');
      setSessionLog(log);
      setWordResults(buildWordResults(session));
      end(log);
      // Clear saved progress on quit
      dropActivity(profile.id, 'practice');
    }
  }, [session, end, profile.id]);

  // A pack earned while a word is being asked waits for the summary
  useHoldPacks(!sessionLog && !session?.isComplete && Boolean(session?.currentWord));

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-sf-bg">
        <p className="text-sf-text text-lg">Loading...</p>
      </div>
    );
  }

  // Resume prompt
  if (resumePrompt) {
    const resumeProgress = resumePrompt.words.length > 0
      ? Math.round((resumePrompt.currentIndex / resumePrompt.words.length) * 100)
      : 0;

    return (
      <div className="min-h-screen bg-sf-bg flex flex-col items-center justify-center p-6">
        <div className="max-w-sm md:max-w-xl w-full bg-sf-surface border border-sf-border rounded-2xl p-6 space-y-5">
          <h2 className="text-xl font-bold text-sf-heading text-center">
            Continue where you left off?
          </h2>
          <p className="text-sf-muted text-center text-sm">
            You have a practice session in progress — {resumePrompt.currentIndex} of{' '}
            {resumePrompt.words.length} words done ({resumeProgress}%).
          </p>
          <div className="w-full bg-sf-track rounded-full h-2">
            <div
              className="bg-sf-track-fill h-2 rounded-full"
              style={{ width: `${resumeProgress}%` }}
            />
          </div>
          <div className="flex flex-col gap-3">
            <button
              onClick={handleContinue}
              className="w-full bg-sf-primary hover:bg-sf-primary-hover text-sf-primary-text font-bold py-3 px-6 rounded-xl transition-colors"
            >
              Continue
            </button>
            <button
              onClick={handleReset}
              className="w-full bg-sf-surface border border-sf-border hover:bg-sf-surface-hover text-sf-heading font-medium py-3 px-6 rounded-xl transition-colors"
            >
              Start New Session
            </button>
            <button
              onClick={onBack}
              className="sf-tap-high text-sf-muted hover:text-sf-secondary text-sm underline"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show summary after session
  if (sessionLog) {
    return (
      <SessionSummary
        session={sessionLog}
        earned={earned}
        unsaved={unsaved}
        themeId={profile.themeId}
        streakCount={streakCount}
        wordResults={wordResults}
        totalWordsInList={allWords.length}
        onContinue={() => {
          setSessionLog(null);
          setWordResults([]);
          startFreshSession();
        }}
        onDone={onBack}
      />
    );
  }

  if (!session || !session.currentWord) {
    return (
      <div className="min-h-screen bg-sf-bg flex flex-col items-center justify-center p-6">
        <div className="max-w-sm md:max-w-xl w-full text-center space-y-4">
          <p className="text-sf-heading text-lg font-bold">No words ready for practice yet!</p>
          <p className="text-sf-muted text-sm">
            Start learning your spelling words first, then come back to practice them.
          </p>
          <button
            onClick={onBack}
            className="w-full bg-sf-primary hover:bg-sf-primary-hover text-sf-primary-text font-bold py-3 px-6 rounded-xl transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const progress = session.words.length > 0
    ? Math.round((session.currentIndex / session.words.length) * 100)
    : 0;

  // Phonics scaffolding for re-presented missed words and adaptive support.
  // Hints only — syllable chunks would reveal the spelling and turn the
  // retrieval attempt into copying.
  const scaffoldingShown =
    session.scaffoldingActive ||
    session.scaffoldWordIds.includes(session.currentWord.id);
  const scaffoldingHints = getScaffoldingHints(session.currentWord);
  const scaffolding =
    scaffoldingShown && scaffoldingHints.length > 0
      ? { chunks: [], hints: scaffoldingHints }
      : null;

  return (
    <div className="min-h-screen bg-sf-bg p-4 flex flex-col">
      {showSuccess && <SuccessFlash onDone={handleSuccessFlashDone} />}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={handleQuit}
          className="sf-tap-both text-sf-muted hover:text-sf-secondary font-medium"
          aria-label="Quit session"
        >
          Quit
        </button>
        <div className="text-sm text-sf-muted">
          {session.currentIndex + 1} / {session.words.length}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-sf-track rounded-full h-2 mb-8">
        <div
          className="bg-sf-track-fill h-2 rounded-full transition-all sf-duration-base"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Current word */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <div className="text-center">
          <p className="text-sf-muted text-sm mb-2">Spell this word:</p>
          <button
            onClick={() => onSpeak?.(session.currentWord!.text)}
            disabled={audioBusy}
            className={`sf-tap-both text-2xl font-bold transition-colors ${
              audioBusy
                ? 'opacity-50 cursor-not-allowed text-sf-muted'
                : 'text-sf-heading hover:text-sf-text'
            }`}
            aria-label={`Hear the word ${session.currentWord.text}`}
          >
            Hear it again
          </button>
        </div>

        <SpellingInput
          key={`${session.currentWord.id}:${session.currentIndex}`}
          word={session.currentWord.text}
          onComplete={handleWordComplete}
          scaffolding={scaffolding}
          patterns={session.currentWord.patterns}
          tapTargetSize={profile.settings.tapTargetSize}
        />
      </div>
    </div>
  );
}
