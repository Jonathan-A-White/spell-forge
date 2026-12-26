// src/shell/screens/maths.tsx: the Maths world's screens: the flow over the open child's place in the maths graph (src/worlds/maths), and the screen of each table family, drawn
// from the registry (MATHS_FAMILIES; docs/kestrel-home.md, One screen for any family): a view that is a family's view draws TableFamilyScreen with that family, and no line here names
// one. Math reaches the times tables' screen by the button above it, by the tile on Home, and by "Practice the x4 table" after a wrong times fact (Drill, the row ringed).
// A family screen's "Make ×4 solid" holds an aim with the family's id (solid-round.ts) and opens Math, which takes it as it is drawn and asks only that table of that family.
// With a table of any family open, Math's heading row carries the focus selector (focus-switch.tsx): All math, and each family with a table open, which asks sets of 10 of its facts
// and nothing else. The focus and the setting of a set are the child's own, in his keep. A change of either remounts Math with a new flow: a living flow keeps its own copy of the
// keep and would save it over the change.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MathsDoor, MathsWorld as Maths, familiesOpen, focusedFamily, setFocus, setPoolOf, storageKeep, type MathsKept, type MathsWorldProps } from '../../worlds/maths';
import { FocusSwitch, type Focus } from '../../worlds/maths/focus-switch';
import { TableFamilyScreen } from '../../worlds/maths/TimesTables';
import { openLookup, openPractice } from '../../worlds/maths/practice-table';
import { clearAim, holdAim, openRedRound, openSolidRound, peekAim } from '../../worlds/maths/solid-round';
import { holdPlace } from '../../worlds/maths/times-tables-place';
import { MATHS_FAMILIES, TIMES, type MathsFamily } from '../../learn/maths';
import type { Earning } from '../../rewards';
import { useApp } from '../app-state';
import { rewards } from '../services';
import type { ViewId } from '../worlds';

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

/** A family's screen, as a view of the shell (a test holds that every family's `view` is one of VIEWS). */
const viewOf = (family: MathsFamily): ViewId => family.view as ViewId;

/**
 * `flow` and `forms` are the world's own (for a test that puts its own questions); the screen asks the child's own flow when they are absent. `families` is the registry the
 * family screens and the focus are read from: MATHS_FAMILIES when absent.
 */
export function MathsWorld({ view, flow, forms, families = MATHS_FAMILIES }: { view?: ViewId | null; families?: readonly MathsFamily[] } & Pick<MathsWorldProps, 'flow' | 'forms'>) {
  const { activeProfile, goBack, setView, coinBalance, allMastered } = useApp();
  // what Math says happened goes to the rewards for the open child; Math itself pays nothing
  const profileId = activeProfile?.id;
  const earn = useCallback((earning: Earning) => rewards.earn(profileId as string, earning), [profileId]);
  if (!activeProfile) return null;
  // keyed by child: another child starts from his own place
  if (view === 'maths-door') {
    return (
      <MathsDoor key={activeProfile.id} profileId={activeProfile.id} families={families} coins={coinBalance?.coins ?? 0} freePlay={allMastered} onOpen={setView} onBack={goBack} />
    );
  }
  const family = families.find((one) => one.view === view);
  if (family) {
    return (
      <TableFamilyScreen
        key={`${activeProfile.id}:${family.id}`}
        family={family}
        profileId={activeProfile.id}
        onMakeSolid={(table) => openSolidRound(table, setView, family.id)}
        onRedRows={(table) => openRedRound(table, setView, family.id)}
        earn={earn}
        onBack={goBack}
      />
    );
  }
  return <MathsAgain key={activeProfile.id} profileId={activeProfile.id} flow={flow} forms={forms} earn={earn} onBack={goBack} setView={setView} families={families} />;
}

type HomeProps = Pick<MathsWorldProps, 'profileId' | 'flow' | 'forms' | 'earn' | 'onBack'> & { setView: (view: ViewId) => void; families: readonly MathsFamily[] };

/** Math, drawn anew when a round on a table's red rows ends and the child asks for another: the aim is held again and Math is remounted, so it takes it as it is drawn. */
function MathsAgain(props: HomeProps) {
  const [again, setAgain] = useState(0);
  return (
    <MathsHome
      key={again}
      {...props}
      onAgain={(table, family) => {
        holdAim({ red: table, family: family.id });
        setAgain((n) => n + 1);
      }}
    />
  );
}

/** Math itself. It is a screen of its own, drawn anew each time Math opens, so the aim held for it is taken once, here, and a Math opened by hand asks what it always asked. */
function MathsHome({ profileId, flow, forms, earn, onBack, setView, families, onAgain }: HomeProps & { onAgain: (table: number, family: MathsFamily) => void }) {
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

  // the families with a table open, and the one in focus (a focus with no table of its family open is all of Math)
  const open = familiesOpen(kept, families);
  const focused = focusedFamily(kept, families);
  const focus: Focus = focused?.nodeId ?? null;
  const pool = setPoolOf(kept);
  // a given flow (a test's own questions) and a round aimed at one table are Math as they were; the focus asks sets of 10 of its family
  const sets = !aim && !flow && focused !== null;
  // the family of what Math asks: the aim's, else the family in focus, else the times tables
  const family = (aim ? families.find((one) => one.id === (aim.family ?? TIMES.id)) : focused) ?? TIMES;
  const change = async (next: Focus) => {
    await setFocus(keep, next);
    setKept(await keep.load());
  };
  const seeTables = () => setView(viewOf(family));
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
      family={family}
      onSeeTables={seeTables}
      onRedRows={(table) => onAgain(table, family)}
      onPractice={(place) => openPractice(place, setView, family)}
      onLookUp={(place) => openLookup(place, setView)}
      onOpenTable={(table) => {
        holdPlace({ mode: 'learn', table, ...(family.id === TIMES.id ? {} : { family: family.id }) });
        setView(viewOf(family));
      }}
      onBack={onBack}
      action={
        aim ? undefined : open.length > 0 && !flow ? (
          <FocusSwitch focus={focus} families={open} onChange={(next) => void change(next)} />
        ) : (
          // under 390 px the sides give way, so the two words stand on one line; no whitespace-nowrap: with his larger text they wrap rather than run off the page
          <button
            type="button"
            onClick={seeTables}
            style={TAP}
            className="px-1.5 min-[390px]:px-4 sf-control font-bold border border-sf-border bg-sf-surface text-sf-text active:scale-[0.97] transition-transform"
          >
            {TIMES.words.name}
          </button>
        )
      }
    />
  );
}
