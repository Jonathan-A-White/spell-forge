// src/worlds/maths/focus-switch.tsx: the selector in Math's heading row (docs/times-tables-path.md, Part 2, Focus: Math asks only the times tables; docs/kestrel-home.md, How today's
// times code maps onto it): buttons in a group, "All math" and one for each table family with a table open, named by the family ("Times tables"), the pressed one what Math asks.
// A control of the screen's own row, never a strip above it: at the default sizes it keeps the row one line high at a phone's width. With his larger sizes, where the buttons do not fit side by side, they
// stand one under the other, each as wide as the selector, so the words stay whole and the page does not slide sideways; a button still too wide alone wraps its words (mw-r3lxnc9.83).
// One under the other, not side by side with wrapped words: at 360 px "All math" was then narrower than a 72 px tap target, with no room to widen it.
import { TIMES, type MathsFamily } from '../../learn/maths';

/** What Math asks: a family's node (its focus), or null for all of Math. */
export type Focus = string | null;

export const FOCUS_GROUP_LABEL = 'Math asks';
export const ALL_MATH_LABEL = 'All math';
export const TIMES_TABLES_FOCUS_LABEL = TIMES.words.name;

const TAP = { minHeight: 'var(--sf-tap-target-size)', minWidth: 'var(--sf-tap-target-size)' } as const;

/**
 * The selector: All math, then each of `families` (the families with a table open, in the registry's order; the times tables when absent). `focus` is the one pressed, `onChange` is
 * told the one he taps (never the one already pressed): null, or the family's node.
 */
export function FocusSwitch({ focus, families = [TIMES], onChange }: { focus: Focus; families?: readonly MathsFamily[]; onChange: (focus: Focus) => void }) {
  const choices: readonly { focus: Focus; label: string }[] = [{ focus: null, label: ALL_MATH_LABEL }, ...families.map((family) => ({ focus: family.nodeId, label: family.words.name }))];
  return (
    <div role="group" aria-label={FOCUS_GROUP_LABEL} className="flex flex-wrap gap-1">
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
            className={`grow px-1 sf-control text-xs font-bold border active:scale-[0.97] transition-transform ${on ? 'bg-sf-primary text-sf-primary-text border-sf-primary' : 'bg-sf-surface text-sf-text border-sf-border'}`}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  );
}
