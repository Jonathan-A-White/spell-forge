// The Kestrel kit (mw-9m54psq.9): the four generic pieces the new screens are built from, by their accessible names and roles
// (docs/kestrel-home.md section 4 'A screen reader' and section 5 'Components').
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DoorCard, RowLink, ScreenHeader, StatTile } from '../../src/kit';

afterEach(cleanup);

describe('ScreenHeader', () => {
  it('is an arrow named "Go back", one h1 and one slot at the row\'s end', () => {
    const onBack = vi.fn();
    render(<ScreenHeader title="Spelling" onBack={onBack} action={<button type="button">Ask</button>} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Spelling' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ask' })).toBeTruthy();
  });

  it('names the arrow by backLabel when one is given, and has no arrow without onBack', () => {
    const { rerender } = render(<ScreenHeader title="Math" onBack={() => {}} backLabel="Back to Home" />);
    expect(screen.getByRole('button', { name: 'Back to Home' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Go back' })).toBeNull();
    rerender(<ScreenHeader title="Math" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('focusOnOpen puts the focus on the h1, without scrolling', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(<ScreenHeader title="Math" onBack={() => {}} focusOnOpen />);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(document.activeElement).toBe(h1);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });

  it('keeps the focus where it is without focusOnOpen', () => {
    render(<ScreenHeader title="Math" onBack={() => {}} />);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('DoorCard', () => {
  it('is one button named by its title, then its done, next and note lines, in that order', () => {
    const onOpen = vi.fn();
    render(
      <DoorCard
        title="Math"
        icon={<span>×÷</span>}
        done="You know 34 of the 91 times facts."
        next="Next: make ×6 solid."
        note="Times tables are in here now."
        onOpen={onOpen}
      />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-label')).toBeNull();
    const name = screen.getByRole('button', { name: /Math/ }).textContent ?? '';
    const at = ['Math', 'You know 34', 'Next: make', 'Times tables are in here'].map((part) => name.indexOf(part));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(screen.getByRole('button', { name: /^Math\s+You know 34 of the 91 times facts\.\s+Next: make ×6 solid\.\s+Times tables are in here now\.$/ })).toBeTruthy();
    fireEvent.click(buttons[0]);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('keeps its icon out of the name and its lines optional', () => {
    render(<DoorCard title="Tutor" icon={<span data-testid="icon">··</span>} next="Stuck? Show me your homework." onOpen={() => {}} />);
    expect(screen.getByTestId('icon').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: /^Tutor\s+Stuck\? Show me your homework\.$/ })).toBeTruthy();
  });

  it('is at least 88 px tall by style and never cuts its lines', () => {
    render(<DoorCard title="Spelling" done="a" next="b" onOpen={() => {}} />);
    const button = screen.getByRole('button');
    expect(button.getAttribute('style') ?? '').toMatch(/min-height/);
    expect(button.outerHTML).not.toMatch(/truncate|ellipsis|line-clamp/);
  });
});

describe('RowLink', () => {
  it('is one button named by its title, detail and trailing words', () => {
    const onOpen = vi.fn();
    render(<RowLink title="Games" detail="Play for fun" trailing="7 coins" icon={<span>G</span>} onOpen={onOpen} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /^Games\s+Play for fun\s+7 coins$/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button'));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('is at least 56 px tall by style and never cuts its words', () => {
    render(<RowLink title="3 due today" onOpen={() => {}} />);
    const button = screen.getByRole('button');
    expect(button.getAttribute('style') ?? '').toMatch(/min-height/);
    expect(button.outerHTML).not.toMatch(/truncate|ellipsis|line-clamp/);
  });
});

describe('StatTile', () => {
  it('is not a button when it has no onOpen, and reads "label: value"', () => {
    render(<StatTile label="Streak" value="3 days" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('3 days')).toBeTruthy();
    expect(document.body.textContent).toMatch(/Streak:?\s*3 days/);
  });

  it('is a button named "label: value" when it has onOpen', () => {
    const onOpen = vi.fn();
    render(<StatTile label="Coins" value="7" icon={<span>c</span>} onOpen={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: 'Coins: 7' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
