// src/worlds/maths/TimesTables.tsx — The Times tables screen (Kestrel, mw-g2cslw4): the tables ×0 to ×12 in a list, each solid, learning or locked, and Learn on
// one table. What is open is the grown-up's: a table he has ticked (Grown-ups > Math: Times tables) is open, and the next opens by itself when the newest is
// solid; a table that is not open says what it waits for ("Opens when x3 is solid"). Tries are kept for a table, not a fact (maths-store.ts), so the chips
// (Any, Solid and frontier, Solid only) work on the list of tables, and every row of a table shares its standing. Learn is a study chart: the 13 facts of a
// table with their products, and a tap on a row says it out loud (the Governor's decision, 2026-12-03: Learn shows the products, and every tutor link lands in
// Drill). The standing of a table is learn-kit/table's (standingOf over the levels tableLevels reads from the keep); nothing new is stored.
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_EXTENT, type Extent, type Levels } from 'learn-kit/table';
import { sayWord } from '../../audio/speech';
import { useReportScreen } from '../../shell/report-screen';
import { tableLevels, tableNeed, timesTable } from '../../learn/maths';
import { storageKeep, type MathsKeep } from './maths-store';
import { CHIPS, CHIP_LABEL, TIMES_TABLES_SCREEN_NAME, opensWhen, say, standings, tablesShown } from './times-tables-list';
import { clearPlace, peekPlace } from './times-tables-place';

export interface TimesTablesProps {
  /** The child whose place in the tables is shown; needed when no `keep` is given. */
  profileId?: string;
  /** The child's keep; the phone's own (localStorage) when absent. */
  keep?: MathsKeep;
  /** Says a line out loud; the one speech engine's English voice when absent. */
  speak?: (text: string) => Promise<void>;
  onBack?: () => void;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;
const BUTTON = 'px-4 sf-control font-bold active:scale-[0.97] transition-transform';

export function TimesTables({ profileId, keep: givenKeep, speak, onBack }: TimesTablesProps) {
  const keep = useMemo(() => givenKeep ?? storageKeep(profileId ?? 'learner'), [givenKeep, profileId]);
  const [levels, setLevels] = useState<Levels | null>(null);
  const [extent, setExtent] = useState<Extent>(DEFAULT_EXTENT);
  // A place held for this screen (a tutor's "go" to one table) opens it on Learn; a screen opened by hand shows the list.
  const [learning, setLearning] = useState<number | null>(() => {
    const place = peekPlace();
    return place.mode === 'learn' && place.table !== undefined ? place.table : null;
  });

  useEffect(() => {
    let alive = true;
    void keep.load().then((kept) => {
      if (alive) setLevels(tableLevels(kept));
    });
    return () => {
      alive = false;
    };
  }, [keep]);

  // The place is taken once: it is let go as the screen is drawn (peeked above, so a render drawn twice reads it twice).
  useEffect(() => {
    clearPlace();
  }, []);

  useReportScreen(TIMES_TABLES_SCREEN_NAME, learning === null ? ['Choosing a times table'] : [`Studying the ${learning} times table`]);

  const back = () => (learning === null ? onBack?.() : setLearning(null));

  return (
    <div className="min-h-screen bg-sf-bg p-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <button onClick={back} style={TAP} className="px-3 -ml-3 rounded-lg text-sf-muted hover:text-sf-secondary" aria-label="Go back">
            &larr;
          </button>
          <h1 className="text-sf-heading text-xl font-bold">{learning === null ? TIMES_TABLES_SCREEN_NAME : `The ${learning} times table`}</h1>
        </div>

        {levels === null && <p className="text-sf-muted">One moment...</p>}

        {levels !== null && learning === null && (
          <TableList levels={levels} extent={extent} onExtent={setExtent} onLearn={setLearning} />
        )}
        {levels !== null && learning !== null && <Learn table={learning} speak={speak} />}
      </div>
    </div>
  );
}

function TableList({ levels, extent, onExtent, onLearn }: { levels: Levels; extent: Extent; onExtent: (extent: Extent) => void; onLearn: (table: number) => void }) {
  const standing = standings(levels, extent);
  const shown = tablesShown(standing, extent);
  const noneOpen = [...standing.keys()].every((table) => levels.get(tableNeed(table)) === 'notYet');
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            aria-pressed={chip === extent}
            onClick={() => onExtent(chip)}
            style={TAP}
            className={`${BUTTON} border border-sf-border ${chip === extent ? 'bg-sf-primary text-sf-primary-text' : 'bg-sf-surface text-sf-text'}`}
          >
            {CHIP_LABEL[chip]}
          </button>
        ))}
      </div>

      {noneOpen && <p className="text-sf-muted text-sm">No table is open yet. A grown-up can open one in Grown-ups.</p>}
      {shown.length === 0 && <p role="status" className="text-sf-text">No table is solid yet.</p>}

      <ul aria-label="Times tables" className="flex flex-col gap-2">
        {shown.map((table) => {
          const open = standing.get(table) === 'open';
          const solid = levels.get(tableNeed(table)) === 'solid';
          return (
            <li
              key={table}
              data-testid={`table-${table}`}
              className="flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-sf-surface border border-sf-border"
            >
              <div className="flex flex-col">
                <span className="text-sf-heading font-bold text-lg">×{table}</span>
                {open ? (
                  <span className="text-sf-text text-sm">{solid ? 'Solid' : 'Learning'}</span>
                ) : (
                  <span className="text-sf-muted text-sm">
                    {standing.get(table) === 'notYet' ? 'Not yet' : 'Locked'}
                    {': '}
                    {opensWhen(table, levels)}
                  </span>
                )}
              </div>
              {open && (
                <button
                  type="button"
                  onClick={() => onLearn(table)}
                  aria-label={`Learn the ×${table} table`}
                  style={TAP}
                  className={`${BUTTON} bg-sf-primary text-sf-primary-text`}
                >
                  Learn
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Learn({ table, speak }: { table: number; speak?: (text: string) => Promise<void> }) {
  const rows = useMemo(() => timesTable(table).rows, [table]);
  const sayIt = speak ?? ((text: string) => sayWord(text, 'en'));
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sf-muted text-sm">Tap a row to hear it.</p>
      <ul aria-label={`The ${table} times table`} className="flex flex-col gap-2">
        {rows.map((row) => {
          const product = row.cells[0].form;
          return (
            <li key={row.label}>
              <button
                type="button"
                onClick={() => void sayIt(say(row.label, product))}
                style={TAP}
                className="w-full flex items-center justify-between gap-3 px-4 rounded-xl bg-sf-surface border border-sf-border text-sf-text active:scale-[0.99] transition-transform"
              >
                <span className="text-lg font-bold">{row.label}</span>
                <span className="text-lg">= {product}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
