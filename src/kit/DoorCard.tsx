// One large button: a name and up to three lines (docs/kestrel-home.md section 5). Home's doors, and "Start Math" and "Start Practice" behind them.
// Its name is its title and then its lines in order (done, next, note); its icon is decoration. At least 88 px tall; the lines wrap and are never cut.
// Generic UI: it imports React and nothing of the app; the look comes from the CSS tokens and classes of src/index.css, by name.
import type { ReactNode } from 'react';

export interface DoorCardProps {
  title: string;
  icon?: ReactNode;
  done?: string;
  next?: string;
  note?: string;
  onOpen: () => void;
}

// display:block inline, so the title and each line are read apart even where no stylesheet is loaded
const LINE = { display: 'block' } as const;

export function DoorCard({ title, icon, done, next, note, onOpen }: DoorCardProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      style={{ minHeight: 'max(5.5rem, var(--sf-tap-target-size, 48px))' }}
      className="w-full min-w-0 flex items-center gap-2 px-3 py-3 text-left sf-card bg-sf-surface hover:bg-sf-surface-hover border border-sf-border text-sf-text active:scale-[0.99] transition-transform"
    >
      {icon && (
        <span aria-hidden="true" className="shrink-0 flex items-center justify-center text-xl">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]" style={LINE}>
        <span style={LINE} className="text-sf-heading sf-heading text-lg">
          {title}
        </span>
        {done && (
          <span style={LINE} className="text-sf-secondary">
            {done}
          </span>
        )}
        {next && (
          <span style={LINE} className="text-sf-secondary">
            {next}
          </span>
        )}
        {note && (
          <span style={LINE} className="text-sf-muted">
            {note}
          </span>
        )}
      </span>
      <span aria-hidden="true" className="shrink-0 text-sf-muted text-xl">
        &rsaquo;
      </span>
    </button>
  );
}
