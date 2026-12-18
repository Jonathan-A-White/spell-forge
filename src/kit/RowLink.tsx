// One row that opens a screen: the rows behind a door, a family's row (docs/kestrel-home.md section 5). At least 56 px tall; its words wrap and are never cut.
// Generic UI: it imports React and nothing of the app; the look comes from the CSS tokens and classes of src/index.css, by name.
import type { ReactNode } from 'react';

export interface RowLinkProps {
  title: string;
  detail?: string;
  icon?: ReactNode;
  /** A short word at the row's end, such as "7 coins". */
  trailing?: string;
  onOpen: () => void;
}

const LINE = { display: 'block' } as const;

export function RowLink({ title, detail, icon, trailing, onOpen }: RowLinkProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      style={{ minHeight: 'max(3.5rem, var(--sf-tap-target-size, 48px))' }}
      className="w-full min-w-0 flex items-center gap-2 px-3 py-2 text-left sf-card bg-sf-surface hover:bg-sf-surface-hover border border-sf-border text-sf-text active:scale-[0.99] transition-transform"
    >
      {icon && (
        <span aria-hidden="true" className="shrink-0 flex items-center justify-center text-xl">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]" style={LINE}>
        <span style={LINE} className="text-sf-heading sf-heading">
          {title}
        </span>
        {detail && (
          <span style={LINE} className="text-sf-secondary text-sm">
            {detail}
          </span>
        )}
      </span>
      {trailing && (
        <span className="shrink-0 max-w-[40%] break-words [overflow-wrap:anywhere] text-sf-secondary text-sm text-right" style={LINE}>
          {trailing}
        </span>
      )}
      <span aria-hidden="true" className="shrink-0 text-sf-muted text-xl">
        &rsaquo;
      </span>
    </button>
  );
}
