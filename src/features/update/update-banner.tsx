// src/features/update/update-banner.tsx: a quiet bar for the grown-up, shown while a newer build waits (pwa-kit/app-update).
// It is a plain block in the page's flow above the screen, never an overlay, and it is mounted only on the grown-up
// screens (updateBarShownOn): a child in the Tutor or a game never sees it. Later hides it until the next page load.
// 'stuck' (he tapped, the page reloaded, the old version would not let go) has nothing to tap: the bar is the plain words
// alone, and the kit ends it by itself (mw-mr4xgrw.109).
import { useState } from 'react';
import { applyUpdate, useUpdateState } from 'pwa-kit/app-update';
import { updateBarShownOn } from './update-views';

export const UPDATE_STUCK_WORDS = 'Close the app and open it again to finish the update.';

/** Both buttons are at least the tap target high (tests/unit/app-update.test.tsx). */
const TAP_HIGH = 'min-h-[var(--sf-tap-target-size,48px)]';

const BAR_CLASS = 'flex items-center justify-center gap-3 px-3 py-2 text-sm bg-sf-primary text-sf-primary-text';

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
      <span>A new version of Kestrel is ready.</span>
      <button
        type="button"
        onClick={applyUpdate}
        disabled={updating}
        className={`${TAP_HIGH} bg-white text-sf-primary font-bold px-3 py-1 rounded-lg whitespace-nowrap disabled:opacity-70`}
      >
        {updating ? 'Updating…' : 'Update now'}
      </button>
      {updating ? null : (
        <button type="button" onClick={() => setDismissed(true)} className={`${TAP_HIGH} opacity-70 hover:opacity-100 px-2 py-1`}>
          Later
        </button>
      )}
    </div>
  );
}
