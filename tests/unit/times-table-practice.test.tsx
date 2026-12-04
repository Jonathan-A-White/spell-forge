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
    await click(screen.getByRole('button', { name: /^Drill the ones I missed/ }));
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
    fireEvent.pointerDown(bar, { pointerId: 1 });
    await screen.findByTestId('live-transcript');
    await vi.waitFor(() => expect(screen.getByTestId('live-transcript').textContent).toBe('twelve'), { timeout: 8000 });
    await act(async () => {
      fireEvent.pointerUp(bar, { pointerId: 1 });
    });
    await vi.waitFor(() => expect(screen.getByTestId('row-4 × 3')).toHaveAttribute('data-state', 'right'));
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
    await place('8', '4 × 6');
    await place('40', '4 × 6');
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
    expect(row).toHaveAttribute('data-state', 'missed');
    expect(screen.getByTestId('fill-note')).toBeInTheDocument();
    // the row is closed, so the second drop on it is refused; the wrong tile 28 is back, the row's own tile 24 is gone
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button')).toHaveLength(12);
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
    // the tile is still named by its product alone, and only that tile is marked (the row's own tile, 24, left the tray: the row shows it)
    expect(tile('20')).not.toHaveAttribute('data-mark');
    expect(screen.getByTestId('row-4 × 5')).not.toHaveAttribute('data-mark');
    // the status line keeps its words
    expect(screen.getByTestId('fill-note')).toHaveTextContent('Not that one.');
  });

  it('Fill: the tile\'s wrong mark is gone once the next tile is placed rightly, the missed row keeps its cross, and the right one is ticked', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('28', '4 × 6');
    await place('20', '4 × 5');
    expect(screen.getByTestId('row-4 × 5')).toHaveAttribute('data-mark', 'right');
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-mark', 'wrong');
    expect(tile('28')).not.toHaveAttribute('data-mark');
    await place('0', '4 × 0');
    expect(screen.getByTestId('row-4 × 5')).toHaveAttribute('data-mark', 'right');
    expect(screen.getByTestId('row-4 × 0')).toHaveAttribute('data-mark', 'right');
  });

  it('Fill: a row that Show me fills is not marked right, as the child did not place it (it is missed for the round, mw-g2cslw4.25)', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('24', '4 × 6');
    await click(screen.getByRole('button', { name: 'Show me' }));
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-mark', 'right');
    expect(screen.getByTestId('row-4 × 5')).toHaveAttribute('data-mark', 'wrong');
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

  it('Fill: the answer line carries a cross', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('28', '4 × 6');
    expect(icon(screen.getByTestId('fill-note'), 'wrong')).toHaveTextContent('✗');
  });
});

