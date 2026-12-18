// Kestrel home, story spelling-door (mw-9m54psq.15): the screen behind the Spelling door holds everything spelling from today's home, with
// today's labels and lines (docs/kestrel-home.md section 1's table and section 6's picture), opens each by its view id, and tells the tutor
// where he is by counts only, never a word.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentScreen } from '../../src/shell/report-screen';
import { openView, viewRoute } from '../../src/shell/worlds';
import { SpellingDoor, type SpellingDoorProps } from '../../src/worlds/spelling/SpellingDoor';

afterEach(cleanup);

const DESIGN = readFileSync('docs/kestrel-home.md', 'utf8');
const TODAYS_HOME = readFileSync('src/features/dashboard/home-screen.tsx', 'utf8');

/** The labels the design's table puts "Behind the Spelling door", read from the table itself: [label, the view it opens]. */
function behindTheDoor(): Array<[string, string]> {
  const rows: Array<[string, string]> = [];
  for (const line of DESIGN.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 5 || !/Behind the Spelling door/.test(cells[3])) continue;
    const label = /`([^`]+)`/.exec(cells[2])?.[1];
    const view = /`([^`]+)`/.exec(cells[4])?.[1];
    // the first button is two buttons of one place, tested on its own
    if (label && view && !['Start Practice', 'Get Started!'].includes(label)) rows.push([label, view]);
  }
  return rows;
}

const WORDS_OF_THE_CHILD = ['necessary', 'rhythm', 'beautiful'];

function props(over: Partial<SpellingDoorProps> = {}): SpellingDoorProps {
  return {
    practiceReady: 8,
    dueIds: [],
    wordsToLearn: 4,
    activeWords: 18,
    activeLists: 2,
    coins: 7,
    freePlay: false,
    onOpen: vi.fn(),
    onBack: vi.fn(),
    ...over,
  };
}

