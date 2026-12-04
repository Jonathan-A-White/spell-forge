import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { createElement } from 'react';
import { UnscrambleDragDrop } from '../../src/features/practice/unscramble-drag-drop';

// Mock haptics
vi.mock('../../src/core/haptics', () => ({
  hapticTap: vi.fn(),
  hapticError: vi.fn(),
  hapticSuccess: vi.fn(),
}));

// Mock ResizeObserver
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

function renderComponent(props: Partial<Parameters<typeof UnscrambleDragDrop>[0]> = {}) {
  const defaultProps = {
    scrambledLetters: 'tca',
    wordLength: 3,
    onSubmit: vi.fn(),
    tapTargetSize: 48,
    submitLabel: 'Submit',
    ...props,
  };
  return {
    ...render(createElement(UnscrambleDragDrop, defaultProps)),
    onSubmit: defaultProps.onSubmit,
  };
}

describe('UnscrambleDragDrop', () => {
  it('renders all scrambled letters as bank tiles', () => {
    renderComponent({ scrambledLetters: 'tca' });
    expect(screen.getByLabelText('Letter t')).toBeDefined();
    expect(screen.getByLabelText('Letter c')).toBeDefined();
    expect(screen.getByLabelText('Letter a')).toBeDefined();
  });

  it('renders correct number of empty slots', () => {
    renderComponent({ scrambledLetters: 'tca', wordLength: 3 });
    expect(screen.getByLabelText('Empty slot 1')).toBeDefined();
    expect(screen.getByLabelText('Empty slot 2')).toBeDefined();
    expect(screen.getByLabelText('Empty slot 3')).toBeDefined();
  });

  it('places a letter into the first empty slot on tap', () => {
    renderComponent({ scrambledLetters: 'tca' });
    fireEvent.click(screen.getByLabelText('Letter t'));
    // After placing, slot 1 should have the letter
    expect(screen.getByLabelText('Slot 1: t, tap to remove')).toBeDefined();
  });

  it('removes a placed letter when its slot is tapped', () => {
    renderComponent({ scrambledLetters: 'tca' });
    // Place letter
    fireEvent.click(screen.getByLabelText('Letter t'));
    expect(screen.getByLabelText('Slot 1: t, tap to remove')).toBeDefined();
    // Remove by clicking slot
    fireEvent.click(screen.getByLabelText('Slot 1: t, tap to remove'));
    expect(screen.getByLabelText('Empty slot 1')).toBeDefined();
  });

  it('disables submit button when not all letters are placed', () => {
    renderComponent({ scrambledLetters: 'tca' });
    const submitBtn = screen.getByText('Submit');
    expect(submitBtn).toBeDisabled();
  });

  it('calls onSubmit with the arranged answer when all letters are placed and submit clicked', () => {
    const { onSubmit } = renderComponent({ scrambledLetters: 'tca' });
    // Place all letters: t, c, a
    fireEvent.click(screen.getByLabelText('Letter t'));
    fireEvent.click(screen.getByLabelText('Letter c'));
    fireEvent.click(screen.getByLabelText('Letter a'));
    // Submit
    fireEvent.click(screen.getByText('Submit'));
    expect(onSubmit).toHaveBeenCalledWith('tca');
  });

  it('does not allow interaction when disabled', () => {
    renderComponent({ scrambledLetters: 'tca', disabled: true });
    fireEvent.click(screen.getByLabelText('Letter t'));
    // Should still show empty slot 1
    expect(screen.getByLabelText('Empty slot 1')).toBeDefined();
  });

  it('renders drag hint text', () => {
    renderComponent();
    expect(screen.getByText('Tap a letter to place it in the next empty slot. Tap a placed letter to remove it.')).toBeDefined();
  });

  it('drags a letter onto a slot with pointer events (mw-g2cslw4.63)', () => {
    renderComponent({ scrambledLetters: 'ab', wordLength: 2 });
    const letterA = screen.getByLabelText('Letter a');
    const slot2 = screen.getByLabelText('Empty slot 2');
    expect(letterA.getAttribute('draggable')).toBeNull();
    // jsdom has no layout: slot 2 sits at x 100..150, y 0..50
    slot2.getBoundingClientRect = () => ({ left: 100, right: 150, top: 0, bottom: 50, x: 100, y: 0, width: 50, height: 50, toJSON: () => ({}) });

    fireEvent.pointerDown(letterA, { clientX: 10, clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(letterA, { clientX: 60, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(letterA, { clientX: 120, clientY: 20, pointerId: 1 });
    fireEvent.pointerUp(letterA, { clientX: 120, clientY: 20, pointerId: 1 });
    fireEvent.click(letterA); // the click a browser may send after the release is not a tap

    expect(screen.getByLabelText('Slot 2: a, tap to remove')).toBeDefined();
    expect(screen.getByLabelText('Empty slot 1')).toBeDefined();
  });

  it('a letter dropped on no slot stays in the bank, and a press without a move is a tap', () => {
    renderComponent({ scrambledLetters: 'ab', wordLength: 2 });
    const letterA = screen.getByLabelText('Letter a');
    fireEvent.pointerDown(letterA, { clientX: 10, clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(letterA, { clientX: 300, clientY: 300, pointerId: 1 });
    fireEvent.pointerUp(letterA, { clientX: 300, clientY: 300, pointerId: 1 });
    fireEvent.click(letterA);
    expect(screen.getByLabelText('Letter a')).toBeDefined();
    expect(screen.getByLabelText('Empty slot 1')).toBeDefined();

    fireEvent.pointerDown(letterA, { clientX: 10, clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(letterA, { clientX: 10, clientY: 200, pointerId: 1 });
    fireEvent.click(letterA);
    expect(screen.getByLabelText('Slot 1: a, tap to remove')).toBeDefined();
  });
});
