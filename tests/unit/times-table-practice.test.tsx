// tests/unit/times-table-practice.test.tsx: counting in Drill and Fill (mw-g2cslw4.5, design decision 4, option A, still to be confirmed): a run's first miss writes one
// uncounted try for the table, a run with only rights writes none, and practice never makes a table solid. Also the voice way of answering a Drill row.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { clips, installMic } from 'voice-kit/testing/mic';
import { installSpeech, type SpeechFake } from 'voice-kit/testing/speech';
import { tableLevels } from '../../src/learn/maths';
import { TableDrill } from '../../src/worlds/maths/times-table-drill';
import { drillItem } from '../../src/worlds/maths/times-tables-list';
import { TableFill } from '../../src/worlds/maths/times-table-fill';
import { recordTableMiss } from '../../src/worlds/maths/maths-flow';
import { MARK_ROW } from '../../src/worlds/maths/table-mark-looks';
import { memoryKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { installDialog } from '../support/dialog';

const kept = (extra: Partial<MathsKept> = {}): MathsKept => ({ placement: null, tries: {}, tables: [4], ...extra });

const click = async (element: HTMLElement): Promise<void> => {
  await act(async () => void fireEvent.click(element));
};

/** Taps a row of Drill and answers it with the number tiles. A role query works out the accessible name of every button of the page for each call (the page holds
 * 13 rows), so the open form is found by its answer zone and the tiles and Check by their text among its buttons: a disabled button takes no click, so a tile
 * or Check that is not live still fails (mw-g2cslw4.17, as mw-g2cslw4.14 did in the steps). */
const answer = async (label: string, digits: string): Promise<void> => {
  await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
  const pad = screen.getByTestId('answer-zone').closest('form') as HTMLElement;
  for (const digit of digits) fireEvent.click(within(pad).getByText(digit, { selector: 'button' }));
  await click(within(pad).getByText('Check', { selector: 'button' }));
};

/** Waits for a check to hold by running short acts (after an optional first move), so the state a timer changes meanwhile is wrapped in act. */
const actUntil = async (check: () => void, first?: () => void, timeoutMs = 8000): Promise<void> => {
  const end = Date.now() + timeoutMs;
  await act(async () => void first?.());
  for (;;) {
    try {
      check();
      return;
    } catch (error) {
      if (Date.now() > end) throw error;
    }
    await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 10))));
  }
};

beforeEach(() => {
  cleanup();
});

describe('recordTableMiss', () => {
  it('puts one uncounted try on the end of the table, cut to the node rule', async () => {
    const keep = memoryKeep(kept({ tableTries: { '4': [true, true, true, true, true] } }));
    await recordTableMiss(keep, 4);
    expect((await keep.load()).tableTries).toEqual({ '4': [true, true, true, true, false] });
  });
});

describe('drillItem', () => {
  it('asks each row as it is labelled, with its own answer', () => {
    for (let a = 0; a <= 12; a += 1) {
      const item = drillItem(7, a);
      expect(item.problem).toBe(`7 × ${a} = ?`);
      expect(item.answer).toBe(String(7 * a));
    }
  });
});

describe('Drill counts a miss once a run, and never a right', () => {
  it('writes exactly one uncounted try for several misses in a run', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 1', '5');
    await answer('4 × 2', '9');
    await answer('4 × 3', '12');
    await answer('4 × 4', '1');
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
  });

  it('writes a second one for the missed rows asked again, which is a run of its own', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    // every row of the run is graded, so that the score and the again button come
    for (let a = 0; a <= 12; a += 1) await answer(`4 × ${a}`, String(a * 4 + (a < 2 ? 1 : 0)));
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (2)' }));
    await answer('4 × 0', '7');
    await answer('4 × 1', '9');
    expect((await keep.load()).tableTries).toEqual({ '4': [false, false] });
  }, 40000);

  it('writes nothing for a run of rights, and the table is no more solid for it', async () => {
    const before = kept({ tableTries: { '4': [true, true, false] } });
    const keep = memoryKeep(before);
    render(createElement(TableDrill, { table: 4, keep }));
    for (let a = 0; a <= 4; a += 1) await answer(`4 × ${a}`, String(a * 4));
    const after = await keep.load();
    expect(after).toEqual(before);
    expect(tableLevels(after).get('x4')).toBe('frontier');
  });

  it('writes nothing for a table with no tries at all', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 6', '24');
    expect((await keep.load()).tableTries).toBeUndefined();
  });

  it('counts "Not sure" as a miss, and shows the hint', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await click(within(screen.getByTestId('row-4 × 6')).getByRole('button'));
    await click(screen.getByRole('button', { name: 'Not sure' }));
    expect(screen.getByTestId('drill-note')).toHaveTextContent(drillItem(4, 6).hint);
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
  });

  it('does not hand the answer over in the hint', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 7', '1');
    expect(screen.getByTestId('drill-note').textContent).not.toMatch(/\b28\b/);
  });
});

