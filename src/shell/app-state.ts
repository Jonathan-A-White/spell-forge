// src/shell/app-state.ts: the app's state. useAppState holds the whole app's state (the open child, his lists, where
// he is) and what the screens ask to be done, and hands it to the Shell and the screens through useApp().
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useBackButton } from '../hooks/use-back-button';
import { setSpeechVoice, useAudioBusy, warmUp as warmUpTts } from '../audio';
import { useTtsDebug } from '../audio/tts-debug-state';
import { useDebugMode } from '../debug';
import { startPhotoImportQueue } from '../features/word-lists/photo-import';
import { audioManager, ocrManager } from './services';
import { isKeptView, saveLastRoute } from './last-route';
import { deriveActive } from './derive';
import { useLearner } from './use-learner';
import { useLists } from './use-lists';
import { useProfileActions } from './use-profile-actions';
import { useBoot } from './use-boot';
import { HOME_VIEW, TRANSIENT_VIEWS, VIEWS, openView, viewRoute, type ViewId } from './worlds';

/** The screens drawn with no child open; a world draws nothing for any other without one (src/shell/screens/). */
const NO_CHILD_VIEWS: readonly ViewId[] = ['onboarding', 'profile-select', 'conversations', 'requests', 'share', 'about'];

export function useAppState() {
  const [view, setView] = useState<ViewId>('loading');
  const landingRef = useRef<ViewId | null>(null);

  const learner = useLearner(setView, landingRef);
  const lists = useLists(learner, setView);
  const profileActions = useProfileActions(learner, setView);
  const boot = useBoot(learner, setView, landingRef);
  const { activeProfile, refreshListData } = learner;
  const { setPracticeWordFilter, setEditingList, setViewingList, setViewingTestResult } = lists;

  // Photo imports waiting on the factory: one pass now, on 'online', and every 20 s while any waits.
  useEffect(() => startPhotoImportQueue({ ocrManager }), []);

  const audioBusy = useAudioBusy(audioManager);
  // One voice for the tutor and the spelling words: the open profile's Tutor voice.
  const tutorVoice = activeProfile?.settings.tutorVoice;
  useEffect(() => setSpeechVoice(tutorVoice), [tutorVoice]);
  const [ttsDebugEnabled, toggleTtsDebug] = useTtsDebug();
  const [debugModeEnabled, toggleDebugMode] = useDebugMode();

  // Prime the TTS engine on the first user interaction so Chrome Android
  // unlocks audio and loads voices before the user taps "Hear it".
  useEffect(() => {
    const handler = () => {
      warmUpTts();
      document.removeEventListener('click', handler, true);
      document.removeEventListener('touchstart', handler, true);
    };
    document.addEventListener('click', handler, true);
    document.addEventListener('touchstart', handler, true);
    return () => {
      document.removeEventListener('click', handler, true);
      document.removeEventListener('touchstart', handler, true);
    };
  }, []);

  const { selectedWordId, viewingList, viewingTestResult, editingList, practiceWordFilter } = lists;
  // A list to edit, and words chosen to practise, are let go when he leaves their screen by any way, so the next open
  // of a new list or of Practice is not given them.
  useEffect(() => {
    if (view !== 'list-editor' && editingList) setEditingList(null);
    if (view !== 'practice' && practiceWordFilter) setPracticeWordFilter(null);
  }, [view, editingList, practiceWordFilter, setEditingList, setPracticeWordFilter]);

  // The editor and Practice also open with no choice (a new list, every word), so their history entry says which it was.
  const choiceOf = useCallback(
    (name: string) => {
      if (name === 'list-editor') return editingList?.id;
      if (name === 'practice' && practiceWordFilter) return [...practiceWordFilter].sort().join();
      return undefined;
    },
    [editingList, practiceWordFilter],
  );

  // What Back and Forward may open: a screen this build has, with a child open where it draws from one, and the choice it
  // draws from still made (leaving or a reload drops it).
  const canShow = useCallback(
    (name: string, on?: string) => {
      const entry = VIEWS.find((v) => v.id === name);
      if (!entry || TRANSIENT_VIEWS.includes(entry.id)) return false;
      if (!activeProfile && !NO_CHILD_VIEWS.includes(entry.id)) return false;
      const choices: Partial<Record<ViewId, unknown>> = {
        'word-detail': selectedWordId,
        'word-list-detail': viewingList,
        'record-test-results': viewingList,
        'test-result-detail': viewingTestResult,
      };
      return on === choiceOf(entry.id) && (!(entry.id in choices) || !!choices[entry.id]);
    },
    [activeProfile, selectedWordId, viewingList, viewingTestResult, choiceOf],
  );
  // Where Back lands when it has nowhere else: Home, which needs a child, else the welcome or the choice of child.
  const restView: ViewId = activeProfile ? HOME_VIEW : learner.profiles.length > 0 ? 'profile-select' : 'onboarding';

  // Sync view state with browser history so the OS back button
  // navigates within the app instead of closing it.
  useBackButton(view, setView, restView, TRANSIENT_VIEWS as ViewId[], canShow, isKeptView, choiceOf(view));

  // Keep the place he is at, so a reopen lands there (declared after useBackButton: the entry is pushed first).
  useEffect(() => {
    if (!TRANSIENT_VIEWS.includes(view)) saveLastRoute(viewRoute(view));
  }, [view]);

  // Navigate back through browser history instead of hardcoding destinations.
  // Performs cleanup for the current view before navigating.
  const goBack = useCallback(() => {
    if (view === 'learning') {
      refreshListData();
    } else if (view === 'word-list-detail') {
      setViewingList(null);
    } else if (view === 'test-result-detail') {
      setViewingTestResult(null);
    }
    window.history.back();
  }, [view, refreshListData, setViewingList, setViewingTestResult]);

  /** Opens a screen by its id or route, the way a tutor "go" answer asks; false when there is no such screen. */
  const go = useCallback((id: string) => openView(id, setView), []);

  const [mountTime] = useState(Date.now);
  const derived = deriveActive(learner.wordLists, learner.allWords, learner.allStats, mountTime);

  return {
    view, setView, goBack, go, audioBusy, audioManager, ocrManager,
    ttsDebugEnabled, toggleTtsDebug, debugModeEnabled, toggleDebugMode,
    ...learner, ...lists, ...profileActions, ...boot, ...derived,
  };
}

export type AppState = ReturnType<typeof useAppState>;

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp needs an AppProvider above it.');
  return app;
}
