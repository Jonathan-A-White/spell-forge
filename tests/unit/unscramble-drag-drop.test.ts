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

  it('no tile uses HTML5 draggable, which a touch screen never starts', () => {
    renderComponent({ scrambledLetters: 'ab', wordLength: 2 });
    expect(document.querySelectorAll('[draggable="true"]')).toHaveLength(0);
  });

  it('drags a tile by pointer onto a slot, and a drop on no slot places nothing', () => {
    renderComponent({ scrambledLetters: 'ab', wordLength: 2 });
    const slots = [screen.getByLabelText('Empty slot 1'), screen.getByLabelText('Empty slot 2')];
    // jsdom has no layout: slot 1 is the box 0-50 and slot 2 the box 60-110, both at y 0-50
    slots.forEach((slot, i) =>
      vi.spyOn(slot, 'getBoundingClientRect').mockReturnValue({
        left: i * 60, right: i * 60 + 50, top: 0, bottom: 50, width: 50, height: 50, x: i * 60, y: 0, toJSON: () => ({}),
      }),
    );
    const letterB = screen.getByLabelText('Letter b');

    fireEvent.pointerDown(letterB, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(letterB, { pointerId: 1, clientX: 200, clientY: 200 });
    expect(screen.getByTestId('unscramble-ghost').textContent).toBe('b');
    fireEvent.pointerUp(letterB, { pointerId: 1, clientX: 200, clientY: 200 });
    expect(screen.queryByTestId('unscramble-ghost')).toBeNull();
    expect(screen.getByLabelText('Empty slot 1')).toBeDefined();
    expect(screen.getByLabelText('Empty slot 2')).toBeDefined();

    fireEvent.pointerDown(letterB, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(letterB, { pointerId: 1, clientX: 80, clientY: 25 });
    expect(slots[1].getAttribute('data-over')).toBe('true');
    fireEvent.pointerUp(letterB, { pointerId: 1, clientX: 80, clientY: 25 });
    expect(screen.getByLabelText('Slot 2: b, tap to remove')).toBeDefined();
    expect(screen.getByLabelText('Empty slot 1')).toBeDefined();
  });

  it('a press that barely moves is a tap: its click places the tile in the first empty slot', () => {
    renderComponent({ scrambledLetters: 'ab', wordLength: 2 });
    const letterA = screen.getByLabelText('Letter a');
    fireEvent.pointerDown(letterA, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(letterA, { pointerId: 1, clientX: 12, clientY: 11 });
    fireEvent.pointerUp(letterA, { pointerId: 1, clientX: 12, clientY: 11 });
    fireEvent.click(letterA);
    expect(screen.getByLabelText('Slot 1: a, tap to remove')).toBeDefined();
  });
});
