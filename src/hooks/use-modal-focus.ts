// src/hooks/use-modal-focus.ts: what a dialog that says aria-modal owes the keyboard (mw-g2cslw4.114, from the fact sheet of mw-g2cslw4.113): the focus moves into
// it as it opens, Tab goes round its own buttons and never out behind it, Escape closes it, and closing gives the focus back to what had it before.
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';

/** [ref, onKeyDown]: ref goes on the dialog's element, which also takes tabIndex={-1} so the focus can land on it, and onKeyDown on the same element. */
export type ModalFocus<T extends HTMLElement> = readonly [RefObject<T>, (event: ReactKeyboardEvent<T>) => void];

/** Tab goes round the dialog's own buttons: from the last to the first, Shift+Tab the other way, and from the dialog itself (where the focus lands on open) into it. */
function trapTab(event: ReactKeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return;
  const dialog = event.currentTarget;
  const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled])'));
  if (buttons.length === 0) return;
  const first = buttons[0];
  const last = buttons[buttons.length - 1];
  const here = document.activeElement;
  if (event.shiftKey && (here === first || here === dialog)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && here === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Call in the component that draws the dialog (mounted only while it is open); onClose is what Escape does. */
export function useModalFocus<T extends HTMLElement>(onClose: () => void): ModalFocus<T> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus();
    return () => opener?.focus();
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return [ref, trapTab];
}