describe('Drill makes right and wrong plain (mw-g2cslw4.21)', () => {
  it('marks a missed row Missed and a right row Right, each unlike an untried row', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 2', '9');
    await answer('4 × 3', '12');
    const missed = screen.getByTestId('row-4 × 2');
    const right = screen.getByTestId('row-4 × 3');
    const untried = screen.getByTestId('row-4 × 5');
    expect(missed).toHaveTextContent('Missed');
    expect(missed).not.toHaveTextContent('= ?');
    expect(right).toHaveTextContent('Right');
    expect(right).toHaveTextContent('= 12');
    expect(untried).not.toHaveTextContent('Missed');
    expect(untried).not.toHaveTextContent('Right');
    expect(untried).toHaveTextContent('= ?');
    expect(missed.textContent).not.toBe(untried.textContent?.replace('4 × 5', '4 × 2'));
  });

  it('says after a wrong answer which row it speaks of and what happens next, not "Right! Well done."', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 3', '12');
    expect(screen.getByTestId('drill-note')).toHaveTextContent('Right! 4 × 3 = 12');
    await answer('4 × 2', '9');
    const note = screen.getByTestId('drill-note');
    expect(note).not.toHaveTextContent('Right! 4 × 3 = 12');
    expect(note).toHaveTextContent('4 × 2');
    expect(note).toHaveTextContent(/not quite/i);
    expect(note).toHaveTextContent(/comes? back|again/i);
    expect(note.textContent).not.toMatch(/\b8\b(?! ×)/);
  });

  it('names the row after a right answer too', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 3', '12');
    expect(screen.getByTestId('drill-note')).toHaveTextContent('4 × 3');
  });

  it('a tap on a missed row says in words why it does not open', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 2', '9');
    await click(within(screen.getByTestId('row-4 × 2')).getByRole('button'));
    const note = screen.getByTestId('drill-note');
    expect(note).toHaveTextContent('4 × 2');
    expect(note).toHaveTextContent(/missed/i);
    expect(note).toHaveTextContent(/closed|cannot|can't|can’t|not open/i);
    expect(note).toHaveTextContent(/Drill the ones I missed/);
    expect(screen.getByTestId('row-4 × 2')).toHaveAttribute('data-state', 'missed');
  });

  it('a tap on a right row says it is already right', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 3', '12');
    await click(within(screen.getByTestId('row-4 × 3')).getByRole('button'));
    expect(screen.getByTestId('drill-note')).toHaveTextContent(/4 × 3.*right/i);
  });
});

