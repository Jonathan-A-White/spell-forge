// The heading row of a screen: the arrow, the h1 and one slot at the row's end (docs/kestrel-home.md section 5).
// Generic UI: it imports React and nothing of the app; the look comes from the CSS tokens and classes of src/index.css, by name.
import { useEffect, useRef, type ReactNode } from 'react';

export interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  /** The arrow's name; every screen of the app says "Go back". */
  backLabel?: string;
  /** One slot at the row's end. */
  action?: ReactNode;
  /** Move the focus to the h1 when the screen opens, so a screen reader announces the new screen. */
  focusOnOpen?: boolean;
}

export function ScreenHeader({ title, onBack, backLabel = 'Go back', action, focusOnOpen }: ScreenHeaderProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnOpen) heading.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 mb-4 min-w-0">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          style={{ minHeight: 'var(--sf-tap-target-size, 48px)', minWidth: 'var(--sf-tap-target-size, 48px)' }}
          className="shrink-0 px-2 -ml-2 rounded-lg text-sf-muted hover:text-sf-secondary"
          aria-label={backLabel}
        >
          <span aria-hidden="true">&larr;</span>
        </button>
      )}
      <h1 ref={heading} tabIndex={-1} className="min-w-[6rem] flex-1 text-sf-heading text-xl sf-heading break-words outline-none">
        {title}
      </h1>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}
