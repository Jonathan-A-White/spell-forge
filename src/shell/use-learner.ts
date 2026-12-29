// src/shell/use-learner.ts: the open child and everything loaded for him (words, stats, lists, streak, coins, test
// results), and the actions that change it as he practises. The Shell's state, kept out of App.tsx.
import { useState, useEffect, useCallback, useRef, type MutableRefObject } from 'react';
import type {
  Profile,
  WordList,
  Word,
  WordStats,
  WordLearningProgress,
  SessionLog,
  StreakData,
  CoinBalance,
  TestResult,
} from '../contracts/types';
import { wordRepo } from '../data/repositories/word-repo';
import { statsRepo } from '../data/repositories/stats-repo';
import { wordListRepo } from '../data/repositories/word-list-repo';
import { streakRepo } from '../data/repositories/streak-repo';
import { learningProgressRepo } from '../data/repositories/learning-progress-repo';
import { testResultRepo } from '../data/repositories/test-result-repo';
import { spendCoinForGame, getCoinBalance, allWordsAtLeastBucket } from '../core/spaced-rep';
import { applySettings, validateSettings } from '../accessibility/settings';
import { rewardTracker, monsterCollection } from '../features/rewards';
import { useOnPhotoImportSettled } from '../features/word-lists/photo-import';
import { themeEngine } from '../themes';
import { storageKeep } from '../worlds/maths/maths-store';
import { storageFactStore } from '../worlds/maths/fact-store';
import { owedEarnings } from '../worlds/maths/maths-earnings';
import { eventBus, rewards, setBusProfile } from './services';
import { landingView } from './landing';
import type { Earned } from '../rewards';
import { sumEarned } from '../features/rewards/earned-words';
import { WordNotSaved } from '../features/practice/use-sitting-earned';
import type { ViewId } from './worlds';

/**
 * Spelling's two steps of a set, each paid once through the rewards: every active word learning, then every active word
 * familiar. Their once ids are the reasons their coin rows have always had, so a step paid before is not paid again.
 */
async function earnSpellingSteps(profileId: string, activeStats: WordStats[], activeWordCount: number): Promise<Earned[]> {
  const paid: Earned[] = [];
  if (activeWordCount === 0) return paid;
  if (allWordsAtLeastBucket(activeStats, activeWordCount, 'learning')) {
    paid.push(await rewards.earn(profileId, {
      kind: 'step', subject: 'spelling', label: 'All words reached Learning stage', once: 'all-learning',
    }));
  }
  if (allWordsAtLeastBucket(activeStats, activeWordCount, 'familiar')) {
    paid.push(await rewards.earn(profileId, {
      kind: 'step', subject: 'spelling', label: 'All words reached Familiar stage', once: 'all-familiar',
    }));
  }
  return paid;
}

/**
 * What he already holds in Math, paid once: the tables solid now and the facts fast now, put through the rewards with the once ids Math itself uses, so the ledger pays
 * each the first time and never again (docs/kestrel-home.md, 'What he already holds is paid, once'). A keep or facts that cannot be read pay nothing; no refusal stops a load.
 */
async function earnMathsHeld(profileId: string): Promise<void> {
  try {
    const [kept, facts] = await Promise.all([storageKeep(profileId).load(), storageFactStore(profileId).load()]);
    for (const earning of owedEarnings(kept, facts)) await rewards.earn(profileId, earning);
  } catch {
    // what he holds is paid at the next open
  }
}

