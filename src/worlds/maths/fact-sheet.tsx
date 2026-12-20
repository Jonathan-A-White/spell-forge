// src/worlds/maths/fact-sheet.tsx: the sheet one tap on the square opens (mw-g2cslw4.107): the fact in large type, its level, how right he has been as ✓ and ✕, how quick, and one
// next step by level (its words are fact-sheet-words.ts). It is for motivation and direction and is kept small on purpose: a few short lines, no table. It writes nothing; closing it
// leaves the square as it was, ready for another tap. The one button that is not Close opens the fact's table in Drill with the row ringed (the square's onLook).
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { FactKnown, FactRules } from '../../learn/maths';
import type { TableFamily } from '../../learn/table-family';
import type { PracticeTable } from './practice-table';
import { factSheetWords } from './fact-sheet-words';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

export interface FactSheetProps {
  /** The fact's key ('7x8'). */
  fact: string;
  /** What he has shown of it. */
  known: FactKnown | undefined;
  /** The table to open for a Look again or New fact, when one is open and a way in is given. */
  place?: PracticeTable | null;
  onLook?: (place: PracticeTable) => void;
  onClose: () => void;
  rules?: FactRules;
  /** The fact's family, which writes it; times when absent. */
  family?: TableFamily;
}

/** Tab goes round the sheet's own buttons: from the last to the first, Shift+Tab the other way, and from the sheet itself (where the focus lands on open) into it. */
function trapTab(event: ReactKeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'Tab') return;
  const sheet = event.currentTarget;
  const buttons = Array.from(sheet.querySelectorAll<HTMLElement>('button:not([disabled])'));
  if (buttons.length === 0) return;
  const first = buttons[0];
  const last = buttons[buttons.length - 1];
  const here = document.activeElement;
  if (event.shiftKey && (here === first || here === sheet)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && here === last) {
    event.preventDefault();
    first.focus();
  }
}

/** The sheet of one fact, at the foot of the screen over a veil that closes it when tapped. */
export function FactSheet({ fact, known, place = null, onLook, onClose, rules, family }: FactSheetProps) {
  const words = factSheetWords(fact, known, rules, family);
  const sheet = useRef<HTMLDivElement>(null);
  // The focus moves into the sheet as it opens, so a keyboard or screen reader user is in it and not left on the square behind the veil.
  useEffect(() => sheet.current?.focus(), []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div data-testid="fact-sheet-veil" className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div
        ref={sheet}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`${words.title}, ${words.levelWord}`}
        data-testid="fact-sheet"
        data-level={words.level}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={trapTab}
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        className="flex w-full flex-col gap-3 rounded-t-2xl outline-none border border-sf-border bg-sf-surface p-4 text-sf-text"
      >
        <div className="flex items-baseline justify-between gap-3">
          <p data-testid="fact-sheet-title" className="text-sf-heading text-3xl font-bold">
            {words.title}
          </p>
          <p data-testid="fact-sheet-level" className="text-lg font-bold">
            {words.levelWord}
          </p>
        </div>
        {words.marks.length > 0 && (
          <p data-testid="fact-sheet-marks" role="img" aria-label={words.marksLabel} className="flex gap-2 text-xl font-bold">
            {words.marks.map((mark, i) => (
              <span key={i} aria-hidden="true" className={mark === '✓' ? 'text-green-700' : 'text-red-600'}>
                {mark}
              </span>
            ))}
          </p>
        )}
        <p data-testid="fact-sheet-right">{words.right}</p>
        <div data-testid="fact-sheet-speed" className="flex flex-col">
          {words.speed.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        {words.next.length > 0 && (
          <div data-testid="fact-sheet-next" className="flex flex-col font-bold">
            {words.next.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
        {words.drill && place && onLook && (
          <button
            type="button"
            data-testid="fact-sheet-drill"
            onClick={() => onLook(place)}
            style={TAP}
            className="px-4 sf-control font-bold border border-sf-border bg-sf-primary text-sf-primary-text active:scale-[0.97] transition-transform"
          >
            {words.drill}
          </button>
        )}
        <button type="button" onClick={onClose} style={TAP} className="px-4 sf-control font-bold border border-sf-border bg-sf-surface text-sf-text">
          Close
        </button>
      </div>
    </div>
  );
}
