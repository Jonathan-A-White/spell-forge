// The Share screen says what a tap did (mw-r3lxnc9.116): a share that fails copies the link and says so, a closed share sheet says nothing,
// and a refused copy never says 'Copied!' but puts the link on the screen, selected, to copy by hand.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { SharePanel } from '../../src/features/settings/share-panel';

const LINK = 'https://kestrel.allmymind.org/';
const COPIED = 'Link copied. Paste it into a message to share it.';
const REFUSED = 'Could not copy the link. Copy it from the box below.';

function phone(parts: { share?: unknown; writeText: (text: string) => Promise<void> }) {
  vi.stubGlobal('navigator', { share: parts.share, clipboard: { writeText: parts.writeText } });
  // A phone that refuses the clipboard refuses the old copy command too.
  document.execCommand = vi.fn().mockReturnValue(false);
}

const refused = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));

async function tap(name: RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
}

/** The read-only box holding the link, with all of it selected. */
function expectLinkSelected() {
  const box = screen.getByRole<HTMLInputElement>('textbox', { name: 'App link to copy' });
  expect(box).toHaveValue(LINK);
  expect(box).toHaveAttribute('readonly');
  expect(box).toHaveFocus();
  expect([box.selectionStart, box.selectionEnd]).toEqual([0, LINK.length]);
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Share via...', () => {
  it('copies the link and says so when the share fails', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    phone({ share: vi.fn().mockRejectedValue(new DOMException('not allowed', 'NotAllowedError')), writeText });
    render(<SharePanel onBack={vi.fn()} />);
    await tap(/Share via/);
    expect(writeText).toHaveBeenCalledWith(LINK);
    expect(screen.getByRole('status')).toHaveTextContent(COPIED);
  });

  it('says nothing when the share sheet is closed again', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    phone({ share: vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError')), writeText });
    render(<SharePanel onBack={vi.fn()} />);
    await tap(/Share via/);
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('puts the link on the screen when the share fails and the copy is refused', async () => {
    phone({ share: vi.fn().mockRejectedValue(new Error('no handler')), writeText: refused });
    render(<SharePanel onBack={vi.fn()} />);
    await tap(/Share via/);
    expect(screen.getByRole('status')).toHaveTextContent(REFUSED);
    expectLinkSelected();
  });

  it("shares Kestrel's name and its one address", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    phone({ share, writeText: refused });
    render(<SharePanel onBack={vi.fn()} />);
    await tap(/Share via/);
    expect(share).toHaveBeenCalledWith({
      title: 'Kestrel',
      text: 'Check out Kestrel — a fun spelling practice app for kids!',
      url: LINK,
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});

describe('Copy Link', () => {
  it("does not say 'Copied!' when the clipboard refuses, and shows the link selected", async () => {
    phone({ writeText: refused });
    render(<SharePanel onBack={vi.fn()} />);
    await tap(/Copy Link/);
    expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
    expectLinkSelected();
    expect(screen.getByRole('status')).toHaveTextContent(REFUSED);
  });

  it("says 'Copied!' for two seconds, and takes away what an earlier refusal showed", async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const writeText = vi.fn().mockImplementationOnce(refused).mockResolvedValue(undefined);
    phone({ writeText });
    render(<SharePanel onBack={vi.fn()} />);
    await tap(/Copy Link/);
    await tap(/Copy Link/);
    expect(writeText).toHaveBeenLastCalledWith(LINK);
    expect(screen.getByText('Copied!')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
    expect(screen.getByText('Copy Link')).toBeInTheDocument();
  });
});
