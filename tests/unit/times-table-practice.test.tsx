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
    await click(screen.getByRole('button', { name: 'Drill the missed again' }));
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
    expect(note).toHaveTextContent(/Drill the missed again/);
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
    expect(screen.getByTestId('row-4 × 6')).toHaveAttribute('data-state', 'empty');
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
