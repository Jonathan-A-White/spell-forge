// src/worlds/grown-ups/times-tables-row.tsx: 'Math: Times tables', a row of the Grown-ups screen, and the same row for any table family (FamilyRow, one for each family
// of the registry; docs/kestrel-home.md, How today's times code maps onto it): the ticks open the family's tables under its own part of the keep, the focus switch is its node,
// and the set's pool and Time me are the child's, one setting for every family. TimesTablesRow is the row of the times tables, as it always was. A school teaches the tables one at a time, so
// the Math drill asks only the tables open for the child: ×1 first after a placement at Times tables, and the next in school order when the
// newest is solid. A grown-up ticks a table to open it (the child's school may be ahead or behind) or unticks it to close it; with none ticked
// Math mixes the tables as it always did. With a table ticked, three more controls show (each with its hint; with none ticked they cannot act, so
// they are not drawn): Only times tables in Math, what a set of 10 draws on, and Time me. Nothing here touches the network.

import { useEffect, useMemo, useState } from 'react';
import { TIMES, type MathsFamily, type SetPool } from '../../learn/maths';
import { settle, type Meets } from '../../learn/table-family';
import {
  dayOf as phoneDayOf,
  focusOf,
  setFocus,
  setOpenTables,
  setPoolOf,
  setSetPool,
  setTiming,
  storageKeep,
  storageMeetStore,
  timingOn,
  type FactStore,
  type FactsKept,
  type MathsKeep,
  type MathsKept,
} from '../maths';
import { familyFactStore, familyPartOf } from '../maths/family-store';
import { familyKind, lowerFirst } from '../maths/times-tables-list';
import { TimesTablesReport } from './times-tables-report';

export interface TimesTablesRowProps {
  profileId: string;
  /** The child's keep; the phone's own (localStorage) when absent. */
  keep?: MathsKeep;
  /** The child's facts and times; the phone's own (localStorage) when absent. */
  facts?: FactStore;
  /** The clock, for the line of facts due; the real one when absent. */
  now?: () => number;
}

