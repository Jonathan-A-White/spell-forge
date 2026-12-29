// tests/unit/list-editor-photo-failure.test.tsx — mw-30tz7uw: a photo reader that cannot load, or a photo it
// cannot read, is told as that and not as 'No words found'. The list editor over the real photo-import
// module and the real OCR classes; only the engine's loader and what it reads are stood in for.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PrivateKey } from '@bsv/sdk';
import type { WordList } from '../../src/contracts/types';
import { db } from '../../src/data/db';
import { bsvWalletRepo } from '../../src/data/repositories';
import { ListEditor } from '../../src/features/word-lists/list-editor';
import { PHOTO_IMPORT_DEADLINE_MS, pollPhotoImports } from '../../src/features/word-lists/photo-import';
import {
  createTesseractRecognizer,
  LocalOcrProvider,
  OcrManagerImpl,
  RemoteOcrProvider,
  type OcrManager,
  type RecognizerFn,
} from '../../src/ocr';

// Only the factory's door is stood in for: it is used when a test gives him a wallet key.
vi.mock('../../src/grist', async (original) => ({
  ...(await original<typeof import('../../src/grist')>()),
  sendGrist: vi.fn(async () => ({ txid: 'direct:abc', seq: 7, mill: 'mill-key' })),
  shrinkPhoto: vi.fn(async () => ({ bytes: new Uint8Array([1]), mime: 'image/jpeg' })),
}));

const list: WordList = {
  id: 'list-1',
  profileId: 'profile-1',
  name: 'Week 1',
  language: 'en',
  testDate: null,
  createdAt: new Date('2026-01-15'),
  source: 'manual',
  active: true,
  archived: false,
};

const managerOf = (recognizer: RecognizerFn) =>
  new OcrManagerImpl(new LocalOcrProvider(recognizer), new RemoteOcrProvider());

/** The connection dropped before the reader was ever fetched. */
const cannotLoad = () =>
  managerOf(createTesseractRecognizer(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))));
/** A dim photo: the reader runs and gives only stray letter runs. */
const onlyNoise = () => managerOf(async () => ({ text: 'a fat fis alia erg wri serge ing', confidence: 0.45 }));
const otherFault = () => ({ extractWords: () => Promise.reject(new Error('boom')), setRemoteEndpoint: vi.fn() });

/** He opens a list and picks a photo of the sheet; with no wallet the phone reads it itself. */
function pickPhoto(ocrManager: OcrManager) {
  render(
    <ListEditor list={list} existingWords={[]} ocrManager={ocrManager} profileId="profile-1" onSave={vi.fn()} onCancel={vi.fn()} />,
  );
  fireEvent.change(screen.getByTestId('camera-file-input'), {
    target: { files: [new File(['photo'], 'list.jpg', { type: 'image/jpeg' })] },
  });
}

/** With a wallet key the factory takes the photo, and the phone is left waiting for its answer. */
async function pickPhotoSentToTheFactory() {
  await bsvWalletRepo.save({
    id: 'w1',
    kind: 'wif',
    network: 'testnet',
    material: PrivateKey.fromRandom().toWif([0xef]),
    address: 'addr',
    createdAt: new Date(),
  });
  pickPhoto(otherFault());
  await waitFor(async () => expect((await db.photoImports.toArray())[0]?.txid).toBe('direct:abc'));
}

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await db.wordLists.put(list);
});

describe('ListEditor: why a photo was not read (mw-30tz7uw)', () => {
  it('says the photo reader could not load, not that the photo was unclear', async () => {
    pickPhoto(cannotLoad());

    expect(await screen.findByText(/Couldn't load the photo reader/)).toBeInTheDocument();
    expect(screen.queryByText(/No words found/)).not.toBeInTheDocument();
  });

  it('says the words in the photo could not be read', async () => {
    pickPhoto(onlyNoise());

    expect(
      await screen.findByText(
        "Couldn't read the words in this photo. Try again with more light, hold the phone steady, and fill the frame with the list.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/No words found/)).not.toBeInTheDocument();
  });

  it("says 'No words found' when the read fails for another reason", async () => {
    pickPhoto(otherFault());

    expect(await screen.findByText('No words found. Try a clearer photo.')).toBeInTheDocument();
  });

  it('says the same later, when the factory is silent to the deadline and the reader cannot load', async () => {
    await pickPhotoSentToTheFactory();

    await act(() => pollPhotoImports(Date.now() + PHOTO_IMPORT_DEADLINE_MS, { ocrManager: cannotLoad() }));

    expect(await screen.findByText(/Couldn't load the photo reader/)).toBeInTheDocument();
    expect(screen.queryByText(/No words found/)).not.toBeInTheDocument();
  });

  it("says 'No words found' for a stored failed import that kept no reason", async () => {
    await pickPhotoSentToTheFactory();

    // A row an older version of the app settled: failed, with nothing of why.
    await act(() => db.photoImports.toCollection().modify({ status: 'failed', photo: undefined }));

    expect(await screen.findByText('No words found. Try a clearer photo.')).toBeInTheDocument();
  });
});
