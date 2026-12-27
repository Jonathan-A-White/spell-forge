// src/features/update/update-banner.tsx: a quiet bar for the grown-up, shown while a newer build waits (pwa-kit/app-update).
// It is a plain block in the page's flow above the screen, never an overlay, and it is mounted only on the grown-up
// screens (updateBarShownOn): a child in the Tutor or a game never sees it. Later hides it until the next page load.
// 'stuck' (he tapped, the page reloaded, the old version would not let go) has nothing to tap: the bar is the plain words
// alone, and the kit ends it by itself (mw-mr4xgrw.109).
import { useState } from 'react';
import { applyUpdate, useUpdateState } from 'pwa-kit/app-update';
import { updateBarShownOn } from './update-views';

export const UPDATE_STUCK_WORDS = 'Close the app and open it again to finish the update.';

const BAR_CLASS = 'flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 py-2 text-sm bg-sf-primary text-sf-primary-text';

export function UpdateBanner({ view }: { view: string }) {
  const state = useUpdateState();
  const [dismissed, setDismissed] = useState(false);
  if (state === 'none' || dismissed || !updateBarShownOn(view)) return null;
  if (state === 'stuck') {
    return (
      <div role="status" className={`${BAR_CLASS} text-center`}>
        <span>{UPDATE_STUCK_WORDS}</span>
      </div>
    );
  }
  const updating = state === 'updating';
  return (
    <div role="status" className={BAR_CLASS}>
      {/* The sentence beside the buttons while it has 7rem to stand in; with large text the buttons go under it (mw-r3lxnc9.95). */}
      <span className="grow basis-28 max-w-max">A new version of Kestrel is ready.</span>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={applyUpdate}
          disabled={updating}
          className="sf-tap-high bg-white text-sf-primary font-bold px-3 py-1 rounded-lg whitespace-nowrap disabled:opacity-70"
        >
          {updating ? 'Updating…' : 'Update now'}
        </button>
        {updating ? null : (
          <button type="button" onClick={() => setDismissed(true)} className="sf-tap-high opacity-70 hover:opacity-100 px-2 py-1">
            Later
          </button>
        )}
      </div>
    </div>
  );
}
