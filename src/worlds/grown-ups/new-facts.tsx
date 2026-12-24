// src/worlds/grown-ups/new-facts.tsx: 'New facts', the section under the times tables report that says how much it takes to get a fact to stick (docs/make-it-stick.md,
// screen 9): how many Learn has taught him, how many were there the next day, how many have stuck and in how many sittings. Drawn only once a fact has a meeting. It
// reads what it is given (the meetings and the fact records) and writes nothing.
import { useId } from 'react';
import { allFacts, stuck, type FactMeets, type FactRecords, type Meets, type TableFamily } from '../../learn/table-family';
import { factLabel } from '../maths/times-tables-list';
import { SIT_BY_HIM, metLine, sittingsLine, stuckLine } from './new-facts-words';

/** The sittings a fact was taught in: the meetings kept and the older ones dropped from them. */
const sittingsIn = (met: FactMeets): number => met.before + met.meetings.length;

/** What the latest next day asked of a fact said, or undefined while it has had none. A fact being taught again keeps it until its new check. */
const nextDay = (met: FactMeets) => [...met.meetings].reverse().find((meeting) => meeting.next !== undefined)?.next;

/** The commonest of the numbers, the smaller of two as common; undefined for none. */
function commonest(numbers: readonly number[]): number | undefined {
  const times = new Map<number, number>();
  for (const n of numbers) times.set(n, (times.get(n) ?? 0) + 1);
  return [...times].sort(([a, howA], [b, howB]) => howB - howA || a - b)[0]?.[0];
}

export function NewFacts({ family, meets, facts }: { family: TableFamily; meets: Meets; facts: FactRecords }) {
  const titleId = useId();
  const met = allFacts(family).flatMap((key) => {
    const kept = meets.facts[key];
    return kept && kept.meetings.length > 0 ? [{ key, kept }] : [];
  });
  if (met.length === 0) return null;
  const days = met.map(({ kept }) => nextDay(kept));
  const stuckOnes = met.filter(({ key, kept }) => stuck(kept, facts[key]));
  // the first in the family's order, of those with as many
  const most = met.reduce((best, one) => (sittingsIn(one.kept) > sittingsIn(best.kept) ? one : best));
  const lines = [
    metLine(met.length, days.filter((day) => day !== undefined).length, days.filter((day) => day === 'held').length),
    stuckLine(stuckOnes.length),
    sittingsLine(commonest(stuckOnes.map(({ kept }) => sittingsIn(kept))), { fact: factLabel(family, most.key), sittings: sittingsIn(most.kept) }),
    SIT_BY_HIM,
  ].filter((line): line is string => line !== undefined);
  return (
    <section aria-labelledby={titleId} className="space-y-1">
      <h3 id={titleId} className="text-sf-text font-bold">
        New facts
      </h3>
      {lines.map((line) => (
        <p key={line} className="text-sm text-sf-text">
          {line}
        </p>
      ))}
    </section>
  );
}
