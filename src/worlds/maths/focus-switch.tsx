// src/worlds/maths/focus-switch.tsx: the selector in Math's heading row (docs/times-tables-path.md, Part 2, Focus: Math asks only the times tables): two buttons in a group, "All math" and
// "Times tables", the pressed one what Math asks. A control of the screen's own row, never a strip above it: it must keep the row one line high at a phone's width.
export type Focus = 'times-tables' | null;

export const FOCUS_GROUP_LABEL = 'Math asks';
export const ALL_MATH_LABEL = 'All math';
export const TIMES_TABLES_FOCUS_LABEL = 'Times tables';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

const CHOICES: readonly { focus: Focus; label: string }[] = [
  { focus: null, label: ALL_MATH_LABEL },
  { focus: 'times-tables', label: TIMES_TABLES_FOCUS_LABEL },
];

/** The two-position selector: `focus` is the one pressed, `onChange` is told the one he taps (never the one already pressed). */
export function FocusSwitch({ focus, onChange }: { focus: Focus; onChange: (focus: Focus) => void }) {
  return (
    <div role="group" aria-label={FOCUS_GROUP_LABEL} className="flex gap-1">
      {CHOICES.map((choice) => {
        const on = choice.focus === focus;
        return (
          <button
            key={choice.label}
            type="button"
            aria-pressed={on}
            onClick={() => {
              if (!on) onChange(choice.focus);
            }}
            style={TAP}
            className={`px-1 sf-control text-xs font-bold border active:scale-[0.97] transition-transform whitespace-nowrap ${on ? 'bg-sf-primary text-sf-primary-text border-sf-primary' : 'bg-sf-surface text-sf-text border-sf-border'}`}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  );
}
