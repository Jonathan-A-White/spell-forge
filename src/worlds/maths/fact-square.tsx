// src/worlds/maths/fact-square.tsx: the square of his facts (docs/times-tables-path.md, Part 2, How it feeds the progress picture; mw-g2cslw4.74): all 91 facts in one picture, the
// multiplication square of a classroom wall with a mark in each cell where the wall chart has a product. 13 rows and 13 columns, 0 to 12, under two headings, both halves drawn: the
// cell of 4 × 7 and the cell of 7 × 4 are one fact (fact-store's key) and fill together. A cell is the fact's level (`factLevel`, read, never stored) told by shape and sign, never by
// colour alone: empty is new, a cross is look again, full is know it, full with a bolt is fast. It shows no product (it is a picture of what he knows, not a study chart). The words
// under it count facts, not cells. A cell is 23 px at a phone's width, under what a finger needs, so the cells are not buttons: the facts to look at are listed under the words as
// buttons of full size, six at most, each opening its table in Drill with the row ringed. The square as a whole takes the tap instead (mw-g2cslw4.107): the cell under the finger
// (or the nearest to it, across a gap) opens a sheet for that one fact (fact-sheet.tsx). For a screen reader it is one image with one label in words (fact-square-words.ts).
// By keyboard (mw-g2cslw4.110) the square is one Tab stop: a button beside the image, unseen, is the cursor. The arrow keys move it over the cells (the cell it is on is outlined while it
// has the focus), its name is the fact and its level and never the product, Enter or Space opens the sheet of that cell, and closing the sheet gives the focus back to it.
// The cells that changed in a set (`changed`, fact keys) arrive one after the other on the named durations; under reduced motion they carry the mark and no delay.
// It is the square of a table family (times when none is given; docs/kestrel-home.md, One screen for any family): a row for each of its tables and a column for each of its
// rows, every number, sign and count from the family's data. The two halves fill together only when the family commutes; when it does not, each cell is its own fact.
import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { DURATION, reducedMotion } from '../../look';
import { TIMES, type FactLevel, type FactRecords } from '../../learn/maths';
import { allFacts, factKey, factLevel, levelCounts, tablesOfFact, type TableFamily } from '../../learn/table-family';
import type { PracticeTable } from './practice-table';
import { LOOK_AGAIN_LABEL, squareLabel, squareWords } from './fact-square-words';
import { factLabel, rowLabel, rowOfFact } from './times-tables-list';
import { FactSheet } from './fact-sheet';
import { LEVEL_WORD } from './fact-sheet-words';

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
  ['know-it', LEVEL_WORD['know-it']],
  ['fast', LEVEL_WORD.fast],
  ['look-again', LEVEL_WORD['look-again']],
  ['new', LEVEL_WORD.new],
];

export interface FactSquareProps {
  /** The family whose facts it is: its tables are the square's rows and its rows the columns. Times when absent. */
  family?: TableFamily;
  /** What he has shown of each fact, by key (the fact store's `facts`). */
  facts: FactRecords;
  /** The tables open for him: a fact to look at is listed only when one of its two tables is one of these. */
  openTables?: readonly number[];
  /** Opens a table in Drill with a row ringed. Without it no fact is listed to look at. */
  onLook?: (place: PracticeTable) => void;
  /** The facts (their keys) whose cells changed in the set that has just ended: they arrive one by one. */
  changed?: readonly string[];
}

/** The table to open for a fact: of the tables it is a row of, the largest that is open (for times, the larger factor's, else the smaller's), else none; and its row there, as the table writes it. */
function placeOf(family: TableFamily, key: string, open: readonly number[]): PracticeTable | null {
  const table = [...tablesOfFact(family, key)].reverse().find((t) => open.includes(t));
  const row = table === undefined ? undefined : rowOfFact(family, table, key);
  if (table === undefined || row === undefined) return null;
  return { table, ring: rowLabel(family, table, row) };
}

/**
 * The fact under a tap: the cell the tap landed on, else (a tap in the 1 px gap between cells) the cell the point falls in by the grid's own measure: a column for each row of
 * the family and a row for each table, and one more of each for the headings. A tap on a heading, or outside, picks none.
 */
function factAt(event: MouseEvent<HTMLElement>, family: TableFamily): string | null {
  const hit = (event.target as HTMLElement).closest<HTMLElement>('[data-cell]');
  if (hit?.dataset.fact) return hit.dataset.fact;
  const box = event.currentTarget.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return null;
  const col = Math.floor(((event.clientX - box.left) / box.width) * (family.rows.length + 1)) - 1;
  const row = Math.floor(((event.clientY - box.top) / box.height) * (family.tables.length + 1)) - 1;
  return col >= 0 && col < family.rows.length && row >= 0 && row < family.tables.length ? factKey(family, family.tables[row], family.rows[col]) : null;
}

/** The key presses that move the cursor: a step in a table (down is the next table) and in a row. */
const MOVES: Readonly<Record<string, readonly [number, number]>> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