function draw(over: Partial<SpellingDoorProps> = {}) {
  const p = props(over);
  render(<SpellingDoor {...p} />);
  return p;
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('the design names the screen', () => {
  it('has a view spelling-door in the spelling world at /spelling/spelling-door, opened by its id', () => {
    expect(viewRoute('spelling-door')).toBe('/spelling/spelling-door');
    const open = vi.fn();
    expect(openView('spelling-door', open)).toBe(true);
    expect(open).toHaveBeenCalledWith('spelling-door');
  });

  it("reads the labels from the design's table, four rows behind the door", () => {
    expect(behindTheDoor().map(([label]) => label).sort()).toEqual(['Learn', 'My Words', 'Progress', 'Quiz']);
  });
});

describe('SpellingDoor, the first button', () => {
  it("says 'Start Practice' over the count ready, and opens practice", () => {
    const p = draw();
    expect(screen.getByRole('heading', { name: 'Spelling' })).toBeInTheDocument();
    const first = screen.getByRole('button', { name: /^Start Practice/ });
    expect(first).toHaveTextContent('8 words ready to practice');
    fireEvent.click(first);
    expect(p.onOpen).toHaveBeenCalledWith('practice');
  });

  it('says one word for one', () => {
    draw({ practiceReady: 1 });
    expect(screen.getByRole('button', { name: /^Start Practice/ })).toHaveTextContent('1 word ready to practice');
  });

  it("says 'Start Learning' when none is ready, and opens learning", () => {
    const p = draw({ practiceReady: 0 });
    const first = screen.getByRole('button', { name: /^Start Learning/ });
    expect(first).toHaveTextContent('18 words to learn');
    expect(screen.queryByRole('button', { name: /^Start Practice/ })).toBeNull();
    fireEvent.click(first);
    expect(p.onOpen).toHaveBeenCalledWith('learning');
  });

  it('says one word to learn for one word', () => {
    draw({ practiceReady: 0, activeWords: 1 });
    expect(screen.getByRole('button', { name: /^Start Learning/ })).toHaveTextContent('1 word to learn');
  });

  it("with no words is today's empty state, 'Get Started!', and opens list-editor", () => {
    const p = draw({ practiceReady: 0, activeWords: 0, wordsToLearn: 0, activeLists: 0 });
    const first = screen.getByRole('button', { name: /^Get Started!/ });
    expect(first).toHaveTextContent('Add your first spelling words');
    expect(screen.queryByRole('button', { name: /^Start (Practice|Learning)/ })).toBeNull();
    fireEvent.click(first);
    expect(p.onOpen).toHaveBeenCalledWith('list-editor');
  });
});

describe('SpellingDoor, the words due today', () => {
  it('has no button when none is due', () => {
    draw();
    expect(screen.queryByRole('button', { name: /due today/ })).toBeNull();
  });

  it("opens practice with exactly the due words' ids", () => {
    const p = draw({ dueIds: ['w1', 'w5', 'w9'] });
    const due = screen.getByRole('button', { name: /due today/ });
    expect(due).toHaveTextContent('3 due today');
    fireEvent.click(due);
    expect(p.onOpen).toHaveBeenCalledTimes(1);
    const [view, words] = vi.mocked(p.onOpen).mock.calls[0];
    expect(view).toBe('practice');
    expect([...(words as Set<string>)].sort()).toEqual(['w1', 'w5', 'w9']);
  });
});

describe("SpellingDoor, today's tiles with today's lines", () => {
  it('opens each row the design names by the view the design names', () => {
    for (const [label, view] of behindTheDoor()) {
      const p = draw();
      press(new RegExp(`^${label}`));
      expect(p.onOpen, label).toHaveBeenCalledWith(view);
      cleanup();
    }
  });

  it('carries the lines of the tiles of 0.2.71', () => {
    draw();
    expect(screen.getByRole('button', { name: /^Learn/ })).toHaveTextContent('4 new words');
    expect(screen.getByRole('button', { name: /^Quiz/ })).toHaveTextContent('Test yourself');
    expect(screen.getByRole('button', { name: /^My Words/ })).toHaveTextContent('2 active lists');
    expect(screen.getByRole('button', { name: /^Progress/ })).toHaveTextContent('8/18 practiced');
    // the words are today's: each line is in today's home
    for (const line of ['Test yourself', 'Start Practice', 'Start Learning', 'Get Started!', 'Add your first spelling words', 'Free play!', 'ready to practice', 'practiced']) {
      expect(TODAYS_HOME, line).toContain(line);
    }
  });

  it('says one for one', () => {
    draw({ wordsToLearn: 1, activeLists: 1, coins: 1 });
    expect(screen.getByRole('button', { name: /^Learn/ })).toHaveTextContent('1 new word');
    expect(screen.getByRole('button', { name: /^My Words/ })).toHaveTextContent('1 active list');
    expect(screen.getByRole('button', { name: /^My Words/ })).not.toHaveTextContent('lists');
    expect(screen.getByRole('button', { name: /^Games/ })).toHaveTextContent('1 coin');
    expect(screen.getByRole('button', { name: /^Games/ })).not.toHaveTextContent('coins');
  });

  it('keeps the tiles with no words yet', () => {
    const p = draw({ practiceReady: 0, activeWords: 0, wordsToLearn: 0, activeLists: 0 });
    expect(screen.getByRole('button', { name: /^My Words/ })).toHaveTextContent('0 active lists');
    expect(screen.getByRole('button', { name: /^Progress/ })).toHaveTextContent('0/0 practiced');
    press(/^My Words/);
    expect(p.onOpen).toHaveBeenCalledWith('word-lists');
  });
});

describe('SpellingDoor, Games', () => {
  it('shows his coins and opens practice-games', () => {
    const p = draw();
    const games = screen.getByRole('button', { name: /^Games/ });
    expect(games).toHaveTextContent('7 coins');
    fireEvent.click(games);
    expect(p.onOpen).toHaveBeenCalledWith('practice-games');
  });

  it("says 'Free play!' when every word is known", () => {
    draw({ freePlay: true });
    expect(screen.getByRole('button', { name: /^Games/ })).toHaveTextContent('Free play!');
    expect(screen.getByRole('button', { name: /^Games/ })).not.toHaveTextContent('coin');
  });
});

describe('SpellingDoor, Back', () => {
  it('calls onBack', () => {
    const p = draw();
    press('Go back');
    expect(p.onBack).toHaveBeenCalledTimes(1);
  });
});

describe('SpellingDoor, telling the tutor where he is', () => {
  it("reports its name, 'Spelling', and counts only, never a word", () => {
    draw({ dueIds: ['w1', 'w2'] });
    const report = currentScreen()!;
    expect(report.name).toBe('Spelling');
    expect(report.facts.length).toBeGreaterThan(0);
    const said = JSON.stringify(report);
    expect(said).toMatch(/8/);
    for (const word of WORDS_OF_THE_CHILD) expect(said).not.toContain(word);
    // not even a word's id
    expect(said).not.toContain('w1');
  });

  it('says how many are ready, due and new, and says so again when they change', () => {
    const { unmount } = render(<SpellingDoor {...props({ dueIds: ['a', 'b', 'c'] })} />);
    const facts = currentScreen()!.facts.join('\n');
    expect(facts).toContain('8 words ready to practice');
    expect(facts).toContain('3 due today');
    unmount();
    expect(currentScreen()).toBeUndefined();
  });

  it('reports having no words with no count', () => {
    draw({ practiceReady: 0, activeWords: 0, wordsToLearn: 0, activeLists: 0 });
    expect(currentScreen()!.name).toBe('Spelling');
    expect(currentScreen()!.facts.join('\n')).toContain('No spelling words yet');
  });
});