describe('Drill by voice', () => {
  let speech: SpeechFake;
  let mic: ReturnType<typeof installMic>;

  beforeEach(async () => {
    speech = installSpeech(window, { msPerWord: 1, baseMs: 1, voicesDelayMs: 1 });
    mic = installMic(window, { clip: { ...clips.english, transcript: 'twelve' }, grantMs: 1, openMs: 1, silenceMs: 1 });
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  afterEach(() => {
    cleanup();
    mic.uninstall();
    speech.uninstall();
    vi.restoreAllMocks();
  });

  it('checks a spoken answer at once, and a right one marks the row', { timeout: 20000 }, async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await click(within(screen.getByTestId('row-4 × 3')).getByRole('button'));
    const bar = await screen.findByRole('button', { name: 'Hold to say it' });
    // The fake mic and the Composer change state on their own timers: each wait is a run of short acts, so every update lands inside one and stderr stays empty.
    await actUntil(() => expect(screen.getByTestId('live-transcript').textContent).toBe('twelve'), () => fireEvent.pointerDown(bar, { pointerId: 1 }));
    await actUntil(() => expect(screen.getByTestId('row-4 × 3')).toHaveAttribute('data-state', 'right'), () => fireEvent.pointerUp(bar, { pointerId: 1 }));
    expect((await keep.load()).tableTries).toBeUndefined();
  });
});

describe('Fill counts a slip once a run, and never a right', () => {
  const inOrder = () => 0.999;
  const tile = (form: string): HTMLElement => within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: form })[0];
  const place = async (form: string, label: string): Promise<void> => {
    await click(tile(form));
    await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
  };

  it('writes one uncounted try for several wrong tiles', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await place('28', '4 × 6');
    await place('8', '4 × 5');
    await place('40', '4 × 4');
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-state', 'missed');
  });

  it('writes nothing when every tile goes in its row, and says it is done', async () => {
    const before = kept({ tableTries: { '4': [true, true, false] } });
    const keep = memoryKeep(before);
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    for (let a = 0; a <= 12; a += 1) await place(String(a * 4), `4 × ${a}`);
    expect(screen.getByTestId('fill-done')).toBeInTheDocument();
    expect(await keep.load()).toEqual(before);
  });

  it('takes the row first and the tile second as well', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await click(within(screen.getByTestId('row-4 × 6')).getByRole('button'));
    await click(tile('24'));
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-state', 'filled');
  });

  it('Show me fills the rest, and counts as the run first going wrong', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await click(screen.getByRole('button', { name: 'Show me' }));
    expect(screen.getByTestId('fill-done')).toBeInTheDocument();
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
  });
});

describe('Fill takes a tile dragged by touch onto a row (mw-g2cslw4.23)', () => {
  const inOrder = () => 0.999;
  const tile = (form: string): HTMLElement => within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: form })[0];
  /** jsdom has no layout: the point under the finger is whatever the test says it is. */
  const under = (element: Element | null): void => {
    Object.assign(document, { elementsFromPoint: () => (element ? [element] : []) });
  };
  const drag = async (form: string, over: Element | null): Promise<void> => {
    const t = tile(form);
    await act(async () => void fireEvent.pointerDown(t, { pointerId: 1, clientX: 10, clientY: 700, button: 0 }));
    under(over);
    await act(async () => void fireEvent.pointerMove(t, { pointerId: 1, clientX: 60, clientY: 300 }));
    await act(async () => void fireEvent.pointerUp(t, { pointerId: 1, clientX: 60, clientY: 300 }));
  };

  afterEach(() => {
    Object.assign(document, { elementsFromPoint: undefined });
  });

  it('fills the row under the finger when the tile is right, and writes nothing', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    const row = screen.getByTestId('row-4 × 6');
    await drag('24', row.querySelector('button'));
    expect(row).toHaveAttribute('data-state', 'filled');
    expect(await keep.load()).toEqual(kept());
  });

  it('counts one miss, as a tap does, when the tile is wrong, and the tile goes back', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    const row = screen.getByTestId('row-4 × 6');
    await drag('28', row);
    await drag('8', row);
    // the row is missed for the round, so the second drop on it is refused
    expect(row).toHaveAttribute('data-state', 'missed');
    expect(screen.getByTestId('fill-note')).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: '28' })).toHaveLength(1);
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: '8' })).toHaveLength(1);
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
  });

  it('highlights the row under the finger while dragging', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    const row = screen.getByTestId('row-4 × 6');
    const t = tile('24');
    await act(async () => void fireEvent.pointerDown(t, { pointerId: 1, clientX: 10, clientY: 700, button: 0 }));
    under(row);
    await act(async () => void fireEvent.pointerMove(t, { pointerId: 1, clientX: 60, clientY: 300 }));
    expect(row).toHaveAttribute('data-over', 'true');
    under(null);
    await act(async () => void fireEvent.pointerMove(t, { pointerId: 1, clientX: 60, clientY: 100 }));
    expect(row).not.toHaveAttribute('data-over', 'true');
  });

  it('puts the tile back when it is dropped on no row, and counts nothing', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await drag('24', null);
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-state', 'empty');
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button')).toHaveLength(13);
    expect(screen.queryByTestId('fill-note')).toBeNull();
    expect((await keep.load()).tableTries).toBeUndefined();
  });

  it('keeps tap then tap working after a drag', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await drag('24', null);
    const t = tile('24');
    await act(async () => {
      fireEvent.pointerDown(t, { pointerId: 2, clientX: 10, clientY: 700, button: 0 });
      fireEvent.pointerUp(t, { pointerId: 2, clientX: 10, clientY: 700 });
      fireEvent.click(t);
    });
    await click(within(screen.getByTestId('row-4 × 6')).getByRole('button'));
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-state', 'filled');
  });
});