export function useLearner(setView: (view: ViewId) => void, landingRef: MutableRefObject<ViewId | null>) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [archivedProfiles, setArchivedProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [allWords, setAllWords] = useState<Word[]>([]);
  const [allStats, setAllStats] = useState<WordStats[]>([]);
  const [wordLists, setWordLists] = useState<WordList[]>([]);
  const [streakData, setStreakData] = useState<StreakData | null>(null);
  const [learningProgress, setLearningProgress] = useState<WordLearningProgress[]>([]);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  // The child the rows above are held for: the last one opened. What is read for another child is never put in them
  // (mw-r3lxnc9.146). A ref, so selectProfile stays one function and the boot runs once.
  const heldFor = useRef<string | null>(null);

  const selectProfile = useCallback(async (profile: Profile) => {
    const safeSettings = validateSettings(profile.settings ?? {});
    const safeProfile = { ...profile, settings: safeSettings };
    setActiveProfile(safeProfile);
    setBusProfile(safeProfile);
    applySettings(safeSettings);
    themeEngine.applyThemePalette(profile.themeId ?? 'dragon-forge');
    // Another child: nothing of the one before is his, even when his own rows cannot be read
    if (heldFor.current !== profile.id) {
      heldFor.current = profile.id;
      setAllWords([]);
      setAllStats([]);
      setWordLists([]);
      setStreakData(null);
      setLearningProgress([]);
      setTestResults([]);
      setCoinBalance(null);
    }
    try {
      localStorage.setItem('sf-last-profile', profile.id);
    } catch {
      // storage full or refused: the next open only asks who is learning
    }

    try {
      // Before the stats are read: a word added before mw-r3lxnc9.105 has its row under no word's id. A mend that fails is tried
      // at the next load.
      await statsRepo.mendProfile(profile.id).catch(() => undefined);

      const [words, stats, lists, streak, lp, tr] = await Promise.all([
        wordRepo.getByProfileId(profile.id),
        statsRepo.getByProfileId(profile.id),
        wordListRepo.getByProfileId(profile.id),
        streakRepo.get(profile.id),
        learningProgressRepo.getByProfileId(profile.id),
        testResultRepo.getByProfileId(profile.id),
      ]);

      // Restore theme progress (creature growth, milestones) from IndexedDB
      await Promise.all([
        rewardTracker.hydrateProfile(profile.id),
        monsterCollection.hydrateProfile(profile.id),
      ]);

      // Another child may have been opened while these were read
      if (heldFor.current === profile.id) {
        setAllWords(words);
        setAllStats(stats);
        setWordLists(lists);
        setStreakData(streak);
        setLearningProgress(lp);
        setTestResults(tr);
      }

      // Pay any step of the set that was reached but never paid (the rewards pay each once)
      const activeLists = lists.filter((l) => l.active && !l.archived);
      const activeListIds = new Set(activeLists.map((l) => l.id));
      const activeWords = words.filter((w) => activeListIds.has(w.listId));
      const activeWordIds = new Set(activeWords.map((w) => w.id));
      const activeStats = stats.filter((s) => activeWordIds.has(s.wordId));
      await earnSpellingSteps(profile.id, activeStats, activeWords.length);
      // What he already holds in Math, after Spelling's own: each is paid once, so a second load pays nothing
      await earnMathsHeld(profile.id);
      const balance = await getCoinBalance(profile.id);
      if (heldFor.current === profile.id) setCoinBalance(balance);
    } catch {
      // If loading profile data fails, proceed with what is held: empty for another child, his own for the same one
    }

    // Where he lands: a share waiting for the tutor, or the screen he was on when he left, else the front door (Home while the licence is known to be missing).
    setView(landingRef.current ?? landingView());
    landingRef.current = null;
    eventBus.emit({ type: 'profile:switched', payload: { profileId: profile.id } });
  }, [setView, landingRef]);

  const handleSessionEnd = useCallback(
    async (log: SessionLog) => {
      if (!activeProfile) return undefined;
      // The rewards write the log, count the day and feed the creature; the streak shown follows streak:updated.
      const earned = await rewards.earn(activeProfile.id, {
        kind: 'sitting',
        subject: 'spelling',
        answered: log.wordsAttempted,
        right: log.wordsCorrect,
        startedAt: log.startedAt.getTime(),
        endedAt: (log.endedAt ?? new Date()).getTime(),
        endReason: log.endReason,
        engagementScore: log.engagementScore,
      });
      eventBus.emit({ type: 'session:ended', payload: { sessionLog: log } });
      // what was paid, for the line at the sitting's end
      return earned;
    },
    [activeProfile],
  );

  const handleStatsUpdate = useCallback(
    async (updated: WordStats): Promise<Earned | undefined> => {
      if (!activeProfile) return undefined;
      // everything this word was paid, for the line at the sitting's end
      const paid: Earned[] = [];
      // Check if word just transitioned to mastered
      const previous = allStats.find((s) => s.id === updated.id);
      const justMastered = updated.currentBucket === 'mastered'
        && previous?.currentBucket !== 'mastered'
        && previous?.currentBucket !== 'review';

      try {
        await statsRepo.update(updated.id, updated);
      } catch (error) {
        // told apart from a failed pay below: only this one means the word was not kept
        throw new WordNotSaved(error);
      }
      setAllStats((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s)),
      );

      // A right word feeds the creature (the rewards price it by the theme)
      const correct = updated.consecutiveCorrect > 0;
      if (correct) {
        paid.push(await rewards.earn(activeProfile.id, { kind: 'right', subject: 'spelling' }));
      }
      const lastTechnique = updated.techniqueHistory.length > 0
        ? updated.techniqueHistory[updated.techniqueHistory.length - 1]
        : null;
      eventBus.emit({
        type: 'word:attempted',
        payload: {
          wordId: updated.wordId,
          correct,
          technique: lastTechnique?.techniqueId ?? 'letter-bank',
          responseTimeMs: lastTechnique?.responseTimeMs ?? 0,
          struggled: lastTechnique?.struggled ?? false,
        },
      });

      // A word mastered is one item proved: paid each time it reaches mastered, as it always has (no once)
      if (justMastered) {
        const word = allWords.find((w) => w.id === updated.wordId);
        paid.push(await rewards.earn(activeProfile.id, {
          kind: 'mastered', subject: 'spelling', label: `Mastered "${word?.text ?? 'word'}"`, wordId: updated.wordId,
        }));
      }

      // Check for all-learning and all-familiar milestones
      const updatedStats = allStats.map((s) => (s.id === updated.id ? updated : s));
      const lists = wordLists.filter((l) => l.active && !l.archived);
      const listIds = new Set(lists.map((l) => l.id));
      const wordsInActiveLists = allWords.filter((w) => listIds.has(w.listId));
      const wordIds = new Set(wordsInActiveLists.map((w) => w.id));
      const statsForActive = updatedStats.filter((s) => wordIds.has(s.wordId));

      // The steps of the set, each paid once (the rewards' ledger reads the coin rows, not session refs)
      paid.push(...(await earnSpellingSteps(activeProfile.id, statsForActive, wordsInActiveLists.length)));
      return sumEarned(paid);
    },
    [activeProfile, allStats, allWords, wordLists],
  );

  const refreshListData = useCallback(async () => {
    if (!activeProfile) return;
    const [updatedWords, updatedStats, updatedLists, updatedLp, updatedCoins, updatedTr] = await Promise.all([
      wordRepo.getByProfileId(activeProfile.id),
      statsRepo.getByProfileId(activeProfile.id),
      wordListRepo.getByProfileId(activeProfile.id),
      learningProgressRepo.getByProfileId(activeProfile.id),
      getCoinBalance(activeProfile.id),
      testResultRepo.getByProfileId(activeProfile.id),
    ]);
    if (heldFor.current !== activeProfile.id) return;
    setAllWords(updatedWords);
    setAllStats(updatedStats);
    setWordLists(updatedLists);
    setLearningProgress(updatedLp);
    setCoinBalance(updatedCoins);
    setTestResults(updatedTr);
  }, [activeProfile]);

  // What the rewards paid shows at once: the balance when coins are earned, the streak when it is kept.
  useEffect(() => {
    if (!activeProfile) return;
    const profileId = activeProfile.id;
    let open = true;
    const offCoins = eventBus.on('coins:earned', (event) => {
      if (event.type !== 'coins:earned' || event.payload.profileId !== profileId) return;
      void getCoinBalance(profileId).then((balance) => {
        if (open && heldFor.current === profileId) setCoinBalance(balance);
      });
    });
    const offStreak = eventBus.on('streak:updated', (event) => {
      if (event.type !== 'streak:updated' || event.payload.profileId !== profileId) return;
      setStreakData(event.payload);
    });
    return () => {
      open = false;
      offCoins();
      offStreak();
    };
  }, [activeProfile]);

  // Refresh data when the app regains focus (e.g. switching back from another
  // tab or resuming a PWA) so that changes made elsewhere are visible.
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        refreshListData();
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [refreshListData]);

  // A photo import that settles has landed its words: reload the lists so they show.
  useOnPhotoImportSettled(() => void refreshListData());

  // When a word completes learning mode, promote it to 'familiar' in spaced-rep
  const handleWordMasteredInLearning = useCallback(async (wordId: string) => {
    if (!activeProfile) return;

    // Initialize or promote the word's spaced-rep stats to 'familiar' bucket
    const existing = await statsRepo.getByWordId(wordId);
    if (existing) {
      // Only promote if the word hasn't already reached familiar or higher through practice
      if (existing.currentBucket === 'new' || existing.currentBucket === 'learning') {
        await statsRepo.update(existing.id, { currentBucket: 'familiar' });
      }
    } else {
      // Create initial stats at familiar bucket
      await statsRepo.create({
        wordId,
        profileId: activeProfile.id,
        lastAsked: null,
        timesAsked: 0,
        timesWrong: 0,
        timesStruggledRight: 0,
        timesEasyRight: 0,
        consecutiveCorrect: 0,
        consecutiveWrong: 0,
        longestCorrectStreak: 0,
        currentBucket: 'familiar',
        nextReviewDate: new Date(),
        difficultyScore: 0.5,
        techniqueHistory: [],
      });
    }

    // Refresh stats in state so dashboard reflects the change
    const refreshedStats = await statsRepo.getByProfileId(activeProfile.id);
    if (heldFor.current === activeProfile.id) setAllStats(refreshedStats);
  }, [activeProfile]);

  // Coin spending for game access
  const handleSpendCoin = useCallback(async (): Promise<boolean> => {
    if (!activeProfile) return false;
    const result = await spendCoinForGame(activeProfile.id);
    if (result) {
      if (heldFor.current === activeProfile.id) setCoinBalance(result);
      eventBus.emit({
        type: 'coins:spent',
        payload: { profileId: activeProfile.id, amount: 1, reason: 'game-play' },
      });
      return true;
    }
    return false;
  }, [activeProfile]);

  return {
    profiles, setProfiles, archivedProfiles, setArchivedProfiles, activeProfile, setActiveProfile,
    allWords, allStats, setAllStats, wordLists, streakData, learningProgress, coinBalance, testResults,
    selectProfile, handleSessionEnd, handleStatsUpdate, refreshListData, handleWordMasteredInLearning, handleSpendCoin,
  };
}

export type Learner = ReturnType<typeof useLearner>;
