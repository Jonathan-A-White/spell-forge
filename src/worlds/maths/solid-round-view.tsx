// src/worlds/maths/solid-round-view.tsx — what "Make ×4 solid" draws on the Math screen (mw-g2cslw4.43): the promise, the steps to solid as small marks under the heading, and the
// panel the round ends on. The words are solid-round.ts's and the numbers are the flow's (`MathsRound`): nothing here writes a 4 or a 5.
import type { ReactNode } from "react";
import { TIMES } from "../../learn/maths";
import type { TableFamily } from "../../learn/table-family";
import { EarnedLine } from "../../features/rewards/EarnedLine";
import type { MathsRound } from "./maths-flow";
import { promiseLine, stepsLabel } from "./solid-round";
import type { SittingPaid } from "./use-sitting-paid";

/** The promise: '5 questions. 4 right makes ×4 solid.' */
/** The table is named in its family's words (times when absent). */
export function SolidPromise({ round, family = TIMES }: { round: MathsRound; family?: TableFamily }) {
  return (
    <p data-testid="solid-promise" className="text-sf-text text-sm mb-3">
      {promiseLine(round, family)}
    </p>
  );
}

/**
 * The steps to solid: `right` marks, `right` less the steps left of them filled. A filled mark is a tick in a green disc and an empty one an empty ring, so no two differ by colour
 * alone; the row is one image with one label in words.
 */
export function SolidMarks({ round, family = TIMES }: { round: MathsRound; family?: TableFamily }) {
  const filled = Math.max(0, Math.min(round.right, round.right - round.toGo));
  return (
    <div
      data-testid="solid-marks"
      role="img"
      aria-label={stepsLabel(round, filled, family)}
      className="flex gap-2 mb-3"
    >
      {Array.from({ length: round.right }, (_, i) => {
        const on = i < filled;
        return (
          <span
            key={i}
            data-testid="solid-mark"
            data-filled={on ? "true" : "false"}
            aria-hidden="true"
            className={`w-6 h-6 flex items-center justify-center rounded-full text-sm leading-none font-bold ${on ? "bg-green-600 text-white border-2 border-green-600" : "border-2 border-sf-border text-transparent"}`}
          >
            {on ? "✓" : ""}
          </span>
        );
      })}
    </div>
  );
}

/** The end of a round: the line, and the buttons that lead on (the table that opened; practice on a round that ends short). */
export function SolidEnd({
  line,
  paid,
  children,
}: {
  line: string;
  /** What the round's sitting paid, for the line under the end line; none is drawn when absent or nothing was paid. */
  paid?: SittingPaid | null;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 p-3 rounded-xl bg-sf-surface border border-sf-border">
      <p
        role="status"
        data-testid="solid-end"
        className="text-sf-heading text-xl font-bold"
      >
        {line}
      </p>
      {paid && <EarnedLine earned={paid} unitName={paid.unitName} />}
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
