// The rewards world (mw-9m54psq.8): Games, the collection, the coin history and the calendar are a world of their own,
// their ids kept, drawn by src/shell/screens/rewards.tsx. What a child sees does not change.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Shell } from '../../src/shell/Shell';
import { AppProvider } from '../../src/shell/app-context';
import { useApp } from '../../src/shell/app-state';
import { restoreLastRoute, forgetTrail } from '../../src/shell/last-route';
import { WORLDS, WORLD_ENTRY, VIEWS, viewRoute, viewWorld, viewAtRoute, type ViewId } from '../../src/shell/worlds';
import { TALK_WORLDS } from '../../src/features/front-door/front-door-flow';
import { db } from '../../src/data/db';
import { profileRepo } from '../../src/data/repositories';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import { leaveTheDoor } from '../support/leave-the-door';

const REWARD_VIEWS = ['practice-games', 'monster-stable', 'coin-history', 'practice-calendar'] as const;

describe('the rewards world in the table of screens', () => {
  it('is a world called Rewards with no entry screen of its own', () => {
    expect(WORLDS.find((w) => w.id === 'rewards')?.title).toBe('Rewards');
    expect(WORLD_ENTRY.rewards).toBeUndefined();
  });

  it('holds the four screens at /rewards/<id>, their ids kept, and nothing else', () => {
    for (const id of REWARD_VIEWS) {
      expect(viewWorld(id)).toBe('rewards');
      expect(viewRoute(id)).toBe(`/rewards/${id}`);
      expect(viewAtRoute(`/spelling/${id}`)).toBeUndefined();
    }
    expect(VIEWS.filter((v) => v.world === 'rewards').map((v) => v.id).sort()).toEqual([...REWARD_VIEWS].sort());
  });

  it("leaves 'rewards' out of the tutor's worlds: the sleeping tutor offers Spelling and Math only", () => {
    expect([...TALK_WORLDS]).toEqual(['spelling', 'maths']);
  });

  it('draws no reward screen from the spelling world', () => {
    const source = readFileSync(join(__dirname, '../../src/shell/screens/spelling.tsx'), 'utf8');
    expect(source).not.toMatch(/features\/rewards|CoinHistory|PracticeCalendar|PracticeGames/);
  });
});

describe('a kept place with an old route', () => {
  beforeEach(() => {
    localStorage.clear();
    forgetTrail();
    window.history.replaceState(null, '', '/');
  });

  it('is let go: the fallback is given, never a blank screen', () => {
    localStorage.setItem('sf-last-route', '/spelling/monster-stable');
    expect(restoreLastRoute('door')).toBe('door');
    localStorage.setItem('sf-trail', JSON.stringify(['/spelling/coin-history']));
    forgetTrail();
    expect(restoreLastRoute('door')).toBe('door');
  });

  it('is kept at its new route', () => {
    localStorage.setItem('sf-last-route', '/rewards/monster-stable');
    forgetTrail();
    expect(restoreLastRoute('door')).toBe('monster-stable');
  });
});

describe('each reward screen, drawn through WorldSwitch', () => {
  beforeEach(async () => {
    cleanup();
    localStorage.clear();
    forgetTrail();
    window.history.replaceState(null, '', '/');
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);
    await db.delete();
    await db.open();
    await profileRepo.create({
      name: 'Rowan',
      avatar: 'dragon-forge-1',
      themeId: 'dragon-forge',
      createdAt: new Date(),
      settings: { ...DEFAULT_SETTINGS },
      status: 'active',
    });
  });
  afterEach(cleanup);

  function Go({ id }: { id: ViewId }) {
    const { go } = useApp();
    return <button onClick={() => go(id)}>{`go ${id}`}</button>;
  }

  const SHOWS: Record<(typeof REWARD_VIEWS)[number], { back: string }> = {
    // a child with no words yet meets Games' own gate, and its Go Back
    'practice-games': { back: 'Go Back' },
    'monster-stable': { back: 'Back to home' },
    'coin-history': { back: 'Back' },
    'practice-calendar': { back: 'Back' },
  };

  for (const id of REWARD_VIEWS) {
    it(`${id} shows its screen and Back leaves it`, async () => {
      render(
        <AppProvider>
          <Shell />
          <Go id={id} />
        </AppProvider>,
      );
      await leaveTheDoor();
      await screen.findByText(/Hey, Rowan!/);
      fireEvent.click(screen.getByText(`go ${id}`));
      const { back } = SHOWS[id];
      const backButton = await screen.findByRole('button', { name: back });
      expect(screen.queryByText(/Hey, Rowan!/)).not.toBeInTheDocument();
      if (id === 'practice-games') expect(screen.getByText(/Learn your spelling words first/)).toBeInTheDocument();
      if (id === 'coin-history') expect(await screen.findByText('coins available')).toBeInTheDocument();
      if (id === 'practice-calendar') expect(await screen.findByText('day streak')).toBeInTheDocument();
      if (id === 'monster-stable') expect(await screen.findByText(/cards? collected/)).toBeInTheDocument();
      fireEvent.click(backButton);
      await waitFor(() => expect(screen.getByText(/Hey, Rowan!/)).toBeInTheDocument());
    });
  }
});
