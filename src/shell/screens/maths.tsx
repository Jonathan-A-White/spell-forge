// src/shell/screens/maths.tsx: the Maths world's screens: the flow over the open child's place in the maths graph (src/worlds/maths), and the Times tables
// screen, which Math reaches by the button above it, by the tile on Home, and by "Practice the x4 table" after a wrong times fact (Drill, the row ringed).
// The Times tables list's "Make ×4 solid" holds an aim (solid-round.ts) and opens Math, which takes it as it is drawn and asks only that table.
import { useEffect, useState } from 'react';
import { MathsWorld as Maths, type MathsWorldProps } from '../../worlds/maths';
import { TimesTables } from '../../worlds/maths/TimesTables';
import { openLookup, openPractice } from '../../worlds/maths/practice-table';
import { clearAim, openSolidRound, peekAim } from '../../worlds/maths/solid-round';
import { holdPlace } from '../../worlds/maths/times-tables-place';
import { useApp } from '../app-state';
import type { ViewId } from '../worlds';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

/** `flow` and `forms` are the world's own (for a test that puts its own questions); the screen asks the child's own flow when they are absent. */
export function MathsWorld({ view, flow, forms }: { view?: ViewId | null } & Pick<MathsWorldProps, 'flow' | 'forms'>) {
  const { activeProfile, goBack, setView } = useApp();
  if (!activeProfile) return null;
  // keyed by child: another child starts from his own place
  if (view === 'times-tables') {
    return <TimesTables key={activeProfile.id} profileId={activeProfile.id} onMakeSolid={(table) => openSolidRound(table, setView)} onBack={goBack} />;
  }
  return <MathsHome key={activeProfile.id} profileId={activeProfile.id} flow={flow} forms={forms} onBack={goBack} setView={setView} />;
}

/** Math itself. It is a screen of its own, drawn anew each time Math opens, so the aim held for it is taken once, here, and a Math opened by hand asks what it always asked. */
function MathsHome({ profileId, flow, forms, onBack, setView }: Pick<MathsWorldProps, 'profileId' | 'flow' | 'forms' | 'onBack'> & { setView: (view: ViewId) => void }) {
  const [aim] = useState(() => peekAim());
  useEffect(() => {
    clearAim();
  }, []);
  return (
    <Maths
      profileId={profileId}
      flow={flow}
      forms={forms}
      aim={aim}
      onPractice={(place) => openPractice(place, setView)}
      onLookUp={(place) => openLookup(place, setView)}
      onOpenTable={(table) => {
        holdPlace({ mode: 'learn', table });
        setView('times-tables');
      }}
      onBack={onBack}
      action={
        aim ? undefined : (
          <button
            type="button"
            onClick={() => setView('times-tables')}
            style={TAP}
            className="px-4 sf-control font-bold border border-sf-border bg-sf-surface text-sf-text active:scale-[0.97] transition-transform"
          >
            Times tables
          </button>
        )
      }
    />
  );
}