/** The square, the words under it, the key, and the facts to look at. */
export function FactSquare({ family = TIMES, facts, openTables = [], onLook, changed = [] }: FactSquareProps) {
  const counts = levelCounts(family, facts);
  const [picked, setPicked] = useState<string | null>(null);
  // The cursor of the keyboard: a table's place among the family's tables and a row's among its rows; drawn only while the button has the focus.
  const [cursor, setCursor] = useState<readonly [number, number]>([0, 0]);
  const [focused, setFocused] = useState(false);
  const stop = useRef<HTMLButtonElement>(null);
  const fromKeys = useRef(false);
  useEffect(() => {
    if (picked === null && fromKeys.current) {
      fromKeys.current = false;
      stop.current?.focus();
    }
  }, [picked]);
  const quiet = reducedMotion();
  const step = Math.min(DURATION.instant, Math.floor((DURATION.second - DURATION.base) / Math.max(changed.length, 1)));
  const looking = onLook
    ? allFacts(family).flatMap((key) => {
        const place = factLevel(facts[key]) === 'look-again' ? placeOf(family, key, openTables) : null;
        return place ? [{ key, place }] : [];
      }).slice(0, MAX_LOOK_AT)
    : [];
  const [cursorTable, cursorRow] = [family.tables[cursor[0]], family.rows[cursor[1]]];
  const cursorKey = factKey(family, cursorTable, cursorRow);
  const open = (key: string, byKeys: boolean) => {
    fromKeys.current = byKeys;
    setPicked(key);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const move = MOVES[event.key];
    if (move) {
      event.preventDefault();
      setCursor(([t, r]) => [Math.min(Math.max(t + move[0], 0), family.tables.length - 1), Math.min(Math.max(r + move[1], 0), family.rows.length - 1)]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open(cursorKey, true);
    }
  };
  return (
    <div data-testid="fact-square" className="relative flex flex-col gap-3">
      <div
        role="img"
        aria-label={squareLabel(counts, family)}
        data-testid="fact-square-grid"
        onClick={(event) => {
          const hit = factAt(event, family);
          if (hit) open(hit, false);
        }}
        className="grid gap-px"
        style={{ gridTemplateColumns: `repeat(${family.rows.length + 1}, minmax(0, 1fr))` }}
      >
        <span aria-hidden="true" />
        {family.rows.map((col) => (
          <span key={col} data-heading="column" aria-hidden="true" className="flex items-center justify-center text-[10px] leading-none text-sf-muted">
            {col}
          </span>
        ))}
        {family.tables.map((row) => (
          <Fragment key={row}>
            <span data-heading="row" aria-hidden="true" className="flex items-center justify-center text-[10px] leading-none text-sf-muted">
              {row}
            </span>
            {family.rows.map((col) => {
              const key = factKey(family, row, col);
              const level = factLevel(facts[key]);
              const index = changed.indexOf(key);
              const arriving = index >= 0;
              const here = focused && row === cursorTable && col === cursorRow;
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
                  data-cursor={here ? 'true' : undefined}
                  aria-hidden="true"
                  className={`${CELL} ${BOX[level]} ${arriving ? `ring-2 ring-sf-primary${quiet ? '' : ' animate-sf-arrive'}` : ''} ${here ? 'relative z-10 outline outline-2 outline-offset-1 outline-sf-text' : ''}`}
                  style={arriving && !quiet ? { animationDelay: `${index * step}ms` } : undefined}
                >
                  {GLYPH[level]}
                </span>
              );
            })}
          </Fragment>
        ))}
      </div>
      <button
        ref={stop}
        type="button"
        data-testid="fact-square-cursor"
        aria-label={`${rowLabel(family, cursorTable, cursorRow)}, ${LEVEL_WORD[factLevel(facts[cursorKey])]}`}
        aria-haspopup="dialog"
        onKeyDown={onKeyDown}
        onKeyUp={(event) => event.key === ' ' && event.preventDefault()}
        onClick={() => open(cursorKey, true)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="sr-only"
      />
      <p data-testid="square-words" className="text-sf-text">
        {squareWords(counts, family)}
      </p>
      <p className="text-xs text-sf-muted">Tap a fact to see how it is going.</p>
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
            const label = factLabel(family, key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onLook(place)}
                aria-label={`${label}, in Drill`}
                style={{ minHeight: 'var(--sf-tap-target-size)' }}
                className="px-4 sf-control font-bold border border-sf-border bg-sf-surface text-sf-text active:scale-[0.97] transition-transform"
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
      {picked !== null && (
        <FactSheet
          fact={picked}
          known={facts[picked]}
          family={family}
          place={onLook ? placeOf(family, picked, openTables) : null}
          onLook={
            onLook
              ? (place) => {
                  setPicked(null);
                  onLook(place);
                }
              : undefined
          }
          onClose={() => setPicked(null)}
        />
      )}
    </div>
  );
}