describe('Fill and Drill mark right and wrong by colour AND a symbol, one look for both (mw-g2cslw4.24)', () => {
  const inOrder = () => 0.999;
  const tile = (form: string): HTMLElement => within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: form })[0];
  const place = async (form: string, label: string): Promise<void> => {
    await click(tile(form));
    await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
  };
  const icon = (within_: HTMLElement, mark: 'right' | 'wrong'): HTMLElement | null => within_.querySelector(`[data-mark-icon="${mark}"]`);

  it('Fill: a right placement marks the row right, with a tick, and an untried row carries neither mark', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('24', '4 × 6');
    const row = screen.getByTestId('row-4 × 6');
    expect(row).toHaveAttribute('data-mark', 'right');
    expect(icon(row, 'right')).toHaveTextContent('✓');
    expect(row).toHaveTextContent(/Right/);
    expect(icon(row, 'wrong')).toBeNull();
    const untried = screen.getByTestId('row-4 × 5');
    expect(untried).not.toHaveAttribute('data-mark');
    expect(icon(untried, 'right')).toBeNull();
    expect(icon(untried, 'wrong')).toBeNull();
  });

  it('Fill: a wrong placement marks the row and the tile wrong, with a cross, and the tile goes back', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('28', '4 × 6');
    const row = screen.getByTestId('row-4 × 6');
    expect(row).toHaveAttribute('data-mark', 'wrong');
    expect(icon(row, 'wrong')).toHaveTextContent('✗');
    expect(row).toHaveAttribute('data-state', 'missed');
    const back = tile('28');
    expect(back).toHaveAttribute('data-mark', 'wrong');
    expect(icon(back, 'wrong')).toHaveTextContent('✗');
    // the tile is still named by its product alone, and only that tile is marked
    expect(tile('20')).not.toHaveAttribute('data-mark');
    expect(screen.getByTestId('row-4 × 5')).not.toHaveAttribute('data-mark');
    // the status line keeps its words
    expect(screen.getByTestId('fill-note')).toHaveTextContent('Not that one.');
  });

  it('Fill: the tile\'s wrong mark is gone once the next tile is placed rightly, the missed row stays marked and the right one is marked right', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('28', '4 × 6');
    expect(tile('28')).toHaveAttribute('data-mark', 'wrong');
    await place('0', '4 × 0');
    expect(tile('28')).not.toHaveAttribute('data-mark');
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-mark', 'wrong');
    expect(screen.getByTestId('row-4 × 0')).toHaveAttribute('data-mark', 'right');
  });

  it('Fill: a row that Show me fills is not marked right, as the child did not place it: it is missed, with its product shown', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('24', '4 × 6');
    await click(screen.getByRole('button', { name: 'Show me' }));
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-mark', 'right');
    expect(screen.getByTestId('row-4 × 5')).toHaveAttribute('data-mark', 'wrong');
    expect(screen.getByTestId('row-4 × 5')).toHaveTextContent('= 20');
  });

  it('Drill: a right row and a missed row carry the same marks as Fill (the shared MARK_ROW look and the same icons)', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await answer('4 × 3', '12');
    await answer('4 × 2', '9');
    const right = screen.getByTestId('row-4 × 3');
    const missed = screen.getByTestId('row-4 × 2');
    const untried = screen.getByTestId('row-4 × 5');
    expect(right).toHaveAttribute('data-mark', 'right');
    expect(missed).toHaveAttribute('data-mark', 'wrong');
    expect(untried).not.toHaveAttribute('data-mark');
    expect(icon(right, 'right')).toHaveTextContent('✓');
    expect(icon(missed, 'wrong')).toHaveTextContent('✗');
    expect(right.querySelector('button')?.className).toContain(MARK_ROW.right);
    expect(missed.querySelector('button')?.className).toContain(MARK_ROW.wrong);
    // and Fill's rows wear the very same classes
    cleanup();
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('24', '4 × 6');
    expect(screen.getByTestId('row-4 × 6').querySelector('button')?.className).toContain(MARK_ROW.right);
    await place('28', '4 × 5');
    expect(screen.getByTestId('row-4 × 5').querySelector('button')?.className).toContain(MARK_ROW.wrong);
  });

  it('Drill: the answer line carries the mark too, a tick after a right answer and a cross after a wrong one', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await answer('4 × 3', '12');
    expect(icon(screen.getByTestId('drill-note'), 'right')).toHaveTextContent('✓');
    await answer('4 × 2', '9');
    expect(icon(screen.getByTestId('drill-note'), 'wrong')).toHaveTextContent('✗');
    expect(icon(screen.getByTestId('drill-note'), 'right')).toBeNull();
  });

  it('Fill: a tap on a filled row says in the status line that it is done (mw-g2cslw4.64)', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('24', '4 × 6');
    expect(screen.queryByTestId('fill-note')).toBeNull();
    const filled = within(screen.getByTestId('row-4 × 6')).getByRole('button');
    await click(filled);
    const note = screen.getByTestId('fill-note');
    expect(note).toHaveAttribute('role', 'status');
    expect(note).toHaveTextContent('4 × 6 is filled already.');
    // the row stays closed, and a tile placed afterwards clears the sentence
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-state', 'filled');
    await place('0', '4 × 0');
    expect(screen.queryByTestId('fill-note')).toBeNull();
  });

  it('Fill: the answer line carries a cross', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('28', '4 × 6');
    expect(icon(screen.getByTestId('fill-note'), 'wrong')).toHaveTextContent('✗');
  });
});

