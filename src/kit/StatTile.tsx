// A small count that may be a button: the shelf's tiles (docs/kestrel-home.md section 5). Its name is its words and its count ("Streak: 3 days").
// A button only when it has onOpen. At least 56 px tall; its words wrap and are never cut.
// Generic UI: it imports React and nothing of the app; the look comes from the CSS tokens and classes of src/index.css, by name.
import type { ReactNode } from 'react';

export interface StatTileProps {
  label: string;
  value: string;
  icon?: ReactNode;
  onOpen?: () => void;
}

const LINE = { display: 'block' } as const;
const SHAPE = 'w-full min-w-0 flex items-center gap-2 px-2 py-2 text-left sf-card bg-sf-surface border border-sf-border text-sf-text';

export function StatTile({ label, value, icon, onOpen }: StatTileProps) {
  const body = (
    <>
      {icon && (
        <span aria-hidden="true" className="shrink-0 flex items-center justify-center text-xl">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]" style={LINE}>
        <span style={LINE} className="text-sf-secondary text-sm">
          {label}
        </span>
        <span style={LINE} className="text-sf-heading sf-heading">
          {value}
        </span>
      </span>
    </>
  );
  const style = { minHeight: 'max(3.5rem, var(--sf-tap-target-size, 48px))' };
  if (onOpen) {
    return (
      <button type="button" onClick={onOpen} aria-label={`${label}: ${value}`} style={style} className={`${SHAPE} hover:bg-sf-surface-hover active:scale-[0.99] transition-transform`}>
        {body}
      </button>
    );
  }
  return (
    <div style={style} className={SHAPE}>
      {body}
    </div>
  );
}
