import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpellingInput } from '../../src/features/practice/spelling-input';
import { CustomKeyboard } from '../../src/features/practice/custom-keyboard';
import { SpellingComparison } from '../../src/features/practice/spelling-comparison';
import { KeyboardInput } from '../../src/features/learning/keyboard-input';

/** Helper: type a word by clicking keys on the custom keyboard */
function typeOnKeyboard(word: string) {
  for (const ch of word.toLowerCase()) {
    fireEvent.click(screen.getByRole('button', { name: ch }));
  }
}

/** Helper: get the display field (role="textbox") */
function getDisplay(label = 'Type the spelling word') {
  return screen.getByRole('textbox', { name: label });
}

describe('SpellingInput', () => {
  const defaultProps = {
    word: 'cat',
    onComplete: vi.fn(),
    tapTargetSize: 48,
  };

  it('should render custom keyboard and check button', () => {
    render(<SpellingInput {...defaultProps} />);

    // Custom keyboard renders letter keys
    expect(screen.getByRole('button', { name: 'a' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'z' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check' })).toBeInTheDocument();
  });

  it('should disable check button when input is empty', () => {
    render(<SpellingInput {...defaultProps} />);

    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
  });

  it('should call onComplete with correct=true and mistakes=0 on correct answer', () => {
    const onComplete = vi.fn();
    render(<SpellingInput {...defaultProps} onComplete={onComplete} />);

    typeOnKeyboard('cat');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
  });

  it('should show comparison view on incorrect answer', () => {
    render(<SpellingInput {...defaultProps} />);

    typeOnKeyboard('kat');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('Not quite right')).toBeInTheDocument();
    expect(screen.getByText('Your attempt')).toBeInTheDocument();
    expect(screen.getByText('Correct spelling')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Now type it correctly' })).toBeInTheDocument();
  });

  it('should transition to retype phase after viewing comparison', () => {
    render(<SpellingInput {...defaultProps} />);

    // Submit wrong answer
    typeOnKeyboard('kat');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    // Click to start retyping
    fireEvent.click(screen.getByRole('button', { name: 'Now type it correctly' }));

    // Should show retype UI with the correct word displayed
    expect(screen.getByText(/Type it correctly/)).toBeInTheDocument();
    expect(screen.getByText('cat')).toBeInTheDocument();
  });

  it('should require correct retype to advance', () => {
    render(<SpellingInput {...defaultProps} />);

    // Submit wrong answer
    typeOnKeyboard('kat');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    // Start retype
    fireEvent.click(screen.getByRole('button', { name: 'Now type it correctly' }));

    // Wrong retype should not advance
    typeOnKeyboard('kat');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    // Should still be on retype 1 of 2 (input cleared)
    expect(screen.getByText(/Type it correctly/)).toBeInTheDocument();
  });

  it('should call onComplete after two correct retypes', () => {
    const onComplete = vi.fn();
    render(<SpellingInput {...defaultProps} onComplete={onComplete} />);

    // Submit wrong answer
    typeOnKeyboard('kat');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    // Start retype
    fireEvent.click(screen.getByRole('button', { name: 'Now type it correctly' }));

    // First correct retype
    typeOnKeyboard('cat');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    // Should still be on retype phase
    expect(screen.getByText(/Type it correctly/)).toBeInTheDocument();

    // Second correct retype
    typeOnKeyboard('cat');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    // Should complete with correct=false (was incorrect initially), mistakes=1, and userInput="kat"
    expect(onComplete).toHaveBeenCalledWith(false, expect.any(Number), 1, 'kat');
  });

  it('should submit on Enter key via physical keyboard', () => {
    const onComplete = vi.fn();
    render(<SpellingInput {...defaultProps} onComplete={onComplete} />);

    const display = getDisplay();
    // Type via physical keyboard
    fireEvent.keyDown(display, { key: 'c' });
    fireEvent.keyDown(display, { key: 'a' });
    fireEvent.keyDown(display, { key: 't' });
    fireEvent.keyDown(display, { key: 'Enter' });

    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
  });

  it('should show scaffolding hints when provided', () => {
    render(
      <SpellingInput
        {...defaultProps}
        word="example"
        scaffolding={{ chunks: ['ex', 'am', 'ple'], hints: ['Sound it out'] }}
      />,
    );

    expect(screen.getByText('ex')).toBeInTheDocument();
    expect(screen.getByText('am')).toBeInTheDocument();
    expect(screen.getByText('ple')).toBeInTheDocument();
    expect(screen.getByText('Sound it out')).toBeInTheDocument();
  });

  it('should allow backspace via custom keyboard', () => {
    render(<SpellingInput {...defaultProps} />);

    const display = getDisplay();
    typeOnKeyboard('cta');
    expect(display.textContent).toContain('cta');

    // Click backspace to remove 'a' -> "ct"
    fireEvent.click(screen.getByRole('button', { name: 'Backspace' }));
    expect(display.textContent).toContain('ct');

    // Backspace again to remove 't' -> "c"
    fireEvent.click(screen.getByRole('button', { name: 'Backspace' }));
    expect(display.textContent).toContain('c');

    // Now type 'at' to get 'cat'
    typeOnKeyboard('at');
    expect(display.textContent).toContain('cat');
  });
});

describe('SpellingInput apostrophe key (mw-2y20jqq)', () => {
  it("lets a child type let's on the keyboard and get it right", () => {
    const onComplete = vi.fn();
    render(<SpellingInput word="let's" onComplete={onComplete} tapTargetSize={48} />);

    for (const ch of ["l", "e", "t", "'", "s"]) {
      fireEvent.click(screen.getByRole('button', { name: ch }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
  });

  it('puts the apostrophe after m at the end of the bottom row, before backspace', () => {
    render(<SpellingInput word="don't" onComplete={vi.fn()} tapTargetSize={48} />);
    const m = screen.getByRole('button', { name: 'm' });
    const apostrophe = screen.getByRole('button', { name: "'" });
    const backspace = screen.getByRole('button', { name: 'Backspace' });
    expect(m.nextElementSibling).toBe(apostrophe);
    expect(apostrophe.nextElementSibling).toBe(backspace);
  });
});

describe('SpellingInput hyphen key (mw-8v1tql6)', () => {
  it('lets a child type well-known on the keyboard and get it right', () => {
    const onComplete = vi.fn();
    render(<SpellingInput word="well-known" onComplete={onComplete} tapTargetSize={48} />);

    for (const ch of 'well-known') {
      fireEvent.click(screen.getByRole('button', { name: ch }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
  });

  it('types a hyphen from a physical keyboard too', () => {
    const onComplete = vi.fn();
    render(<SpellingInput word="well-known" onComplete={onComplete} tapTargetSize={48} />);
    const display = getDisplay();
    for (const key of 'well-known') fireEvent.keyDown(display, { key });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
  });

  it('has a hyphen key on the Spanish keyboard as well', () => {
    render(<CustomKeyboard language="es" onKey={vi.fn()} onBackspace={vi.fn()} onSubmit={vi.fn()} />);
    expect(screen.getByRole('button', { name: '-' })).toBeInTheDocument();
  });
});

describe('SpellingInput space key (mw-w4587eo)', () => {
  it('lets a child type ice cream on the keyboard and get it right', () => {
    const onComplete = vi.fn();
    render(<SpellingInput word="ice cream" onComplete={onComplete} tapTargetSize={48} />);

    for (const ch of 'ice cream') {
      fireEvent.click(screen.getByRole('button', { name: ch === ' ' ? 'Space' : ch }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
  });

  it('types a space from a physical keyboard too', () => {
    const onComplete = vi.fn();
    render(<SpellingInput word="ice cream" onComplete={onComplete} tapTargetSize={48} />);
    const display = getDisplay();
    for (const key of 'ice cream') fireEvent.keyDown(display, { key });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
  });

  it('ignores a space at the start and a second space in a row', () => {
    render(<SpellingInput word="ice cream" onComplete={vi.fn()} tapTargetSize={48} />);
    const space = screen.getByRole('button', { name: 'Space' });
    fireEvent.click(space);
    expect(getDisplay().textContent).not.toMatch(/^\s/);
    typeOnKeyboard('ice');
    fireEvent.click(space);
    fireEvent.click(space);
    typeOnKeyboard('cream');
    expect(getDisplay().textContent).toContain('ice cream');
  });

  it('has a space key on the Spanish keyboard as well', () => {
    render(<CustomKeyboard language="es" onKey={vi.fn()} onBackspace={vi.fn()} onSubmit={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Space' })).toBeInTheDocument();
  });
  describe('a letter the keyboard has no key for', () => {
    it('grades "café" right when "cafe" is typed on the English keyboard', () => {
      const onComplete = vi.fn();
      render(<SpellingInput word="café" onComplete={onComplete} tapTargetSize={48} />);

      typeOnKeyboard('cafe');
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));

      expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
    });

    it('still shows the word with its accent after a wrong try, and takes "cafe" as the retype', () => {
      const onComplete = vi.fn();
      render(<SpellingInput word="café" onComplete={onComplete} tapTargetSize={48} />);

      typeOnKeyboard('cafs');
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));
      expect(screen.getByText('Not quite right')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Now type it correctly' }));
      expect(screen.getByText('café')).toBeInTheDocument();

      for (let i = 0; i < 2; i++) {
        typeOnKeyboard('cafe');
        fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
      }
      expect(onComplete).toHaveBeenCalledWith(false, expect.any(Number), 1, 'cafs');
    });

    it('shows "Correct!" in the comparison when only the accent differs from the word', () => {
      render(<SpellingComparison attempt="cafe" correct="café" fontSize="18px" />);
      expect(screen.getByText('Correct!')).toBeInTheDocument();
    });

    it('still grades a letter the keyboard HAS exactly: Spanish "niño" typed "nino" is wrong', () => {
      const onComplete = vi.fn();
      render(<SpellingInput word="niño" language="es" onComplete={onComplete} tapTargetSize={48} />);

      typeOnKeyboard('nino');
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));

      expect(onComplete).not.toHaveBeenCalled();
      expect(screen.getByText('Not quite right')).toBeInTheDocument();
    });

    it('grades Spanish "niño" right when ñ is typed on the es keyboard', () => {
      const onComplete = vi.fn();
      render(<SpellingInput word="niño" language="es" onComplete={onComplete} tapTargetSize={48} />);

      for (const ch of 'niño') fireEvent.click(screen.getByRole('button', { name: ch }));
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));

      expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
    });

    it('grades a learning-screen KeyboardInput the same way', () => {
      const onComplete = vi.fn();
      render(<KeyboardInput word="café" onComplete={onComplete} tapTargetSize={48} />);
      typeOnKeyboard('cafe');
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));
      expect(onComplete).toHaveBeenCalledWith(true, expect.any(Number), 0);
    });
  });
});
