// src/features/learning/learning-screen.tsx — Main learning mode screen

import { useState, useCallback, useEffect, useRef, useMemo, type ReactNode } from 'react';
import { KeyboardInput } from './keyboard-input';
import { sayAndSpell, sayWordOnly } from './audio-helpers';
import type {
  Word,
  Profile,
  WordLearningProgress,
  LearningStrategy,
} from '../../contracts/types';
import type { AudioManager } from '../../audio/manager';
import { useAudioBusy } from '../../audio/use-audio-busy';
import {
  processAttempt,
  getInputMode,
  getHiddenCount,
  generateWordDisplay,
  createInitialProgress,
  sortWordsForLearning,
  findNextWord,
} from '../../core/learning';
import { generateMemoryAids, findTrickyPart } from '../../core/memory-aids';
import { MemoryAidDisplay } from './memory-aid-display';
import { wordListRepo } from '../../data/repositories/word-list-repo';
import { wordRepo } from '../../data/repositories/word-repo';
import { learningProgressRepo } from '../../data/repositories/learning-progress-repo';
import { activityProgressRepo } from '../../data/repositories/activity-progress-repo';

interface LearningScreenProps {
  profile: Profile;
  audioManager: AudioManager;
  /** The language a word's list is in, so a word is said in it; English when absent. */
  languageOfList?: (listId: string) => string;
  onBack: () => void;
  onWordMastered?: (wordId: string) => void;
}

interface LearningSessionState {
  words: Word[];
  progressMap: Map<string, WordLearningProgress>;
  currentWord: Word | null;
  totalWords: number;
  masteredCount: number;
}

/** Serialize the session state for auto-save */
function serializeState(state: LearningSessionState): Record<string, unknown> {
  const progressEntries: [string, Record<string, unknown>][] = [];
  state.progressMap.forEach((v, k) => {
    progressEntries.push([k, {
      ...v,
      lastAttemptAt: v.lastAttemptAt?.toISOString() ?? null,
      createdAt: v.createdAt instanceof Date ? v.createdAt.toISOString() : v.createdAt,
    }]);
  });

  return {
    words: state.words.map((w) => ({
      ...w,
      createdAt: w.createdAt instanceof Date ? w.createdAt.toISOString() : w.createdAt,
    })),
    progressEntries,
    currentWordId: state.currentWord?.id ?? null,
    totalWords: state.totalWords,
    masteredCount: state.masteredCount,
  };
}

/** Deserialize auto-saved session state */
function deserializeState(data: Record<string, unknown>): LearningSessionState {
  const raw = data as Record<string, unknown>;
  const words = (raw.words as Record<string, unknown>[]).map((w) => ({
    ...w,
    createdAt: new Date(w.createdAt as string),
  })) as unknown as Word[];

  const progressMap = new Map<string, WordLearningProgress>();
  const entries = raw.progressEntries as [string, Record<string, unknown>][];
  for (const [key, val] of entries) {
    progressMap.set(key, {
      ...val,
      lastAttemptAt: val.lastAttemptAt ? new Date(val.lastAttemptAt as string) : null,
      createdAt: new Date(val.createdAt as string),
    } as unknown as WordLearningProgress);
  }

  const currentWordId = raw.currentWordId as string | null;
  const currentWord = currentWordId
    ? words.find((w) => w.id === currentWordId) ?? null
    : null;

  return {
    words,
    progressMap,
    currentWord,
    totalWords: raw.totalWords as number,
    masteredCount: raw.masteredCount as number,
  };
}

/** Labels for each memory aid type, shown on the collapsible toggle button */
const HINT_LABELS: Record<string, string> = {
  phonetic: 'Sound It Out',
  pattern: 'Pattern Spotter',
  mnemonic: 'Memory Tricks',
};

/** Icons for each memory aid type, shown next to the toggle label */
const HINT_ICONS: Record<string, string> = {
  phonetic: '🔊', // speaker
  pattern: '🔍', // magnifying glass
  mnemonic: '💡', // light bulb
};

