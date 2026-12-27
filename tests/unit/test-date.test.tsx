// A list's test date is a day, not a moment (mw-r3lxnc9.85). Typed as 2026-12-26 it was kept as midnight UTC, the evening of
// the 25th in New York: the list showed the 25th, each open-and-save moved it back a day, and on the day of the test it was
// past. Each case goes through the app's own screens and saves. Run under TZ=America/New_York, TZ=UTC and TZ=Asia/Tokyo.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import Dexie from 'dexie';
import { db } from '../../src/data/db';
import { exportProfile, importProfile, parseExportJson } from '../../src/data/import-export';
import { profileRepo, testResultRepo, wordListRepo } from '../../src/data/repositories';
import { ListEditor } from '../../src/features/word-lists/list-editor';
import { WordListDetail } from '../../src/features/word-lists/word-list-detail';
import { WordListsView } from '../../src/features/word-lists/word-lists-view';
import { decodeQrPayload, encodeWordListToQr } from '../../src/features/word-lists/qr-codec';
import { deriveActive } from '../../src/shell/derive';
import { useLists } from '../../src/shell/use-lists';
import type { Learner } from '../../src/shell/use-learner';
import type { Profile, TestResult, WordList } from '../../src/contracts/types';

const qr = vi.hoisted(() => ({ toDataURL: vi.fn<(text: string) => Promise<string>>(async () => 'data:image/png;base64,') }));
vi.mock('qrcode', () => ({ default: qr }));

const DAY = '2026-12-26';
/** What the screens write for a test on the 26th, in whatever zone and locale this runs. */
const SHOWN = `Test: ${new Date(2026, 11, 26).toLocaleDateString()}`;
/** Ten in the morning, local, on a day of December 2026. */
const morningOf = (date: number) => new Date(2026, 11, date, 10, 0);
const localMidnight26 = new Date(2026, 11, 26).getTime();

const profile = { id: 'p1' } as Profile;

function lists() {
  const learner = { activeProfile: profile, allStats: [], refreshListData: vi.fn(async () => {}) } as unknown as Learner;
  return renderHook(() => useLists(learner, vi.fn()));
}

const dateField = () => document.querySelector('input[type="date"]') as HTMLInputElement;

/** Opens the list editor (on `list`, or new), types `day` when given, and presses Save: what the editor hands to the Shell. */
function saveInEditor(list: WordList | null, day?: string) {
  const onSave = vi.fn();
  render(<ListEditor list={list} existingWords={list ? ['cat'] : []} onSave={onSave} onCancel={() => undefined} />);
  if (!list) {
    fireEvent.change(screen.getByPlaceholderText('e.g., Week 12'), { target: { value: 'Week 1' } });
    fireEvent.change(document.querySelector('textarea')!, { target: { value: 'cat' } });
  }
  if (day) fireEvent.change(dateField(), { target: { value: day } });
  const shownInEditor = dateField().value;
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  cleanup();
  expect(onSave).toHaveBeenCalledTimes(1);
  return { shownInEditor, args: onSave.mock.calls[0] as [string, string[], Date | null, WordList['source'], string] };
}

/** A list with the test date DAY, made the way a parent makes it: the editor, then the Shell's save. */
async function savedList(): Promise<WordList> {
  const { args } = saveInEditor(null, DAY);
  const shell = lists();
  await act(() => shell.result.current.handleSaveList(...args));
  return (await wordListRepo.getByProfileId(profile.id))[0];
}

const viewProps = {
  allWords: [], allStats: [], learningProgress: [], testResults: [] as TestResult[],
  onAddList: vi.fn(), onEditList: vi.fn(), onDeleteList: vi.fn(), onBack: vi.fn(),
};
const detailProps = {
  words: [], stats: [], learningProgress: [], testResult: null,
  onUpdateWord: vi.fn(), onDeleteWord: vi.fn(), onAddWord: vi.fn(), onBack: vi.fn(), onEditList: vi.fn(),
};

