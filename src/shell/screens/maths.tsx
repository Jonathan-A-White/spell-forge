// src/shell/screens/maths.tsx: the Maths world's screens: the flow over the open child's place in the maths graph (src/worlds/maths), and the Times tables
// screen, which Math reaches by the button above it, by the tile on Home, and by "Practice the x4 table" after a wrong times fact (Drill, the row ringed).
import { MathsWorld as Maths, type MathsWorldProps } from '../../worlds/maths';
import { TimesTables } from '../../worlds/maths/TimesTables';
import { openPractice } from '../../worlds/maths/practice-table';
import { useApp } from '../app-state';
import type { ViewId } from '../worlds';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

/** `flow` and `forms` are the world's own (for a test that puts its own questions); the screen asks the child's own flow when they are absent. */
export function MathsWorld({ view, flow, forms }: { view?: ViewId | null } & Pick<MathsWorldProps, 'flow' | 'forms'>) {
  const { activeProfile, goBack, setView } = useApp();
  if (!activeProfile) return null;
  // keyed by child: another child starts from his own place
  if (view === 'times-tables') return <TimesTables key={activeProfile.id} profileId={activeProfile.id} onBack={goBack} />;
  return (
    <div className="bg-sf-bg">
      <div className="max-w-lg mx-auto px-4 pt-4 flex justify-end">
        <button
          type="button"
          onClick={() => setView('times-tables')}
          style={TAP}
          className="px-4 sf-control font-bold border border-sf-border bg-sf-surface text-sf-text active:scale-[0.97] transition-transform"
        >
          Times tables
        </button>
      </div>
      <Maths
        key={activeProfile.id}
        profileId={activeProfile.id}
        flow={flow}
        forms={forms}
        onPractice={(place) => openPractice(place, setView)}
        onBack={goBack}
      />
    </div>
  );
}
