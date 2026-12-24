// src/worlds/grown-ups/times-tables-report.tsx: what a grown-up sees of the times and the facts, under the ticks of 'Math: Times tables' (docs/times-tables-path.md, Part 2,
// Story 25; mw-g2cslw4.76). He is "interested [in] how many right ... and time". For each ticked table that has been timed: its best, its last five rounds (the count, the
// time, the day), newest first, and how many of its 13 facts are fast. One line says how many facts are due for a check (a count a child never sees: it would be a debt).
// "All the facts" opens the square of Story 23, and under it each fact to look at with its last five answers and its usual time. With Time me off no time is drawn (no best,
// no round, no usual time) and the facts still are. It shows no product, and it reads what it is given: it loads and writes nothing. It is the report of any table family (its
// `family`, the times tables when absent): its tables, rows and facts, named in its own words. Under it all, once Learn has taught a fact, 'New facts' (new-facts.tsx).
import { useState } from 'react';
import { FACT_KEEP, TIMES, factLevel, type MathsFamily } from '../../learn/maths';
import { allFacts, dueCount, tableFastCount, type Meets } from '../../learn/table-family';
import { FactSquare, MAX_LOOK_AT } from '../maths/fact-square';
import { LOOK_AGAIN_LABEL } from '../maths/fact-square-words';
import { factLabel, lowerFirst, secondsWords } from '../maths/times-tables-list';
import type { FactsKept, TimedRun } from '../maths';
import { NewFacts } from './new-facts';

export interface TimesTablesReportProps {
  /** The child's facts and the times of Time me (the fact store's value). */
  kept: FactsKept;
  /** The tables ticked in the row: only these show their times. */
  ticked: readonly number[];
  /** false when Time me is switched off: no time is drawn. */
  timing: boolean;
  /** The clock for the line of facts due, in ms since the epoch. */
  now: number;
  /** The table family whose facts these are; the times tables when absent. */
  family?: MathsFamily;
  /** The meetings with the facts Learn has taught; no 'New facts' when absent. */
  meets?: Meets;
}

const TAP = { minHeight: 'var(--sf-tap-target-size)' } as const;

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const dayOf = (ms: number): string => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** The line of facts due: 'No facts are due for a check.', '1 fact is due for a check.', '12 facts are due for a check.' */
function dueWords(due: number): string {
  if (due === 0) return 'No facts are due for a check.';
  return `${plural(due, 'fact', 'facts')} ${due === 1 ? 'is' : 'are'} due for a check.`;
}

/** A best as a grown-up reads it: the count and, with every answer right, the time ('Best: 13 of 13 in 41 seconds.'; 'Best: 12 of 13.' before that). */
function bestLine(best: TimedRun): string {
  return best.right < best.of ? `Best: ${best.right} of ${best.of}.` : `Best: ${best.right} of ${best.of} in ${secondsWords(best.ms)}.`;
}

/** One round: '13 of 13 in 41 seconds, November 3, 2026' (a round with a miss says its count and the day, and no time: time decides nothing below all right). */
function roundLine(run: TimedRun): string {
  return run.right < run.of ? `${run.right} of ${run.of}, ${dayOf(run.at)}` : `${run.right} of ${run.of} in ${secondsWords(run.ms)}, ${dayOf(run.at)}`;
}

/** The middle of a fact's last times, in seconds with a tenth ('3.2 seconds'); undefined when it has none. */
function usualTime(ms: readonly number[] | undefined): string | undefined {
  if (!ms || ms.length === 0) return undefined;
  const sorted = [...ms].sort((a, b) => a - b);
  const middle = sorted.length % 2 === 1 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  return `${(middle / 1000).toFixed(1)} seconds`;
}

function TableTimes({ table, kept, family }: { table: number; kept: FactsKept; family: MathsFamily }) {
  const times = kept.times[String(table)];
  if (!times || !times.best) return null;
  const runs = Array.isArray(times.runs) ? [...times.runs].reverse() : [];
  const fast = tableFastCount(family, table, kept.facts);
  return (
    <li data-testid={`times-${table}`} className="rounded-lg bg-sf-bg border border-sf-border p-3 space-y-1">
      <p className="text-sf-text font-semibold">{family.words.short(table)}</p>
      <p className="text-sm text-sf-text">{bestLine(times.best)}</p>
      <p className="text-sm text-sf-text">{`${fast} of its ${family.rows.length} facts are fast.`}</p>
      {runs.length > 0 && (
        <ol aria-label={`Last rounds of ${lowerFirst(family.words.table(table))}, newest first`} className="text-sm text-sf-muted list-decimal pl-5">
          {runs.map((run, index) => (
            <li key={`${run.at}-${index}`}>{roundLine(run)}</li>
          ))}
        </ol>
      )}
    </li>
  );
}

export function TimesTablesReport({ kept, ticked, timing, now, family = TIMES, meets }: TimesTablesReportProps) {
  const [square, setSquare] = useState(false);
  const timed = timing ? ticked.filter((table) => kept.times[String(table)]?.best) : [];
  const looking = allFacts(family).filter((key) => factLevel(kept.facts[key]) === 'look-again').slice(0, MAX_LOOK_AT);
  return (
    <div data-testid="times-report" className="space-y-3 pt-2">
      {timed.length > 0 && (
        <ul aria-label="Times of the ticked tables" className="space-y-2">
          {timed.map((table) => (
            <TableTimes key={table} table={table} kept={kept} family={family} />
          ))}
        </ul>
      )}
      <p data-testid="facts-due" className="text-sm text-sf-text">
        {dueWords(dueCount(family, kept.facts, now))}
      </p>
      <button
        type="button"
        aria-expanded={square}
        onClick={() => setSquare((v) => !v)}
        style={TAP}
        className="px-4 sf-control font-bold border border-sf-border bg-sf-surface text-sf-text"
      >
        All the facts
      </button>
      {square && (
        <div className="space-y-3">
          <FactSquare family={family} facts={kept.facts} />
          {looking.length > 0 && (
            <div className="space-y-1">
              <p className="text-sf-text font-bold">{LOOK_AGAIN_LABEL}</p>
              <ul className="space-y-1 text-sm text-sf-text">
                {looking.map((key) => {
                  const known = kept.facts[key];
                  const last = [...(known?.last ?? [])].slice(-FACT_KEEP.last).reverse();
                  const usual = timing ? usualTime(known?.ms) : undefined;
                  return (
                    <li key={key} data-fact={key}>
                      <span className="font-semibold">{factLabel(family, key)}</span>
                      {`: last answers, newest first: ${last.map((right) => (right ? 'right' : 'missed')).join(', ')}.`}
                      {timing && ` ${usual ? `Usual time ${usual}.` : 'No time yet.'}`}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
      {meets && <NewFacts family={family} meets={meets} facts={kept.facts} />}
    </div>
  );
}
