// mw-r3lxnc9.94: a day's page and a word's page read through the repositories, never the tables (CLAUDE.md,
// "Never touch Dexie tables from UI code"), and each shows only the profile it was asked for.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WordDetailView } from '../../src/features/dashboard/word-detail-view';
import { DayDetailView } from '../../src/features/dashboard/day-detail-view';
import { db } from '../../src/data/db';
import type { TechniqueResult, Word, WordLearningProgress, WordStats } from '../../src/contracts/types';

/** Every component file under a folder, sub-folders included. */
function screensUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return screensUnder(path);
    return path.endsWith('.tsx') ? [path] : [];
  });
}

const DAY = new Date(2026, 11, 18, 10, 0, 0);

const attempt = (techniqueId: string): TechniqueResult => ({
  techniqueId,
  timestamp: DAY,
  correct: true,
  responseTimeMs: 1000,
  struggled: false,
  scaffoldingUsed: false,
});

const statsOf = (id: string, profileId: string, over: Partial<WordStats>): WordStats => ({
  id, wordId: 'w1', profileId, lastAsked: DAY, timesAsked: 1, timesWrong: 0, timesStruggledRight: 0, timesEasyRight: 0,
  consecutiveCorrect: 1, consecutiveWrong: 0, longestCorrectStreak: 1, currentBucket: 'learning', nextReviewDate: DAY,
  difficultyScore: 0.5, techniqueHistory: [], ...over,
});

const progressOf = (profileId: string, stage: WordLearningProgress['stage']): WordLearningProgress => ({
  id: `${profileId}:w1`, profileId, wordId: 'w1', wordListId: 'l1', stage, consecutiveSuccesses: 0, consecutiveFailures: 0,
  mastered: false, totalAttempts: 1, totalErrors: 0, lastAttemptAt: DAY, createdAt: DAY,
});

beforeEach(async () => {
  await db.delete();
  await db.open();
  await db.words.put({ id: 'w1', listId: 'l1', profileId: 'p1', text: 'because' } as Word);
});

describe('the screens read through the repositories', () => {
  it('no screen imports the database', () => {
    const screens = ['src/features', 'src/worlds', 'src/shell'].flatMap(screensUnder);
    expect(screens).toContain(join('src/features/dashboard', 'word-detail-view.tsx'));
    expect(screens.filter((path) => /data\/db['"]/.test(readFileSync(path, 'utf8')))).toEqual([]);
  });
});

describe('two profiles with stats for one word', () => {
  // the other profile's rows sort first by id, so a read by word alone would take them
  beforeEach(async () => {
    await db.wordStats.bulkPut([
      statsOf('a-other', 'p0', { timesAsked: 9, timesWrong: 9, consecutiveCorrect: 0, longestCorrectStreak: 7, techniqueHistory: [attempt('other-way')] }),
      statsOf('b-mine', 'p1', { timesAsked: 4, timesWrong: 1, consecutiveCorrect: 2, longestCorrectStreak: 3, techniqueHistory: [attempt('my-way')] }),
    ]);
  });

  it("the word's page shows the stats of the profile asked for", async () => {
    render(<WordDetailView wordId="w1" profileId="p1" onBack={() => {}} />);
    expect(await screen.findByText('3/4 (75%)')).toBeTruthy();
    expect(screen.getByText('My Way')).toBeTruthy();
    expect(screen.queryByText('Other Way')).toBeNull();
    expect(screen.getByText('Best Streak').nextSibling?.textContent).toBe('3');
  });

  it("the word's page takes the learning progress of the profile asked for", async () => {
    await db.wordStats.clear();
    await db.learningProgress.bulkPut([progressOf('p0', 0), progressOf('p1', 2)]);
    render(<WordDetailView wordId="w1" profileId="p1" onBack={() => {}} />);
    expect(await screen.findByText('Familiar')).toBeTruthy();
  });

  it("the day's page shows the word and the attempts of the profile asked for", async () => {
    render(<DayDetailView profileId="p1" dateKey="2026-12-18" sessions={[]} onBack={() => {}} />);
    expect(await screen.findByText('Nailed It (1)')).toBeTruthy();
    expect(screen.getByText('My Way')).toBeTruthy();
    expect(screen.queryByText('Other Way')).toBeNull();
    expect(screen.queryByText('(unknown)')).toBeNull();
    expect(screen.getAllByText('because')).toHaveLength(2); // the summary and the timeline
  });
});
