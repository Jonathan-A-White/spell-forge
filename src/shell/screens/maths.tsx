// src/shell/screens/maths.tsx: the Maths world's screens: the flow over the open child's place in the maths graph (src/worlds/maths), and the Times tables
// screen, which Math reaches by the button above it, by the tile on Home, and by "Practice the x4 table" after a wrong times fact (Drill, the row ringed).
// The Times tables list's "Make ×4 solid" holds an aim (solid-round.ts) and opens Math, which takes it as it is drawn and asks only that table.
// With a table open, Math's heading row carries the focus selector (focus-switch.tsx): All math, or Times tables, which asks sets of 10 times facts and nothing else. The focus and the
// setting of a set are the child's own, in his keep. A change of either remounts Math with a new flow: a living flow keeps its own copy of the keep and would save it over the change.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MathsDoor, MathsWorld as Maths, focusOf, setFocus, setPoolOf, storageKeep, type MathsKept, type MathsWorldProps } from '../../worlds/maths';
import { FocusSwitch, type Focus } from '../../worlds/maths/focus-switch';
import { TimesTables } from '../../worlds/maths/TimesTables';
import { openLookup, openPractice } from '../../worlds/maths/practice-table';
import { clearAim, holdAim, openRedRound, openSolidRound, peekAim } from '../../worlds/maths/solid-round';
import { holdPlace } from '../../worlds/maths/times-tables-place';
import { MATHS_FAMILIES } from '../../learn/maths';
import type { Earning } from '../../rewards';
import { useApp } from '../app-state';
import { rewards } from '../services';
import type { ViewId } from '../worlds';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

/** `flow` and `forms` are the world's own (for a test that puts its own questions); the screen asks the child's own flow when they are absent. */
export function MathsWorld({ view, flow, forms }: { view?: ViewId | null } & Pick<MathsWorldProps, 'flow' | 'forms'>) {
  const { activeProfile, goBack, setView, coinBalance, allMastered } = useApp();
  // what Math says happened goes to the rewards for the open child; Math itself pays nothing
  const profileId = activeProfile?.id;
  const earn = useCallback((earning: Earning) => rewards.earn(profileId as string, earning), [profileId]);
  if (!activeProfile) return null;
  // keyed by child: another child starts from his own place
  if (view === 'maths-door') {
    return (
      <MathsDoor key={activeProfile.id} profileId={activeProfile.id} families={MATHS_FAMILIES} coins={coinBalance?.coins ?? 0} freePlay={allMastered} onOpen={setView} onBack={goBack} />
    );
  }
  if (view === 'times-tables') {
    return <TimesTables key={activeProfile.id} profileId={activeProfile.id} onMakeSolid={(table) => openSolidRound(table, setView)} onRedRows={(table) => openRedRound(table, setView)} earn={earn} onBack={goBack} />;
  }
  return <MathsAgain key={activeProfile.id} profileId={activeProfile.id} flow={flow} forms={forms} earn={earn} onBack={goBack} setView={setView} />;
}

/** Math, drawn anew when a round on a table's red rows ends and the child asks for another: the aim is held again and Math is remounted, so it takes it as it is drawn. */
function MathsAgain(props: Pick<MathsWorldProps, 'profileId' | 'flow' | 'forms' | 'earn' | 'onBack'> & { setView: (view: ViewId) => void }) {
  const [again, setAgain] = useState(0);
  return (
    <MathsHome
      key={again}
      {...props}
      onRedRows={(table) => {
        holdAim({ red: table });
        setAgain((n) => n + 1);
      }}
    />
  );
}

/** Math itself. It is a screen of its own, drawn anew each time Math opens, so the aim held for it is taken once, here, and a Math opened by hand asks what it always asked. */
function MathsHome({ profileId, flow, forms, earn, onBack, setView, onRedRows }: Pick<MathsWorldProps, 'profileId' | 'flow' | 'forms' | 'earn' | 'onBack' | 'onRedRows'> & { setView: (view: ViewId) => void }) {
  const [aim] = useState(() => peekAim());
  useEffect(() => {
    clearAim();
  }, []);
  // what he keeps: the focus and the setting of a set, read when Math opens and read again after the selector writes
  const keep = useMemo(() => storageKeep(profileId ?? 'learner'), [profileId]);
  const [kept, setKept] = useState<MathsKept | null>(null);
  useEffect(() => {
    let alive = true;
    void keep.load().then((loaded) => {
      if (alive) setKept(loaded);
    });
    return () => {
      alive = false;
    };
  }, [keep]);
  if (kept === null) return null;

  const tableOpen = (kept.tables?.length ?? 0) > 0;
  const focus: Focus = tableOpen ? focusOf(kept) : null;
  const pool = setPoolOf(kept);
  // a given flow (a test's own questions) and a round aimed at one table are Math as they were; the focus asks sets of 10
  const sets = !aim && !flow && focus === 'times-tables';
  const change = async (next: Focus) => {
    await setFocus(keep, next);
    setKept(await keep.load());
  };
  const seeTables = () => setView('times-tables');
  return (
    <Maths
      // the key holds the focus and the setting: a change of either is a new flow
      key={`${focus ?? 'all'}:${pool}`}
      profileId={profileId}
      keep={keep}
      flow={flow}
      forms={forms}
      earn={earn}
      aim={aim ?? (sets ? { set: pool } : undefined)}
      onSeeTables={seeTables}
      onRedRows={onRedRows}
      onPractice={(place) => openPractice(place, setView)}
      onLookUp={(place) => openLookup(place, setView)}
      onOpenTable={(table) => {
        holdPlace({ mode: 'learn', table });
        setView('times-tables');
      }}
      onBack={onBack}
      action={
        aim ? undefined : tableOpen && !flow ? (
          <FocusSwitch focus={focus} onChange={(next) => void change(next)} />
        ) : (
          <button
            type="button"
            onClick={seeTables}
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
