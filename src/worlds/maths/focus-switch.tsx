// src/worlds/maths/focus-switch.tsx: the selector in Math's heading row (docs/times-tables-path.md, Part 2, Focus: Math asks only the times tables; docs/kestrel-home.md, How today's
// times code maps onto it): buttons in a group, "All math" and one for each table family with a table open, named by the family ("Times tables"), the pressed one what Math asks.
// A control of the screen's own row, never a strip above it: it must keep the row one line high at a phone's width.
import { TIMES, type MathsFamily } from '../../learn/maths';

/** What Math asks: a family's node (its focus), or null for all of Math. */
export type Focus = string | null;

export const FOCUS_GROUP_LABEL = 'Math asks';
export const ALL_MATH_LABEL = 'All math';
export const TIMES_TABLES_FOCUS_LABEL = TIMES.words.name;

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

/**
 * The selector: All math, then each of `families` (the families with a table open, in the registry's order; the times tables when absent). `focus` is the one pressed, `onChange` is
 * told the one he taps (never the one already pressed): null, or the family's node.
 */
export function FocusSwitch({ focus, families = [TIMES], onChange }: { focus: Focus; families?: readonly MathsFamily[]; onChange: (focus: Focus) => void }) {
  const choices: readonly { focus: Focus; label: string }[] = [{ focus: null, label: ALL_MATH_LABEL }, ...families.map((family) => ({ focus: family.nodeId, label: family.words.name }))];
  return (
    <div role="group" aria-label={FOCUS_GROUP_LABEL} className="flex gap-1">
      {choices.map((choice) => {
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
