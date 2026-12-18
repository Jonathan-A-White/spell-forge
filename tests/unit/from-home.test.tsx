// tests/support/from-home.ts taps today's tile for each place: each of its 14 places reaches the view the tile opens.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render } from '@testing-library/react';
import { HomeScreen } from '../../src/features/dashboard/home-screen';
import { fromHome, homePlaceOf, type HomePlace } from '../support/from-home';
import { paulProfile } from '../fixtures/profiles';
import { paulStreak } from '../fixtures/session-histories';
import { week12List, sampleWords, createWordStats } from '../fixtures/word-lists';

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
});

const VIEW_OF: Record<HomePlace, string> = {
  math: 'maths-home',
  'times-tables': 'times-tables',
  'homework-tutor': 'tutor',
  'my-words': 'word-lists',
  progress: 'progress',
  learn: 'learning',
  quiz: 'quiz',
  games: 'practice-games',
  practice: 'learning',
  calendar: 'practice-calendar',
  coins: 'coin-history',
  collection: 'monster-stable',
  settings: 'settings',
  profiles: 'switch',
};

describe('fromHome', () => {
  it.each(Object.entries(VIEW_OF))('%s opens %s', async (place, view) => {
    const onNavigate = vi.fn();
    const onSwitchProfile = vi.fn(() => onNavigate('switch'));
    const words = sampleWords.filter((w) => w.listId === week12List.id);
    render(
      <HomeScreen
        profile={paulProfile}
        wordLists={[week12List]}
        allWords={words}
        allStats={words.map((w) => createWordStats(w.id, paulProfile.id))}
        streakData={paulStreak}
        coinBalance={null}
        learningProgress={[]}
        onNavigate={onNavigate}
        onSwitchProfile={onSwitchProfile}
        hasMultipleProfiles={false}
      />,
    );
    await fromHome(place as HomePlace);
    expect(onNavigate.mock.calls[0][0]).toBe(view);
  });

  it('names a place by the label a feature file uses, and refuses one it does not know', () => {
    expect(homePlaceOf('My Words')).toBe('my-words');
    expect(homePlaceOf('Times tables')).toBe('times-tables');
    expect(() => homePlaceOf('Nowhere')).toThrow(/Nowhere/);
  });
});