/** Collapsible wrapper for memory aid hints. Auto-expanded the first time a
 *  word is shown (kids rarely tap a closed hint), collapsible afterwards. */
function CollapsibleHints({
  label,
  icon,
  defaultExpanded = false,
  children,
}: {
  label: string;
  icon?: string;
  defaultExpanded?: boolean;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="w-full max-w-md mx-auto">
      <button
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between bg-sf-surface border border-sf-border rounded-xl px-4 py-2 text-sm font-medium text-sf-heading transition-colors hover:bg-sf-surface-hover"
        aria-expanded={expanded}
        aria-label={expanded ? `Hide ${label}` : `Show ${label}`}
      >
        <span>
          {icon && <span className="mr-1.5" aria-hidden="true">{icon}</span>}
          {label}
        </span>
        <span
          className="text-sf-muted transition-transform sf-duration-quick"
          style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
          aria-hidden="true"
        >
          &#9660;
        </span>
      </button>
      {expanded && (
        <div className="mt-2">
          {children}
        </div>
      )}
    </div>
  );
}

export function LearningScreen({
  profile,
  audioManager,
  languageOfList,
  onBack,
  onWordMastered,
}: LearningScreenProps) {
  const [sessionState, setSessionState] = useState<LearningSessionState | null>(null);
  const [resumePrompt, setResumePrompt] = useState<LearningSessionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [displayKey, setDisplayKey] = useState(0);
  const [testOutMode, setTestOutMode] = useState(false);

  const audioBusy = useAudioBusy(audioManager);

  // Guard against concurrent submissions (e.g. double-tapping "Check")
  const processingRef = useRef(false);

  // Track the previous word so we know when a new stage starts
  const prevWordRef = useRef<string | null>(null);
  const prevStageRef = useRef<number | null>(null);
  const audioManagerRef = useRef(audioManager);
  useEffect(() => { audioManagerRef.current = audioManager; }, [audioManager]);
  const languageOfListRef = useRef(languageOfList);
  useEffect(() => { languageOfListRef.current = languageOfList; }, [languageOfList]);
  /** The language a word is said in: its list's, English when the screen is not told. */
  const languageOf = useCallback((word: Word) => languageOfListRef.current?.(word.listId) ?? 'en', []);

  // Load words and progress on mount
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      // Check for saved progress first
      const saved = await activityProgressRepo.get(profile.id, 'learning');
      if (cancelled) return;

      if (saved) {
        const restored = deserializeState(saved.state);
        if (restored.currentWord) {
          // Recalculate stats against actual words to fix stale saved sessions
          const restoredWordIds = new Set(restored.words.map((w) => w.id));
          const validMastered = Array.from(restored.progressMap.values())
            .filter((p) => p.mastered && restoredWordIds.has(p.wordId)).length;
          restored.masteredCount = validMastered;
          restored.totalWords = restored.words.length;
          setResumePrompt(restored);
          setLoading(false);
          return;
        }
        await activityProgressRepo.clear(profile.id, 'learning');
      }

      // Load fresh data
      const freshState = await loadFreshState(profile.id, profile.settings.learningStrategy);
      if (cancelled) return;

      setSessionState(freshState);
      setLoading(false);

      if (!freshState.currentWord) {
        setIsComplete(true);
      }
    }

    loadData();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-play say+spell when word or stage changes
  useEffect(() => {
    if (!sessionState?.currentWord || isComplete) return;

    const wordId = sessionState.currentWord.id;
    const progress = sessionState.progressMap.get(wordId);
    const stage = progress?.stage ?? 0;
    const successes = progress?.consecutiveSuccesses ?? 0;

    const isNewWord = prevWordRef.current !== wordId;
    const isNewStage = prevStageRef.current !== null && prevStageRef.current !== stage;

    if (isNewWord || (isNewStage && successes === 0)) {
      sayAndSpell(audioManagerRef.current, sessionState.currentWord.text, languageOf(sessionState.currentWord));
    }

    prevWordRef.current = wordId;
    prevStageRef.current = stage;
  }, [sessionState?.currentWord?.id, sessionState?.progressMap, isComplete]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save session state
  useEffect(() => {
    if (sessionState && !isComplete && sessionState.currentWord) {
      activityProgressRepo.save(
        profile.id,
        'learning',
        serializeState(sessionState),
      );
    }
  }, [sessionState, isComplete, profile.id]);

  const handleResume = useCallback(() => {
    if (resumePrompt) {
      setSessionState(resumePrompt);
      setResumePrompt(null);
    }
  }, [resumePrompt]);

  const handleStartFresh = useCallback(async () => {
    await activityProgressRepo.clear(profile.id, 'learning');
    const freshState = await loadFreshState(profile.id, profile.settings.learningStrategy);
    setSessionState(freshState);
    setResumePrompt(null);
    if (!freshState.currentWord) {
      setIsComplete(true);
    }
  }, [profile.id, profile.settings.learningStrategy]);

  const handleTestOut = useCallback(() => {
    setTestOutMode(true);
    setDisplayKey((prev) => prev + 1);
  }, []);

  const handleCancelTestOut = useCallback(() => {
    setTestOutMode(false);
    setDisplayKey((prev) => prev + 1);
  }, []);

  const handleWordComplete = useCallback(
    async (correct: boolean) => {
      if (!sessionState?.currentWord) return;

      // Prevent concurrent submissions (double-tap guard)
      if (processingRef.current) return;
      processingRef.current = true;

      try {
        const isTestOut = testOutMode;

        const wordId = sessionState.currentWord.id;
        const wordListId = sessionState.currentWord.listId;
        let progress = sessionState.progressMap.get(wordId);

        if (!progress) {
          progress = createInitialProgress(profile.id, wordId, wordListId);
        }

        const updated = processAttempt(progress, { correct, testOut: isTestOut });

        // Exit test-out mode after attempt
        if (isTestOut) {
          setTestOutMode(false);
        }

        // Update local state FIRST (optimistic update) so UI advances immediately
        const newMap = new Map(sessionState.progressMap);
        newMap.set(wordId, updated);

        const newMastered = Array.from(newMap.values()).filter((p) => p.mastered).length;

        // Find next word
        const nextWord = findNextWord(sessionState.words, newMap);

        const newState: LearningSessionState = {
          ...sessionState,
          progressMap: newMap,
          currentWord: nextWord,
          masteredCount: newMastered,
        };

        setSessionState(newState);
        setDisplayKey((prev) => prev + 1);

        if (!nextWord) {
          setIsComplete(true);
        }

        // Notify parent if word just became mastered
        if (updated.mastered && !progress.mastered) {
          onWordMastered?.(wordId);
        }

        // Persist to DB in background (UI already updated above)
        try {
          await learningProgressRepo.save(updated);
        } catch {
          // DB save failed — UI already reflects the correct state;
          // the auto-save effect will persist the full session state as backup.
        }

        if (!nextWord) {
          await activityProgressRepo.clear(profile.id, 'learning');
        }
      } finally {
        processingRef.current = false;
      }
    },
    [sessionState, profile.id, testOutMode, onWordMastered],
  );

  const handleHearIt = useCallback(() => {
    console.log('[HearIt] tapped', {
      hasWord: !!sessionState?.currentWord,
      word: sessionState?.currentWord?.text,
      testOutMode,
      audioBusy: audioManager.isBusy(),
    });
    if (sessionState?.currentWord) {
      if (testOutMode) {
        sayWordOnly(audioManager, sessionState.currentWord.text, languageOf(sessionState.currentWord));
      } else {
        sayAndSpell(audioManager, sessionState.currentWord.text, languageOf(sessionState.currentWord));
      }
    }
  }, [sessionState, audioManager, testOutMode, languageOf]);

  // Speak a single syllable chunk (tap-to-hear in "Sound It Out")
  const handleSpeakChunk = useCallback((text: string) => {
    // a chunk of the word on show is said in the word's language
    sayWordOnly(audioManager, text, sessionState?.currentWord ? languageOf(sessionState.currentWord) : 'en');
  }, [audioManager, sessionState, languageOf]);

  // Derive current word display state — memoized so random blank positions
  // stay stable across re-renders (e.g. when audio busy state changes).
  const currentWord = sessionState?.currentWord ?? null;
  const currentProgress = currentWord
    ? sessionState?.progressMap.get(currentWord.id) ?? null
    : null;
  const wordDisplay = useMemo(() => {
    if (!currentWord) return null;

    const stage = currentProgress?.stage ?? 0;
    const successes = currentProgress?.consecutiveSuccesses ?? 0;
    const inputMode = getInputMode(stage, successes);
    const hiddenCount = getHiddenCount(stage, currentWord.text.length);
    const display = generateWordDisplay(currentWord.text, hiddenCount);

    return { stage, successes, inputMode, display, hiddenCount };
  }, [currentWord, currentProgress?.stage, currentProgress?.consecutiveSuccesses]);

  // Generate memory aids for the current word (memoized per word).
  // All three show at Stage 0; each rep auto-expands a different one:
  //   Rep 1 (successes=0): Phonetic breakdown — "Sound It Out"
  //   Rep 2 (successes=1): Pattern spotlight — "Pattern Spotter"
  //   Rep 3 (successes=2): Memory tricks — "Memory Tricks"
  const memoryAids = useMemo(() => {
    if (!currentWord) return null;
    return generateMemoryAids(currentWord.text);
  }, [currentWord]);

  const showMemoryAids = wordDisplay?.stage === 0 && !testOutMode;

  // The chunk of the word that doesn't sound the way it's written —
  // spotlighted in the word display while the full word is visible.
  const trickyPart = useMemo(
    () => (currentWord ? findTrickyPart(currentWord.text) : null),
    [currentWord],
  );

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
    const progressPercent = resumePrompt.totalWords > 0
      ? Math.round((resumePrompt.masteredCount / resumePrompt.totalWords) * 100)
      : 0;

    return (
      <div className="min-h-screen bg-sf-bg flex flex-col items-center justify-center p-6">
        <div className="max-w-sm md:max-w-xl w-full bg-sf-surface border border-sf-border rounded-2xl p-6 space-y-5">
          <h2 className="text-xl font-bold text-sf-heading text-center">
            Continue learning?
          </h2>
          <p className="text-sf-muted text-center text-sm">
            You have a learning session in progress — {resumePrompt.masteredCount} of{' '}
            {resumePrompt.totalWords} words learned ({progressPercent}%).
          </p>
          <div className="w-full bg-sf-track rounded-full h-2">
            <div
              className="bg-sf-track-fill h-2 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex flex-col gap-3">
            <button
              onClick={handleResume}
              className="w-full bg-sf-primary hover:bg-sf-primary-hover text-sf-primary-text font-bold py-3 px-6 rounded-xl transition-colors"
            >
              Continue
            </button>
            <button
              onClick={handleStartFresh}
              className="w-full bg-sf-surface border border-sf-border hover:bg-sf-surface-hover text-sf-heading font-medium py-3 px-6 rounded-xl transition-colors"
            >
              Start Fresh
            </button>
            <button
              onClick={onBack}
              className="text-sf-muted hover:text-sf-secondary text-sm underline"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Completion screen
  if (isComplete) {
    return (
      <div className="min-h-screen bg-sf-bg flex flex-col items-center justify-center p-6">
        <div className="max-w-sm md:max-w-xl w-full text-center space-y-6">
          <div className="w-24 h-24 mx-auto rounded-full bg-green-100 border-4 border-green-500 flex items-center justify-center">
            <span className="text-4xl">&#10003;</span>
          </div>
          <h2 className="text-2xl font-bold text-sf-heading">All Words Learned!</h2>
          <p className="text-sf-muted">
            You have learned all {sessionState?.totalWords ?? 0} words across your active lists.
            Practice to build mastery!
          </p>
          <button
            onClick={onBack}
            className="w-full bg-sf-primary hover:bg-sf-primary-hover text-sf-primary-text font-bold py-3 px-6 rounded-xl transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  if (!sessionState || !sessionState.currentWord || !wordDisplay) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-sf-bg">
        <p className="text-sf-text text-lg">No words to learn!</p>
        <button onClick={onBack} className="ml-4 text-sf-muted underline">
          Go Back
        </button>
      </div>
    );
  }

  const completionPercent = sessionState.totalWords > 0
    ? Math.round((sessionState.masteredCount / sessionState.totalWords) * 100)
    : 0;

  const stageLabels = ['Full Word', '⅓ Hidden', '⅔ Hidden', 'Audio Only'];

  // Narrowed here so the hint-list map callback can use it without
  // tripping null checks (TS doesn't carry narrowing into closures).
  const currentWordId = sessionState.currentWord.id;

  return (
    <div className="h-[100dvh] bg-sf-bg p-4 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={onBack}
          className="text-sf-muted hover:text-sf-secondary font-medium"
          aria-label="Go back"
        >
          Back
        </button>
        <div className="text-sm text-sf-muted">
          {sessionState.masteredCount} / {sessionState.totalWords} learned
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-sf-track rounded-full h-2 mb-3">
        <div
          className="bg-sf-track-fill h-2 rounded-full transition-all sf-duration-base"
          style={{ width: `${completionPercent}%` }}
        />
      </div>

      {/* Stage indicator */}
      <div className="text-center mb-2">
        {testOutMode ? (
          <span className="text-sm text-sf-primary bg-sf-surface border border-sf-primary rounded-full px-4 py-1.5 font-medium">
            Test Out — Spell the word to learn it
          </span>
        ) : (
          <span className="text-sm text-sf-secondary bg-sf-surface border border-sf-border rounded-full px-4 py-1.5">
            Stage {wordDisplay.stage + 1}: {stageLabels[wordDisplay.stage]} — Rep {wordDisplay.successes + 1}/3
          </span>
        )}
      </div>

      {/* Current word content. The outer div scrolls when content is taller
          than the screen; the inner div's auto margins center it when it's
          shorter. (justify-center on an overflowing flex column pushes
          content past the top edge, over the header.) */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
        <div className="m-auto w-full flex flex-col items-center gap-4 py-2">
        {/* Word display — hidden entirely during test-out */}
        {!testOutMode && wordDisplay.hiddenCount < sessionState.currentWord.text.length && (
          <div className="text-center">
            <p className="text-3xl font-bold text-sf-heading tracking-wider" aria-label="Word to learn">
              {wordDisplay.display.display.split('').map((char: string, i: number) => (
                <span
                  key={i}
                  className={
                    char === '_'
                      ? 'text-sf-muted'
                      : wordDisplay.stage === 0 &&
                          trickyPart !== null &&
                          i >= trickyPart.start &&
                          i < trickyPart.start + trickyPart.length
                        ? 'text-amber-600 dark:text-amber-400 underline decoration-2 underline-offset-4'
                        : 'text-sf-heading'
                  }
                >
                  {char === '_' ? '\u2009_\u2009' : char}
                </span>
              ))}
            </p>
            {/* Tricky-part spotlight — why the highlighted chunk is spelled that way */}
            {wordDisplay.stage === 0 && trickyPart && (
              <p className="text-sm text-sf-secondary mt-2 max-w-md mx-auto">
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  Tricky part:
                </span>{' '}
                {trickyPart.hint}
                {trickyPart.examples.length > 0 && (
                  <span className="text-sf-muted"> Also in: {trickyPart.examples.join(', ')}</span>
                )}
              </p>
            )}
          </div>
        )}

        {/* Memory aids — all three available at Stage 0, so the kid can
            revisit any of them on any rep. The rep's featured aid starts
            expanded (sounds → patterns → tricks); the others start collapsed. */}
        {showMemoryAids && memoryAids && (
          <div className="w-full max-w-md mx-auto flex flex-col gap-2">
            {memoryAids.map((aid, i) => (
              <CollapsibleHints
                key={`${currentWordId}-${wordDisplay.successes}-${aid.type}`}
                label={HINT_LABELS[aid.type]}
                icon={HINT_ICONS[aid.type]}
                defaultExpanded={i === wordDisplay.successes}
              >
                <MemoryAidDisplay
                  aid={aid}
                  onSpeakChunk={handleSpeakChunk}
                  audioBusy={audioBusy}
                />
              </CollapsibleHints>
            ))}
          </div>
        )}

        {/* Audio only indicator for stage 3 or test-out */}
        {(testOutMode || wordDisplay.hiddenCount >= sessionState.currentWord.text.length) && (
          <div className="text-center">
            <p className="text-sf-muted text-sm mb-2">Listen and spell:</p>
          </div>
        )}

        {/* Hear it button */}
        <button
          onClick={handleHearIt}
          disabled={audioBusy}
          className={`text-lg font-bold transition-colors bg-sf-surface border border-sf-border rounded-xl px-6 py-3 ${
            audioBusy
              ? 'opacity-50 cursor-not-allowed text-sf-muted'
              : 'text-sf-heading hover:text-sf-text'
          }`}
          aria-label={`Hear the word`}
        >
          Hear it
        </button>

        {/* Input component — always uses QWERTY keyboard */}
        <KeyboardInput
          key={`${testOutMode ? 'testout-' : ''}${sessionState.currentWord.id}-${displayKey}`}
          word={sessionState.currentWord.text}
          onComplete={handleWordComplete}
          tapTargetSize={profile.settings.tapTargetSize}
        />

        {/* Test Out / Cancel button */}
        {testOutMode ? (
          <button
            onClick={handleCancelTestOut}
            className="text-sf-muted hover:text-sf-secondary text-sm underline"
          >
            Cancel test out
          </button>
        ) : (
          <button
            onClick={handleTestOut}
            className="text-sf-secondary hover:text-sf-secondary-hover text-sm font-medium underline"
            aria-label="Test out of this word"
          >
            I already know this word
          </button>
        )}
        </div>
      </div>
    </div>
  );
}

// ─── Data Loading ───────────────────────────────────────────

async function loadFreshState(
  profileId: string,
  strategy: LearningStrategy,
): Promise<LearningSessionState> {
  // Fetch all active word lists
  const activeLists = await wordListRepo.getActive(profileId);

  // Fetch words for all active lists
  const wordArrays = await Promise.all(
    activeLists.map((list) => wordRepo.getByListId(list.id)),
  );
  const allWords = wordArrays.flat();

  // Order according to the profile's learning strategy
  const sortedWords = sortWordsForLearning(allWords, strategy);

  // Load all learning progress, filtered to active words only
  const progressList = await learningProgressRepo.getByProfileId(profileId);
  const activeWordIds = new Set(sortedWords.map((w) => w.id));
  const progressMap = new Map<string, WordLearningProgress>();
  for (const p of progressList) {
    if (activeWordIds.has(p.wordId)) {
      progressMap.set(p.wordId, p);
    }
  }

  const masteredCount = Array.from(progressMap.values()).filter((p) => p.mastered).length;
  const currentWord = findNextWord(sortedWords, progressMap);

  return {
    words: sortedWords,
    progressMap,
    currentWord,
    totalWords: sortedWords.length,
    masteredCount,
  };
}
