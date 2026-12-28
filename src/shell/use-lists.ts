// src/shell/use-lists.ts: the word lists, their words and the test results: which one a screen is on, and what saving,
// deleting, importing and recording do. The Shell's state, kept out of App.tsx.
import { useState, useCallback } from 'react';
import type { WordList, Word, TestResult, TestWordResult } from '../contracts/types';
import { wordListRepo } from '../data/repositories/word-list-repo';
import { wordRepo } from '../data/repositories/word-repo';
import { computeTestDemotion } from '../core/spaced-rep';
import { dayToDate } from '../core/calendar-day';
import { addWordsToList, cleanWordText } from '../features/word-lists/add-words';
import { forgetSettledPhotoImports } from '../features/word-lists/photo-import';
import type { QrWordListPayload } from '../features/word-lists/qr-codec';
import { afterSaved } from './after-write';
import { eventBus } from './services';
import type { Learner } from './use-learner';
import type { ViewId } from './worlds';

// No id: wordRepo.create makes it, so the stored row's is the only one there is.
function newWord(profileId: string, listId: string, text: string): Omit<Word, 'id'> {
  return {
    listId,
    profileId,
    text,
    phonemes: [],
    syllables: [],
    patterns: [],
    imageUrl: null,
    imageCached: false,
    createdAt: new Date(),
  };
}

