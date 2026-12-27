// src/features/said/said-line.tsx: the one sentence a screen says about something he asked it to keep, under the control that asked.
import type { ReactNode } from 'react';

/** A failure is an alert; what went well is a status. */
export function SaidLine({ failed, children }: { failed: boolean; children: ReactNode }) {
  return (
    <p role={failed ? 'alert' : 'status'} className="text-sf-heading font-medium break-words">
      {children}
    </p>
  );
}