describe('A wrong answer marks its row missed for the round, and the missed rows are drilled until none is missed (mw-g2cslw4.25)', () => {
  const inOrder = () => 0.999;
  const tile = (form: string): HTMLElement => within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: form })[0];
  const place = async (form: string, label: string): Promise<void> => {
    await click(tile(form));
    await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
  };
  /** Fills every row of x4 but the ones named, each with its own tile; wrong tiles are put on the rows named first, each on a row of its own. */
  const fillRest = async (except: string[]): Promise<void> => {
    for (let a = 0; a <= 12; a += 1) if (!except.includes(`4 × ${a}`)) await place(String(a * 4), `4 × ${a}`);
  };

  it('Fill: a wrong placement marks the row missed, shows its product, and refuses a second tile on it', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await place('28', '4 × 6');
    const row = screen.getByTestId('row-4 × 6');
    expect(row).toHaveAttribute('data-state', 'missed');
    expect(row).toHaveAttribute('data-mark', 'wrong');
    expect(row).toHaveTextContent('Missed');
    expect(row).toHaveTextContent('= 24');
    expect(screen.getByTestId('fill-note')).toHaveTextContent('4 × 6 is missed');
    // a second tile on the row is refused, and the tile stays on the tray
    await place('8', '4 × 6');
    expect(row).toHaveAttribute('data-state', 'missed');
    expect(row).toHaveAttribute('data-mark', 'wrong');
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: '8' })).toHaveLength(1);
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: '28' })).toHaveLength(1);
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
  });

  it('Fill: a tap on a missed row says in words that it is closed', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('28', '4 × 6');
    await place('0', '4 × 0');
    await click(within(screen.getByTestId('row-4 × 6')).getByRole('button'));
    expect(screen.getByTestId('fill-note')).toHaveTextContent('4 × 6 is missed');
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-state', 'missed');
  });

  it('Fill: the round ends when every row is right or missed, with the count and "Drill the ones I missed (N)"', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('28', '4 × 6');
    await place('8', '4 × 5');
    await place('40', '4 × 4');
    expect(screen.queryByTestId('fill-done')).toBeNull();
    await fillRest(['4 × 4', '4 × 5', '4 × 6']);
    expect(screen.getByTestId('fill-done')).toHaveTextContent('10 right, 3 missed');
    expect(screen.queryByText('All done!')).toBeNull();
    expect(screen.getByRole('button', { name: 'Drill the ones I missed (3)' })).toBeInTheDocument();
    expect(screen.queryByTestId('fill-tray')).toBeNull();
  });

  it('Fill: a round with nothing missed says "All done!" at once, and offers no drill', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await fillRest([]);
    expect(screen.getByText('All done!')).toBeInTheDocument();
    expect(screen.getByTestId('fill-done')).toHaveTextContent('13 right, 0 missed');
    expect(screen.queryByRole('button', { name: /Drill the ones I missed/ })).toBeNull();
  });

  it('Fill, then Drill of the missed rows only, again and again until every row is right, then "All done!"', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await place('28', '4 × 6');
    await place('8', '4 × 5');
    await place('40', '4 × 4');
    await fillRest(['4 × 4', '4 × 5', '4 × 6']);
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (3)' }));
    // a Drill of exactly the three missed rows: they are blank and asked, every other row shows its product
    const list = screen.getByRole('list', { name: 'Drill the 4 times table' });
    const asked = within(list).getAllByRole('listitem').filter((item) => item.getAttribute('data-state') === 'blank');
    expect(asked.map((item) => item.getAttribute('data-testid'))).toEqual(['row-4 × 4', 'row-4 × 5', 'row-4 × 6']);
    // one right, one wrong, one right
    await answer('4 × 4', '16');
    await answer('4 × 5', '1');
    await answer('4 × 6', '24');
    expect(screen.getByTestId('score')).toHaveTextContent('2 right, 1 missed');
    // the next round is exactly the one still missed
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (1)' }));
    const next = within(screen.getByRole('list', { name: 'Drill the 4 times table' }))
      .getAllByRole('listitem')
      .filter((item) => item.getAttribute('data-state') === 'blank');
    expect(next.map((item) => item.getAttribute('data-testid'))).toEqual(['row-4 × 5']);
    expect(screen.queryByText('All done!')).toBeNull();
    await answer('4 × 5', '20');
    expect(screen.getByText('All done!')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Drill the ones I missed/ })).toBeNull();
  }, 60000);

  it('Drill: a round with a miss counts the right and the missed, and the button names the missed count; a round with none missed says "All done!"', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    for (let a = 0; a <= 12; a += 1) await answer(`4 × ${a}`, String(a * 4 + (a === 3 ? 1 : 0)));
    expect(screen.getByTestId('score')).toHaveTextContent('12 right, 1 missed');
    expect(screen.queryByText('All done!')).toBeNull();
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (1)' }));
    await answer('4 × 3', '12');
    expect(screen.getByTestId('score')).toHaveTextContent('1 right, 0 missed');
    expect(screen.getByText('All done!')).toBeInTheDocument();
  }, 60000);
});

