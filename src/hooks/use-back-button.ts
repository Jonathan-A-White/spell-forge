// src/hooks/use-back-button.ts — Sync app view state with browser history
// Prevents the OS/browser back button from closing the app when on the home screen.

import { useEffect, useRef, useCallback } from 'react';

/** What this app writes on a history entry (src/shell/last-route.ts adds `i`, its place in the trail). */
type Entry = { sfView?: string; i?: number; sfReloaded?: boolean; sfOn?: string };

/** The entry given another screen's name: the choice it was drawn from was the old screen's, so it is let go. */
function renamed(entry: Entry, sfView: string): Entry {
  const kept: Entry = { ...entry, sfView };
  delete kept.sfOn;
  return kept;
}

/**
 * Maps the app's state-based navigation to `window.history` so
 * the browser / OS back button navigates within the app instead
 * of leaving it entirely.
 *
 * Views listed in `transientViews` (e.g. loading screens) are never
 * pushed to history so the back button skips over them.
 *
 * When the user is on the home screen and presses back, the hook
 * re-pushes a history entry so the app stays open.
 *
 * An entry may name a screen that cannot be drawn: one an older build left, or
 * one whose choice is gone. `canShow` judges it; such an entry is renamed to
 * home where it lies (a pushed one would bring Back to it again).
 *
 * Where one screen is opened with a choice or without (a list to edit or a new
 * one), `choice` names what the current view is drawn from. It is written on the
 * view's entry, and handed to `canShow` when Back or Forward reaches it.
 *
 * A reload on a screen `isKept` refuses lands him on a kept one, with the history
 * still there: its entry is renamed to that screen, and so are the entries right
 * under it that cannot be drawn, so Back does not send him Home from it.
 */
export function useBackButton<V extends string>(
  view: V,
  setView: (v: V) => void,
  homeView: V,
  transientViews: V[] = [],
  canShow: (name: string, on?: string) => boolean = () => true,
  isKept: (name: string) => boolean = () => true,
  choice?: string,
) {
  const historySeeded = useRef(false);
  /** Where a reload left him: the lowest entry renamed to the screen it landed him on. */
  const reloaded = useRef<{ i: number; view: V } | null>(null);

  // After Back or Forward the entry already names the view (handlePopstate sees to it), so nothing is pushed then.
  useEffect(() => {
    // Don't push transient views (loading, db-blocked, etc.) into history.
    if (transientViews.includes(view)) {
      return;
    }

    if (!historySeeded.current) {
      // A cold open already rebuilt the history under this view (src/shell/last-route.ts), and a reload kept it: its guard is there.
      const current = window.history.state as Entry | null;
      if (current?.sfView && current.sfView !== '__guard__' && typeof current.i === 'number') {
        const landed = current.sfView !== view && !isKept(current.sfView) && isKept(view);
        if (landed) window.history.replaceState({ ...renamed(current, view), sfReloaded: true }, '');
        // sfReloaded: a second reload finds the entry already renamed.
        if (landed || (current.sfReloaded && current.sfView === view)) reloaded.current = { i: current.i, view };
        if (landed || current.sfView === view) {
          historySeeded.current = true;
          return;
        }
      }
      // First real (non-transient) view — seed history with a guard entry
      // underneath so that pressing back on the home screen triggers
      // popstate instead of navigating away from the app.
      window.history.replaceState({ sfView: '__guard__' }, '');
      window.history.pushState({ sfView: view, sfOn: choice }, '');
      historySeeded.current = true;
    } else {
      const currentState = window.history.state as Entry | null;
      if (currentState?.sfView !== view) {
        window.history.pushState({ sfView: view, sfOn: choice }, '');
      } else if (choice !== undefined && currentState.sfOn !== choice) {
        // A choice made while on the screen (a new list saved by its first photo) marks the entry; one let go there does not.
        window.history.replaceState({ ...currentState, sfOn: choice }, '');
      }
    }
  }, [view, transientViews, isKept, choice]);

  const handlePopstate = useCallback(
    (event: PopStateEvent) => {
      const state = event.state as Entry | null;

      if (state?.sfView && state.sfView !== '__guard__') {
        const from = reloaded.current;
        if (canShow(state.sfView, state.sfOn)) {
          if (from && state.i !== undefined && state.i < from.i) reloaded.current = null;
          setView(state.sfView as V);
        } else if (from && state.i === from.i - 1 && canShow(from.view)) {
          reloaded.current = { i: state.i, view: from.view };
          setView(from.view);
          window.history.replaceState({ ...renamed(state, from.view), sfReloaded: true }, '');
        } else {
          setView(homeView);
          window.history.replaceState(renamed(state, homeView), '');
        }
      } else {
        // Hit the guard entry or left the app's history — stay on home
        // and re-push so subsequent back presses are caught too.
        setView(homeView);
        window.history.pushState({ sfView: homeView }, '');
      }
    },
    [setView, homeView, canShow],
  );

  useEffect(() => {
    window.addEventListener('popstate', handlePopstate);
    return () => window.removeEventListener('popstate', handlePopstate);
  }, [handlePopstate]);
}
