// mw-g2cslw4.114: the Archive / Delete confirm dialog of Who is learning keeps the focus the way its aria-modal says: focus moves in,
// Tab goes round its two buttons, Escape cancels and the focus goes back to the button that opened it.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WhoIsLearning } from '../../src/worlds/grown-ups/WhoIsLearning';
import { emmaProfile, paulProfile } from '../fixtures/profiles';

function open(kind: 'Archive' | 'Delete') {
  const onArchive = vi.fn();
  const onDelete = vi.fn();
  render(
    <WhoIsLearning
      learners={[paulProfile, emmaProfile]}
      archived={[]}
      activeId={paulProfile.id}
      onSwitch={() => undefined}
      onAdd={() => undefined}
      onArchive={onArchive}
      onRestore={() => undefined}
      onDelete={onDelete}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: `Manage ${paulProfile.name}` }));
  const opener = screen.getByRole('button', { name: kind });
  opener.focus();
  fireEvent.click(opener);
  return { opener, onArchive, onDelete, dialog: screen.getByRole('dialog') };
}

describe.each(['Archive', 'Delete'] as const)('the %s confirm dialog', (kind) => {
  it('takes the focus when it opens', () => {
    const { dialog } = open(kind);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('keeps Tab inside: from the last button to the first, and Shift+Tab from the first to the last', () => {
    const { dialog } = open(kind);
    const [first, last] = Array.from(dialog.querySelectorAll<HTMLElement>('button'));
    expect(first.textContent).toBe('Cancel');
    expect(last.textContent).toBe(kind);
    last.focus();
    expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(false);
    expect(document.activeElement).toBe(first);
    expect(fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(last);
    // Shift+Tab from the dialog itself, where the focus lands on open, goes to the last button
    dialog.focus();
    expect(fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(last);
  });

  it('cancels on Escape without archiving or deleting, and gives the focus back to the button that opened it', () => {
    const { opener, onArchive, onDelete } = open(kind);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onArchive).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(opener);
  });

  it('gives the focus back on Cancel too', () => {
    const { opener } = open(kind);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
