// tests/unit/qr-share-failure.test.tsx — a QR code that cannot be made is told in plain words,
// never in the QR library's own text (mw-r3lxnc9.108). The real encoder runs.

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QrShare } from '../../src/features/word-lists/qr-share';

describe('QrShare: a list the QR code cannot hold', () => {
  it("says so plainly, not in the library's words, and logs the error", async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    // 100 words of 21 letters: under the app's own byte limit, over what the code holds.
    const words = Array.from({ length: 100 }, (_, i) => `${'a'.repeat(18)}${String(i).padStart(3, '0')}`);
    render(<QrShare listName="Long words" words={words} onClose={vi.fn()} />);

    expect(await screen.findByText('The QR code could not be made, so try a list with fewer words.')).toBeInTheDocument();
    expect(screen.queryByText(/amount of data/i)).not.toBeInTheDocument();
    expect(logged).toHaveBeenCalledWith(expect.any(String), expect.any(Error));
    logged.mockRestore();
  });

  it("keeps the app's own sentence for too many words", async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const words = Array.from({ length: 101 }, (_, i) => `w${i}`);
    render(<QrShare listName="Many" words={words} onClose={vi.fn()} />);

    expect(await screen.findByText('Too many words for a QR code (101). Maximum is 100.')).toBeInTheDocument();
    logged.mockRestore();
  });
});