describe('Fill and Drill: a wrong answer marks its row Missed for the round, and the missed rows are drilled until none is left (mw-g2cslw4.25)', () => {
  const inOrder = () => 0.999;
  const tile = (form: string): HTMLElement => within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button', { name: form })[0];
  const place = async (form: string, label: string): Promise<void> => {
    await click(tile(form));
    await click(within(screen.getByTestId(`row-${label}`)).getByRole('button'));
  };
  /** Places every product of the table in its own row but the ones named; those get a wrong tile (the product of the row below, or of 4 × 0 for the last). */
  const fillTable = async (wrongRows: number[]): Promise<void> => {
    for (let a = 0; a <= 12; a += 1) {
      if (wrongRows.includes(a)) await place(String(((a + 1) % 13) * 4), `4 × ${a}`);
    }
    for (let a = 0; a <= 12; a += 1) {
      if (!wrongRows.includes(a)) await place(String(a * 4), `4 × ${a}`);
    }
  };
  /** Answers the asked rows of a Drill round by their row labels: the right ones with the product, the wrong ones with 1. */
  const drillRound = async (right: number[], wrong: number[]): Promise<void> => {
    for (const a of right) await answer(`4 × ${a}`, String(a * 4));
    for (const a of wrong) await answer(`4 × ${a}`, '1');
  };
  const askedRows = (): string[] =>
    within(screen.getByRole('list', { name: 'Drill the 4 times table' }))
      .getAllByRole('listitem')
      .filter((item) => item.getAttribute('data-state') === 'blank')
      .map((item) => item.getAttribute('data-testid') ?? '');

  it('Fill: a wrong placement marks the row missed with its right product, and a second tile on that row is refused', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await place('28', '4 × 6');
    const row = screen.getByTestId('row-4 × 6');
    expect(row).toHaveAttribute('data-state', 'missed');
    expect(row).toHaveAttribute('data-mark', 'wrong');
    expect(row).toHaveTextContent('= 24');
    // the wrong tile went back; the row's own tile has nothing to be placed in, so it left the tray
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button')).toHaveLength(12);
    expect(within(screen.getByRole('list', { name: 'Tiles' })).queryAllByRole('button', { name: '24' })).toHaveLength(0);
    expect(tile('28')).toBeInTheDocument();
    // a second tile on the missed row, by tap or by the row first: refused, nothing changes
    await place('20', '4 × 6');
    await click(within(row).getByRole('button'));
    expect(row).toHaveAttribute('data-state', 'missed');
    expect(row).toHaveTextContent('= 24');
    expect(within(screen.getByRole('list', { name: 'Tiles' })).getAllByRole('button')).toHaveLength(12);
    expect(screen.getByTestId('row-4 × 5')).toHaveAttribute('data-state', 'empty');
    expect(screen.queryByTestId('fill-round-end')).toBeNull();
  });

  it('Fill: the round ends with the count and "Drill the ones I missed (N)" once every row is right or missed', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await fillTable([2, 5, 9]);
    expect(screen.getByTestId('fill-round-end')).toHaveTextContent('10 right, 3 missed');
    expect(screen.getByRole('button', { name: 'Drill the ones I missed (3)' })).toBeInTheDocument();
    expect(screen.queryByText('All done!')).toBeNull();
    expect(screen.queryByRole('list', { name: 'Tiles' })).toBeNull();
    expect((await keep.load()).tableTries).toEqual({ '4': [false] });
  });

  it('Fill: a round where nothing was missed says All done! at once, and offers no drill', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await fillTable([]);
    expect(screen.getByTestId('fill-round-end')).toHaveTextContent('All done!');
    expect(screen.queryByRole('button', { name: /^Drill the ones I missed/ })).toBeNull();
  });

  it('Fill: Show me ends the round with the rows it filled as the missed ones', async () => {
    render(createElement(TableFill, { table: 4, keep: memoryKeep(kept()), random: inOrder }));
    await place('24', '4 × 6');
    await click(screen.getByRole('button', { name: 'Show me' }));
    expect(screen.getByTestId('fill-round-end')).toHaveTextContent('1 right, 12 missed');
    expect(screen.getByRole('button', { name: 'Drill the ones I missed (12)' })).toBeInTheDocument();
  });

  it('Fill to Drill and on until every row is right: the missed rows only, again and again, then All done!', async () => {
    const keep = memoryKeep(kept());
    render(createElement(TableFill, { table: 4, keep, random: inOrder }));
    await fillTable([2, 5, 9]);
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (3)' }));
    // round 1: only the three missed rows are asked, every other row shows its product
    expect(screen.queryByRole('list', { name: 'Tiles' })).toBeNull();
    expect(askedRows()).toEqual(['row-4 × 2', 'row-4 × 5', 'row-4 × 9']);
    expect(screen.getByTestId('row-4 × 3')).toHaveTextContent('= 12');
    // one right, two wrong
    await drillRound([2], [5, 9]);
    expect(screen.getByTestId('drill-round-end')).toHaveTextContent('11 right, 2 missed');
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (2)' }));
    // round 2: exactly the two still missed
    expect(askedRows()).toEqual(['row-4 × 5', 'row-4 × 9']);
    await drillRound([5], [9]);
    expect(screen.getByTestId('drill-round-end')).toHaveTextContent('12 right, 1 missed');
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (1)' }));
    // round 3: exactly the one still missed, and answering it right ends it
    expect(askedRows()).toEqual(['row-4 × 9']);
    await drillRound([9], []);
    expect(screen.getByTestId('drill-round-end')).toHaveTextContent('All done!');
    expect(screen.queryByRole('button', { name: /^Drill the ones I missed/ })).toBeNull();
  }, 60000);

  it('Drill: a full run ends with the count and the button, and a run with nothing missed says All done!', async () => {
    render(createElement(TableDrill, { table: 4, keep: memoryKeep(kept()) }));
    await drillRound(
      Array.from({ length: 13 }, (_, a) => a).filter((a) => a !== 7),
      [7],
    );
    expect(screen.getByTestId('drill-round-end')).toHaveTextContent('12 right, 1 missed');
    await click(screen.getByRole('button', { name: 'Drill the ones I missed (1)' }));
    expect(askedRows()).toEqual(['row-4 × 7']);
    await drillRound([7], []);
    expect(screen.getByTestId('drill-round-end')).toHaveTextContent('All done!');
  }, 60000);
});