export function useLists(learner: Learner, setView: (view: ViewId) => void) {
  const { activeProfile, allStats, refreshListData } = learner;
  const [editingList, setEditingList] = useState<WordList | null>(null);
  const [viewingList, setViewingList] = useState<WordList | null>(null);
  const [viewingTestResult, setViewingTestResult] = useState<TestResult | null>(null);
  const [practiceWordFilter, setPracticeWordFilter] = useState<Set<string> | null>(null);
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

  // Each choice above was made for one child (mw-r3lxnc9.112): another child drops them all as he opens, so Back cannot draw
  // the list, word or result of the child before (app-state's canShow asks only that a choice is there).
  const [chosenFor, setChosenFor] = useState(activeProfile?.id);
  if (chosenFor !== activeProfile?.id) {
    setChosenFor(activeProfile?.id);
    setEditingList(null);
    setViewingList(null);
    setViewingTestResult(null);
    setPracticeWordFilter(null);
    setSelectedWordId(null);
  }

  // Every handle* below rejects when what he asked for was not saved, and the screen that asked says so (mw-r3lxnc9.53). The lists are
  // read again either way, so the screen shows what is saved.
  const thenShow = useCallback(
    async <T,>(write: () => Promise<T>): Promise<T> => {
      try {
        return await write();
      } finally {
        await afterSaved(refreshListData);
      }
    },
    [refreshListData],
  );

  const handleSaveList = useCallback(
    async (name: string, words: string[], testDate: Date | null, _source?: string, language?: string) => {
      if (!activeProfile) return;

      await thenShow(async () => {
        if (editingList) {
          await wordListRepo.updateWithWords(editingList.id, {
            // Include language only if provided
            changes: { name, testDate, ...(language ? { language } : {}) },
            keep: words,
            addWords: () => addWordsToList({ listId: editingList.id, profileId: activeProfile.id, words }),
          });
          // Saving ends a photo import's 'Read on this device' note.
          await afterSaved(() => forgetSettledPhotoImports(editingList.id));
        } else {
          await wordListRepo.createWithWords(
            {
              profileId: activeProfile.id,
              name,
              language: language ?? 'en',
              testDate,
              createdAt: new Date(),
              source: 'manual',
              active: true,
              archived: false,
            },
            (listId) => addWordsToList({ listId, profileId: activeProfile.id, words }),
          );
        }
      });

      setEditingList(null);
      setView('word-lists');
    },
    [activeProfile, editingList, thenShow, setView],
  );

  // The editor's first photo for a new list: the list is saved with no words, and the editor goes on editing it.
  const handleCreatePhotoList = useCallback(
    async (name: string, testDate: Date | null, language: string): Promise<WordList> => {
      if (!activeProfile) throw new Error('No profile is open.');
      const list = await wordListRepo.create({
        profileId: activeProfile.id,
        name,
        language,
        testDate,
        createdAt: new Date(),
        source: 'camera',
        active: true,
        archived: false,
      });
      setEditingList(list);
      await afterSaved(refreshListData);
      return list;
    },
    [activeProfile, refreshListData],
  );

  const handleDeleteList = useCallback(
    async (listId: string) => {
      await thenShow(() => wordListRepo.delete(listId));
    },
    [thenShow],
  );

  const handleQrImport = useCallback(
    async (payload: QrWordListPayload) => {
      if (!activeProfile) return;

      await thenShow(async () => {
        // Check for an existing list with the same name to prevent duplicates
        const existingLists = await wordListRepo.getByProfileId(activeProfile.id);
        const duplicate = existingLists.find(
          (l) => !l.archived && l.name.trim().toLowerCase() === payload.n.trim().toLowerCase(),
        );

        if (duplicate) {
          // List already exists — just make sure it's active
          if (!duplicate.active) {
            await wordListRepo.update(duplicate.id, { active: true });
          }
          return;
        }

        const testDate = payload.t ? dayToDate(payload.t) : null;
        // The list and its words are saved as one: a half list would be taken for the whole one the next time, as its name is
        // what is matched.
        await wordListRepo.createWithWords(
          {
            profileId: activeProfile.id,
            name: payload.n,
            language: 'en',
            testDate,
            createdAt: new Date(),
            source: 'import',
            active: true,
            archived: false,
          },
          (listId) => addWordsToList({ listId, profileId: activeProfile.id, words: payload.w }),
        );
      });
      setView('word-lists');
    },
    [activeProfile, thenShow, setView],
  );

  const handleArchiveList = useCallback(
    async (listId: string) => {
      await thenShow(() => wordListRepo.archive(listId));
    },
    [thenShow],
  );

  const handleUnarchiveList = useCallback(
    async (listId: string) => {
      await thenShow(() => wordListRepo.unarchive(listId));
    },
    [thenShow],
  );

  const handleSaveTestResults = useCallback(
    async (wordResults: TestWordResult[], overridePercent: number | null) => {
      if (!activeProfile || !viewingList) return;
      const correctCount = wordResults.filter((w) => w.correct).length;
      const calculatedPercent = wordResults.length > 0
        ? Math.round((correctCount / wordResults.length) * 100)
        : 0;
      const finalPercent = overridePercent ?? calculatedPercent;

      // Demote words that were wrong on the test
      const demotions = wordResults
        .filter((w) => !w.correct)
        .flatMap(({ wordId }) => {
          const stats = allStats.find((s) => s.wordId === wordId);
          const changes = stats && computeTestDemotion(stats);
          return stats && changes ? [{ id: stats.id, changes }] : [];
        });

      // Archive the list automatically after recording results past test date
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const testDateNorm = viewingList.testDate ? new Date(viewingList.testDate) : null;
      if (testDateNorm) testDateNorm.setHours(0, 0, 0, 0);
      const past = testDateNorm !== null && testDateNorm.getTime() < now.getTime();

      const testResult = await thenShow(() =>
        wordListRepo.recordTest(
          {
            wordListId: viewingList.id,
            profileId: activeProfile.id,
            testDate: viewingList.testDate ?? new Date(),
            recordedAt: new Date(),
            wordResults,
            calculatedPercent,
            overridePercent,
            finalPercent,
          },
          demotions,
          past,
        ),
      );

      eventBus.emit({ type: 'test:recorded', payload: { testResult, wordListId: viewingList.id } });
      setViewingTestResult(testResult);
      setView('test-result-detail');
    },
    [activeProfile, viewingList, allStats, thenShow, setView],
  );

  const handleUpdateWord = useCallback(
    async (wordId: string, newText: string) => {
      await thenShow(() => wordRepo.update(wordId, { text: cleanWordText(newText) }));
    },
    [thenShow],
  );

  const handleDeleteWord = useCallback(
    async (wordId: string) => {
      await thenShow(() => wordRepo.delete(wordId));
    },
    [thenShow],
  );

  const handleAddWordToList = useCallback(
    async (text: string) => {
      if (!activeProfile || !viewingList) return;
      const word = newWord(activeProfile.id, viewingList.id, cleanWordText(text));
      await thenShow(() => wordListRepo.addWord(word));
    },
    [activeProfile, viewingList, thenShow],
  );

  return {
    editingList, setEditingList, viewingList, setViewingList, viewingTestResult, setViewingTestResult,
    practiceWordFilter, setPracticeWordFilter, selectedWordId, setSelectedWordId,
    handleSaveList, handleCreatePhotoList, handleDeleteList, handleQrImport, handleArchiveList, handleUnarchiveList,
    handleSaveTestResults, handleUpdateWord, handleDeleteWord, handleAddWordToList,
  };
}

export type Lists = ReturnType<typeof useLists>;
