// src/worlds/maths/fact-square.tsx: the square of his facts (docs/times-tables-path.md, Part 2, How it feeds the progress picture; mw-g2cslw4.74): all 91 facts in one picture, the
// multiplication square of a classroom wall with a mark in each cell where the wall chart has a product. 13 rows and 13 columns, 0 to 12, under two headings, both halves drawn: the
// cell of 4 × 7 and the cell of 7 × 4 are one fact (fact-store's key) and fill together. A cell is the fact's level (`factLevel`, read, never stored) told by shape and sign, never by
// colour alone: empty is new, a cross is look again, full is know it, full with a bolt is fast. It shows no product (it is a picture of what he knows, not a study chart). The words
// under it count facts, not cells. A cell is 23 px at a phone's width, under what a finger needs, so the cells are not buttons: the facts to look at are listed under the words as
// buttons of full size, six at most, each opening its table in Drill with the row ringed. For a screen reader it is one image with one label in words (fact-square-words.ts).
// The cells that changed in a set (`changed`, fact keys) arrive one after the other on the named durations; under reduced motion they carry the mark and no delay.
import { Fragment } from 'react';
import { DURATION, reducedMotion } from '../../look';
import { ALL_FACTS, ALL_TABLES, factKey, factLevel, levelCounts, type FactLevel, type FactRecords } from '../../learn/maths';
import type { PracticeTable } from './practice-table';
import { LOOK_AGAIN_LABEL, squareLabel, squareWords } from './fact-square-words';

/** How many facts are listed to look at under the square. */
export const MAX_LOOK_AT = 6;

/** The sign of each level, told apart without colour: an empty cell, a cross, a full cell, a full cell with a bolt. */
const SIGN: Record<FactLevel, 'empty' | 'cross' | 'full' | 'bolt'> = { new: 'empty', 'look-again': 'cross', 'know-it': 'full', fast: 'bolt' };

const GLYPH: Record<FactLevel, string> = { new: '', 'look-again': '✕', 'know-it': '', fast: '↯' };

const BOX: Record<FactLevel, string> = {
  new: 'border border-dashed border-sf-border-strong',
  'look-again': 'border border-red-600 bg-red-600/15 text-red-600',
  'know-it': 'border border-green-700 bg-green-600',
  fast: 'border border-green-700 bg-green-600 text-white',
};

const CELL = 'flex aspect-square min-w-0 items-center justify-center rounded-sm text-[10px] font-bold leading-none';

/** The key under the words: the four cells with their words. */
const KEY: readonly (readonly [FactLevel, string])[] = [
  ['know-it', 'Know it'],
  ['fast', 'Fast'],
  ['look-again', 'Look again'],
  ['new', 'New'],
];

export interface FactSquareProps {
  /** What he has shown of each fact, by key (the fact store's `facts`). */
  facts: FactRecords;
  /** The tables open for him: a fact to look at is listed only when one of its two tables is one of these. */
  openTables?: readonly number[];
  /** Opens a table in Drill with a row ringed. Without it no fact is listed to look at. */
  onLook?: (place: PracticeTable) => void;
  /** The facts (their keys) whose cells changed in the set that has just ended: they arrive one by one. */
  changed?: readonly string[];
}

/** The table to open for a fact: the larger factor's when it is open, else the smaller's, else none; and the row of the other factor in it. */
function placeOf(key: string, open: readonly number[]): PracticeTable | null {
  const [a, b] = key.split('x').map(Number);
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const table = open.includes(big) ? big : open.includes(small) ? small : null;
  if (table === null) return null;
  return { table, ring: `${table} × ${table === big ? small : big}` };
}

/** The square, the words under it, the key, and the facts to look at. */
export function FactSquare({ facts, openTables = [], onLook, changed = [] }: FactSquareProps) {
  const counts = levelCounts(facts);
  const quiet = reducedMotion();
  const step = Math.min(DURATION.instant, Math.floor((DURATION.second - DURATION.base) / Math.max(changed.length, 1)));
  const looking = onLook
    ? ALL_FACTS.flatMap((key) => {
        const place = factLevel(facts[key]) === 'look-again' ? placeOf(key, openTables) : null;
        return place ? [{ key, place }] : [];
      }).slice(0, MAX_LOOK_AT)
    : [];
  return (
    <div data-testid="fact-square" className="flex flex-col gap-3">
      <div role="img" aria-label={squareLabel(counts)} className="grid gap-px" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
        <span aria-hidden="true" />
        {ALL_TABLES.map((col) => (
          <span key={col} data-heading="column" aria-hidden="true" className="flex items-center justify-center text-[10px] leading-none text-sf-muted">
            {col}
          </span>
        ))}
        {ALL_TABLES.map((row) => (
          <Fragment key={row}>
            <span data-heading="row" aria-hidden="true" className="flex items-center justify-center text-[10px] leading-none text-sf-muted">
              {row}
            </span>
            {ALL_TABLES.map((col) => {
              const key = factKey(row, col);
              const level = factLevel(facts[key]);
              const index = changed.indexOf(key);
              const arriving = index >= 0;
              return (
                <span
                  key={col}
                  data-cell
                  data-row={row}
                  data-col={col}
                  data-fact={key}
                  data-state={level}
                  data-sign={SIGN[level]}
                  data-changed={arriving ? 'true' : undefined}
                  aria-hidden="true"
                  className={`${CELL} ${BOX[level]} ${arriving ? 'ring-2 ring-sf-primary animate-sf-arrive' : ''}`}
                  style={arriving && !quiet ? { animationDelay: `${index * step}ms` } : undefined}
                >
                  {GLYPH[level]}
                </span>
              );
            })}
          </Fragment>
        ))}
      </div>
      <p data-testid="square-words" className="text-sf-text">
        {squareWords(counts)}
      </p>
      <ul data-testid="square-key" aria-label="What a cell means" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-sf-muted">
        {KEY.map(([level, word]) => (
          <li key={level} className="flex items-center gap-1">
            <span aria-hidden="true" data-key-cell={level} className={`${CELL} w-4 ${BOX[level]}`}>
              {GLYPH[level]}
            </span>
            <span>{word}</span>
          </li>
        ))}
      </ul>
      {looking.length > 0 && onLook && (
        <div role="group" aria-label={LOOK_AGAIN_LABEL} className="flex flex-wrap items-center gap-2">
          <span className="text-sf-text font-bold">{LOOK_AGAIN_LABEL}:</span>
          {looking.map(({ key, place }) => {
            const [a, b] = key.split('x').map(Number);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onLook(place)}
                aria-label={`${a} × ${b}, in Drill`}
                style={{ minHeight: 'var(--sf-tap-target-size)' }}
                className="px-4 sf-control font-bold border border-sf-border bg-sf-surface text-sf-text active:scale-[0.97] transition-transform"
              >
                {a} × {b}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