export interface FamilyRowProps extends TimesTablesRowProps {
  /** The table family of the row; its facts are its own (`facts`, when given, are this family's). */
  family: MathsFamily;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

/** The four choices of what a set of 10 draws on, in the order of the design (docs/times-tables-path.md, The setting), each with its line. */
const POOLS: readonly { pool: SetPool; label: string; line: string }[] = [
  { pool: 'solid', label: 'Solid only', line: 'Tables you know.' },
  { pool: 'solid+frontier', label: 'Solid and frontier', line: 'Tables you know, and the ones you are learning.' },
  { pool: 'frontier', label: 'Frontier only', line: 'Just the tables you are learning.' },
  { pool: 'any', label: 'Any', line: 'Every table, even ones you have not met.' },
];

const ANY_WARNING = 'Any asks tables your child has not met. For most children that is too much.';

const dayOf = (ms: number): string => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

function Switch({ id, name, hint, note, on, onToggle }: { id: string; name: string; hint: string; note?: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-1">
        <span id={`${id}-name`} className="block text-sf-text font-semibold">
          {name}
        </span>
        <p id={`${id}-hint`} className="text-sm text-sf-muted">
          {hint}
        </p>
        {note !== undefined && <p className="text-sm text-sf-text">{note}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-name`}
        aria-describedby={`${id}-hint`}
        onClick={onToggle}
        className={`shrink-0 rounded-full border border-sf-border px-4 font-bold ${on ? 'bg-sf-primary text-sf-primary-text' : 'bg-sf-bg text-sf-text'}`}
        style={TAP}
      >
        <span aria-hidden="true">{on ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}

/** The row of the times tables: the row of a family, bound to the times family. */
export function TimesTablesRow(props: TimesTablesRowProps) {
  return <FamilyRow family={TIMES} {...props} />;
}

/** The ids of the times row are as they always were; another family's are its id before them, so that two rows on one screen never share one. */
const idsOf = (family: MathsFamily) => (name: string): string => (family.id === TIMES.id ? name : `${family.id}-${name}`);

export function FamilyRow({ family, profileId, keep: givenKeep, facts: givenFacts, now = Date.now }: FamilyRowProps) {
  const keep = useMemo(() => givenKeep ?? storageKeep(profileId), [givenKeep, profileId]);
  const facts = useMemo(() => givenFacts ?? familyFactStore(family, profileId), [givenFacts, family, profileId]);
  const meets = useMemo(() => storageMeetStore(profileId, family), [profileId, family]);
  const idOf = idsOf(family);
  const [open, setOpen] = useState(false);
  const [kept, setKept] = useState<MathsKept | null>(null);
  const [record, setRecord] = useState<{ kept: FactsKept; meets: Meets; at: number } | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    void Promise.all([keep.load(), facts.load(), meets.load()]).then(([loaded, all, met]) => {
      if (!alive) return;
      setKept(loaded);
      const at = now();
      // an answer given on another screen settles its check here as it does when Learn opens (mw-r3lxnc9.41); this screen only reads, so it is never saved
      setRecord({ kept: all, meets: settle(met, all.facts, at, phoneDayOf), at });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the clock is read once when the row opens
  }, [open, keep, facts, meets]);

  const toggle = async (table: number) => {
    const now = (kept === null ? undefined : familyPartOf(kept, family).tables) ?? [];
    await setOpenTables(keep, now.includes(table) ? now.filter((t) => t !== table) : [...now, table], family);
    setKept(await keep.load());
  };

  /** One write through the keep's own writer, then the row shows what the keep now holds. */
  const write = async (change: () => Promise<void>) => {
    await change();
    setKept(await keep.load());
  };

  const ticked = (kept === null ? undefined : familyPartOf(kept, family).tables) ?? [];
  // the focus is this family's when it names the family's node
  const focus = kept !== null && focusOf(kept) === family.nodeId;
  const chosen = kept === null ? null : setPoolOf(kept);
  const kind = familyKind(family);
  return (
    <section aria-labelledby={idOf('times-tables-title')} className="rounded-xl bg-sf-surface border border-sf-border p-4 space-y-3">
      <button
        type="button"
        id={idOf('times-tables-title')}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left text-sf-heading font-bold text-lg flex items-center justify-between"
        style={TAP}
      >
        <span>{`Math: ${family.words.name}`}</span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="space-y-3">
          <p className="text-sm text-sf-muted">
            School teaches one table at a time. Tick the tables your child has met: Math asks only those, and the next one opens by itself when the newest is solid.
          </p>
          {kept !== null && ticked.length === 0 && (
            <p className="text-sm text-sf-text">
              {family.id === TIMES.id ? 'No table is chosen yet, so Math mixes the tables from ×2 to ×10. Tick one to ask only the ones you pick.' : 'No table is chosen yet. Tick one to open it.'}
            </p>
          )}
          <ul className="grid grid-cols-3 gap-2">
            {family.tables.map((table) => (
              <li key={table}>
                <label className="flex items-center gap-2 px-3 rounded-lg bg-sf-bg border border-sf-border text-sf-text" style={TAP}>
                  <input type="checkbox" aria-label={`${family.words.short(table)} table`} checked={ticked.includes(table)} onChange={() => void toggle(table)} />
                  <span aria-hidden="true">{family.words.short(table)}</span>
                </label>
              </li>
            ))}
          </ul>
          {kept !== null && ticked.length > 0 && (
            <div className="space-y-4 pt-2">
              <Switch
                id={idOf('only-times-tables')}
                name={`Only ${lowerFirst(family.words.name)} in Math`}
                hint={`Math asks sets of ${kind} facts and nothing else.`}
                note={focus && kept.focusSince !== undefined ? `Turned on ${dayOf(kept.focusSince)}.` : undefined}
                on={focus}
                onToggle={() => void write(() => setFocus(keep, focus ? null : family.nodeId))}
              />
              <fieldset className="space-y-2">
                <legend className="text-sf-text font-semibold">Sets of 10 draw on</legend>
                <p id={idOf('set-pool-hint')} className="text-sm text-sf-muted">
                  Which tables the 10 questions of a set come from.
                </p>
                {POOLS.map(({ pool, label, line }) => (
                  <label key={pool} className="flex items-start gap-2 px-3 rounded-lg bg-sf-bg border border-sf-border text-sf-text" style={TAP}>
                    <input
                      type="radio"
                      name={idOf('set-pool')}
                      aria-label={label}
                      checked={chosen === pool}
                      onChange={() => void write(() => setSetPool(keep, pool))}
                    />
                    <span>
                      <span aria-hidden="true" className="block font-semibold">
                        {label}
                      </span>
                      <span className="block text-sm text-sf-muted">{line}</span>
                    </span>
                  </label>
                ))}
                {chosen === 'any' && (
                  <p role="note" className="text-sm text-sf-text">
                    {ANY_WARNING}
                  </p>
                )}
              </fieldset>
              <Switch
                id={idOf('time-me')}
                name="Time me"
                hint="Math times a set so a best can be beaten. Switch it off for no clock."
                on={timingOn(kept)}
                onToggle={() => void write(() => setTiming(keep, !timingOn(kept)))}
              />
            </div>
          )}
          {kept !== null && record !== null && <TimesTablesReport family={family} kept={record.kept} ticked={ticked} timing={timingOn(kept)} now={record.at} meets={record.meets} />}
        </div>
      )}
    </section>
  );
}