// "Visualize it" in Drill and in Fill (docs/times-tables-playground.md, Story 4, mw-g2cslw4.56): the same button as Math's, on the banner of a missed row and the note of a
// wrong placement, opening the row's fact. Opening or closing it leaves the round as it was, and neither screen draws a product of its own for it.
describe('Visualize it in Drill and in Fill (mw-g2cslw4.56)', () => {
  const VISUALIZE = { name: 'Visualize it' };
  const inOrder = () => 0.999;
  let restoreDialog: () => void;
  beforeEach(() => {
    restoreDialog = installDialog();
  });
  afterEach(() => {
    cleanup(); // unmount a playground left open while the dialog's methods are still there
    restoreDialog();
  });

  /** Every row's state and text, the open form, the note and the score: what the round is, read off the page. */
  const drillRound = (): string =>
    JSON.stringify({
      rows: screen.getAllByRole('listitem').map((item) => [item.getAttribute('data-testid'), item.getAttribute('data-state'), item.textContent]),
      open: screen.queryByTestId('answer-zone') !== null,
      note: screen.queryByTestId('drill-note')?.textContent,
      score: screen.queryByTestId('score')?.textContent ?? null,
    });
  const fillRound = (): string =>
    JSON.stringify({
      rows: within(screen.getByRole('list', { name: 'Fill the 4 times table' })).getAllByRole('listitem').map((item) => [item.getAttribute('data-testid'), item.getAttribute('data-state'), item.textContent]),
      tiles: within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button').map((b) => b.textContent),
      note: screen.queryByTestId('fill-note')?.textContent,
    });

  it('Drill: after a miss on 4 × 7 the button shows with the nudge and opens "4 × 7 = 28"', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await answer('4 × 7', '1');
    expect(screen.getByTestId('drill-note')).toHaveTextContent(drillItem(4, 7).hint);
    await click(screen.getByRole('button', VISUALIZE));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('playground-fact')).toHaveTextContent('4 × 7 = 28');
  });

  it('Drill: "Not sure" shows it too', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await click(within(screen.getByTestId('row-4 × 7')).getByRole('button'));
    await click(screen.getByRole('button', { name: 'Not sure' }));
    await click(screen.getByRole('button', VISUALIZE));
    expect(screen.getByTestId('playground-fact')).toHaveTextContent('4 × 7 = 28');
  });

  it('Drill: after Done every row, the open row and the score are what they were, and no row shows a product it did not show', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await answer('4 × 3', '12');
    await answer('4 × 7', '1');
    const before = drillRound();
    expect(screen.getByTestId('row-4 × 7')).not.toHaveTextContent('28');
    await click(screen.getByRole('button', VISUALIZE));
    await click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(drillRound()).toBe(before);
    for (const item of screen.getAllByRole('listitem')) {
      if (item.getAttribute('data-state') !== 'right') expect(item).not.toHaveTextContent(/= \d/);
    }
    expect(screen.getByRole('button', VISUALIZE)).toBeInTheDocument();
  });

  it('Drill: after a right answer there is no button', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await answer('4 × 7', '28');
    expect(screen.getByTestId('drill-note')).toHaveTextContent('Right!');
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
  });

  it('Drill: the button goes when the next row is opened', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await answer('4 × 7', '1');
    await click(within(screen.getByTestId('row-4 × 8')).getByRole('button'));
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
  });

  it('Drill: opening it and closing it writes nothing to the keep', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableDrill, { table: 4, keep }));
    await answer('4 × 7', '1');
    const before = await keep.load();
    await click(screen.getByRole('button', VISUALIZE));
    await click(screen.getByRole('button', { name: 'Done' }));
    expect(await keep.load()).toEqual(before);
  });

  it('Fill: a wrong placement on 4 × 7 shows the button, it opens 4 × 7, and after Done the tiles and rows are what they were', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
    await click(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: '8' })[0]);
    await click(within(screen.getByTestId('row-4 × 7')).getByRole('button'));
    const before = fillRound();
    await click(screen.getByRole('button', VISUALIZE));
    expect(screen.getByTestId('playground-fact')).toHaveTextContent('4 × 7 = 28');
    await click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fillRound()).toBe(before);
  });

  it('Fill: a right placement has no button', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await click(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: '28' })[0]);
    await click(within(screen.getByTestId('row-4 × 7')).getByRole('button'));
    expect(screen.queryByRole('button', VISUALIZE)).toBeNull();
  });

  it('Fill: opening it and closing it writes nothing to the keep', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await click(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: '8' })[0]);
    await click(within(screen.getByTestId('row-4 × 7')).getByRole('button'));
    const before = await keep.load();
    await click(screen.getByRole('button', VISUALIZE));
    await click(screen.getByRole('button', { name: 'Done' }));
    expect(await keep.load()).toEqual(before);
  });
});
