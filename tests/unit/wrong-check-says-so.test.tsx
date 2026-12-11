// mw-0cmj09r: a wrong Check says so ('Not quite, try again') until the next key.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { KeyboardInput } from '../../src/features/learning/keyboard-input';
import { SpellingInput } from '../../src/features/practice/spelling-input';

const LINE = 'Not quite, try again';

function typeKeys(field: HTMLElement, text: string) {
  for (const ch of text) fireEvent.keyDown(field, { key: ch });
}

describe('KeyboardInput: a wrong Check says so', () => {
  it('shows the line (role=status) after a wrong Check and removes it at the next key', () => {
    const onComplete = vi.fn();
    render(<KeyboardInput word="let's" onComplete={onComplete} tapTargetSize={48} />);
    const field = screen.getByRole('textbox', { name: 'Type the spelling word' });
    expect(screen.queryByText(LINE)).toBeNull();

    typeKeys(field, 'lets');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    const line = screen.getByRole('status');
    expect(line).toHaveTextContent(LINE);
    expect(onComplete).not.toHaveBeenCalled();
    // the red border stays too
    expect(field.className).toContain('border-red-400');

    typeKeys(field, 'l');
    expect(screen.queryByText(LINE)).toBeNull();
    expect(field.className).not.toContain('border-red-400');
  });

  it('keeps the line on screen past the old 600 ms flash', () => {
    vi.useFakeTimers();
    try {
      render(<KeyboardInput word="cat" onComplete={vi.fn()} tapTargetSize={48} />);
      const field = screen.getByRole('textbox', { name: 'Type the spelling word' });
      typeKeys(field, 'd');
      fireEvent.keyDown(field, { key: 'Enter' });
      vi.advanceTimersByTime(5000);
      expect(screen.getByRole('status')).toHaveTextContent(LINE);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows no such line on a right Check', () => {
    const onComplete = vi.fn();
    render(<KeyboardInput word="cat" onComplete={onComplete} tapTargetSize={48} />);
    const field = screen.getByRole('textbox', { name: 'Type the spelling word' });
    typeKeys(field, 'cat');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
    expect(screen.queryByText(LINE)).toBeNull();
  });
});

describe('SpellingInput retype: a wrong retype says so', () => {
  it('shows the line after a wrong retype and removes it at the next key', () => {
    render(<SpellingInput word="cat" onComplete={vi.fn()} tapTargetSize={48} />);
    typeKeys(screen.getByRole('textbox', { name: 'Type the spelling word' }), 'cot');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    fireEvent.click(screen.getByRole('button', { name: 'Now type it correctly' }));

    const field = screen.getByRole('textbox', { name: 'Retype the word correctly' });
    typeKeys(field, 'cot');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('status')).toHaveTextContent(LINE);

    typeKeys(field, 'c');
    expect(screen.queryByText(LINE)).toBeNull();
  });
});