beforeEach(async () => {
  db.close();
  await Dexie.delete('SpellForgeDB');
  await db.open();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('a list saved with a test date', () => {
  it('shows that day in Word Lists and in the list, and opening and saving it twice keeps it', async () => {
    let list = await savedList();

    render(<WordListsView {...viewProps} wordLists={[list]} />);
    expect(screen.getByText(SHOWN, { exact: false })).toBeInTheDocument();
    cleanup();
    render(<WordListDetail {...detailProps} list={list} />);
    expect(screen.getByText(SHOWN, { exact: false })).toBeInTheDocument();
    cleanup();

    for (let time = 0; time < 2; time++) {
      const { shownInEditor, args } = saveInEditor(list);
      expect(shownInEditor).toBe(DAY);
      const shell = lists();
      act(() => shell.result.current.setEditingList(list));
      await act(() => shell.result.current.handleSaveList(...args));
      list = (await wordListRepo.getById(list.id))!;
      expect(list.testDate?.getTime()).toBe(localMidnight26);
    }
  });

  it('counts as 0 days to the test on the day, at any hour of it', async () => {
    const list = await savedList();
    for (const hour of [0, 10, 23]) {
      const now = new Date(2026, 11, 26, hour, 30).getTime();
      expect(deriveActive([list], [], [], now).daysUntilTest).toBe(0);
    }
    expect(deriveActive([list], [], [], morningOf(25).getTime()).daysUntilTest).toBe(1);
    expect(deriveActive([list], [], [], morningOf(27).getTime()).daysUntilTest).toBeNull();
  });

  // mw-r3lxnc9.90: days are counted on the calendar, not in 24 hours. New York's clocks go back on November 1, 2026 and forward
  // on March 8, 2026, and the gate runs in UTC, which has neither: the case sets the zone.
  type YearMonthDate = [number, number, number];
  it.each<{ when: string; from: YearMonthDate; test: YearMonthDate }>([
    { when: 'the clocks going back', from: [2026, 9, 31], test: [2026, 10, 7] },
    { when: 'the clocks going forward', from: [2026, 2, 7], test: [2026, 2, 14] },
  ])('is 7 days to a test a week on, just after midnight, with $when before it', ({ from, test }) => {
    vi.stubEnv('TZ', 'America/New_York');
    const list: WordList = {
      id: 'l1', profileId: 'p1', name: 'L', language: 'en', testDate: new Date(...test), createdAt: new Date(...from),
      source: 'manual', active: true, archived: false,
    };
    expect(deriveActive([list], [], [], new Date(...from, 0, 30).getTime()).daysUntilTest).toBe(7);
  });

  it.each([
    { on: 25, offered: false },
    { on: 26, offered: true },
    { on: 27, offered: true },
  ])('offers to record its result on December $on: $offered', async ({ on, offered }) => {
    const list = await savedList();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(morningOf(on));
    render(<WordListDetail {...detailProps} list={list} onRecordTestResults={vi.fn()} />);
    expect(screen.queryByTestId('record-test-results-btn') !== null).toBe(offered);
    cleanup();
    render(<WordListsView {...viewProps} wordLists={[list]} onRecordTestResults={vi.fn()} />);
    fireEvent.click(screen.getByTestId(`list-menu-${list.id}`));
    expect(screen.queryByTestId(`record-results-${list.id}`) !== null).toBe(offered);
  });

  it.each([
    { on: 26, archived: false },
    { on: 27, archived: true },
  ])('recorded on December $on, is archived: $archived', async ({ on, archived }) => {
    const list = await savedList();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(morningOf(on));
    const shell = lists();
    act(() => shell.result.current.setViewingList(list));
    await act(() => shell.result.current.handleSaveTestResults([], null));
    expect((await wordListRepo.getById(list.id))?.archived).toBe(archived);
  });

  it('keeps its day when shared by QR code and read back', async () => {
    const list = await savedList();
    await encodeWordListToQr('Shared week', ['cat'], list.testDate);
    const text = qr.toDataURL.mock.lastCall![0];
    const payload = decodeQrPayload(text)!;
    // The code's text is the day as typed, which a phone with the old app reads too.
    expect(payload.t).toBe(DAY);

    const shell = lists();
    await act(() => shell.result.current.handleQrImport(payload));
    const read = (await wordListRepo.getByProfileId(profile.id)).find((l) => l.name === 'Shared week')!;
    expect(read.testDate?.getTime()).toBe(localMidnight26);
    render(<WordListDetail {...detailProps} list={read} />);
    expect(screen.getByText(SHOWN, { exact: false })).toBeInTheDocument();
  });

  it('reads a QR code whose date is no day as a list with no test date', async () => {
    const shell = lists();
    await act(() => shell.result.current.handleQrImport({ v: 1, n: 'Odd', w: ['cat'], t: '2026-02-31' }));
    expect((await wordListRepo.getByProfileId(profile.id))[0].testDate).toBeNull();
  });
});

describe('the dates kept before', () => {
  const utcMidnight = new Date('2026-12-26T00:00:00Z');
  const moment = new Date('2026-12-20T18:31:07Z');
  const list = (testDate: Date): WordList => ({
    id: 'l1', profileId: 'p1', name: 'L', language: 'en', testDate, createdAt: moment, source: 'manual', active: true, archived: false,
  });
  const result = (id: string, testDate: Date): TestResult => ({
    id, wordListId: 'l1', profileId: 'p1', testDate, recordedAt: moment, wordResults: [],
    calculatedPercent: 100, overridePercent: null, finalPercent: 100,
  });

  async function expectMoved() {
    expect((await wordListRepo.getById('l1'))?.testDate?.getTime()).toBe(localMidnight26);
    expect((await testResultRepo.getById('r1'))?.testDate.getTime()).toBe(localMidnight26);
    expect((await testResultRepo.getById('r2'))?.testDate.toISOString()).toBe('2026-12-20T18:31:07.000Z');
    expect((await testResultRepo.getById('r1'))?.recordedAt.getTime()).toBe(moment.getTime());
  }

  it('are moved to local midnight when the database is upgraded', async () => {
    db.close();
    await Dexie.delete('SpellForgeDB');
    const old = new Dexie('SpellForgeDB');
    old.version(17).stores({
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
    });
    await old.table('wordLists').add(list(utcMidnight));
    await old.table('testResults').bulkAdd([result('r1', utcMidnight), result('r2', moment)]);
    old.close();

    await db.open();
    await expectMoved();
  });

  it.each(['replace', 'merge'] as const)('are moved when a backup of that kind is restored (%s)', async (strategy) => {
    const kid = await profileRepo.create({ name: 'Kid', avatar: 'a', themeId: 't', createdAt: moment, settings: {} as never });
    const payload = await exportProfile(kid.id);
    payload.wordLists = [{ ...list(utcMidnight), profileId: kid.id }];
    payload.testResults = [result('r1', utcMidnight), result('r2', moment)].map((r) => ({ ...r, profileId: kid.id }));
    await importProfile(parseExportJson(JSON.stringify(payload)), strategy);
    await expectMoved();
  });
});
