import { describe, it, expect, vi, afterEach } from 'vitest';
import { broadcastWithPendingSpend, isAlreadyBroadcastError } from '../../src/bsv/broadcast';
import { ChainError } from '../../src/bsv/chain-error';
import { WhatsOnChainProvider } from '../../src/bsv/whatsonchain-provider';
import { db } from '../../src/data/db';
import { bsvPendingSpendRepo } from '../../src/data/repositories';
import type { ChainConfig } from '../../src/bsv/config';

describe('isAlreadyBroadcastError', () => {
  it.each([
    'WhatsOnChain said 400: unexpected response code 500: 257: txn-already-known',
    'WhatsOnChain said 400: 18: txn-already-in-mempool',
    'WhatsOnChain said 400: Transaction already in the mempool',
    'WhatsOnChain said 400: transaction already known',
    'WhatsOnChain said 409: Already in mempool',
    'WhatsOnChain said 400: already-known',
  ])('recognizes the node saying it already has the transaction: %s', (message) => {
    expect(isAlreadyBroadcastError(new ChainError(message, { status: 400 }))).toBe(true);
  });

  it.each([
    'WhatsOnChain said 400: 258: txn-mempool-conflict',
    'WhatsOnChain said 400: bad-txns-inputs-missingorspent',
    'WhatsOnChain said 400: bad-txns-inputs-duplicate',
    'Could not reach WhatsOnChain after 3 tries (offline, or rate-limited: its 429 reply carries no CORS header)',
    'WhatsOnChain rate-limited the request (429) after retries',
  ])('does not mistake a real failure for success: %s', (message) => {
    expect(isAlreadyBroadcastError(new ChainError(message))).toBe(false);
  });
});

describe('broadcastWithPendingSpend: a server that goes silent (mw-svm3a3g)', () => {
  const config: ChainConfig = {
    network: 'testnet',
    providerBaseUrl: 'https://api.whatsonchain.com/v1/bsv/test',
    anchorAddress: '',
    feeRateSatPerKb: 1,
    collectionId: 'spellforge-leaderboard-testnet',
  };

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects after 30 s and keeps the pending spend, for the node may have accepted it', async () => {
    await db.delete();
    await db.open();
    // Only the limit's own timer: the database under the repository needs the real setImmediate.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const fetchFn = vi.fn<typeof fetch>(() => new Promise<Response>(() => {}));

    let failure: unknown;
    broadcastWithPendingSpend({
      provider: new WhatsOnChainProvider(config, fetchFn),
      pendingSpendRepo: bsvPendingSpendRepo,
      hex: 'deadbeef',
      txid: 'T1',
      outpoints: ['X:1'],
    }).catch((error: unknown) => {
      failure = error;
    });
    await vi.waitFor(() => expect(fetchFn).toHaveBeenCalledTimes(1));
    await vi.advanceTimersByTimeAsync(30_000);

    expect(failure).toBeInstanceOf(ChainError);
    expect((failure as ChainError).status).toBeUndefined();
    vi.useRealTimers();
    expect(await bsvPendingSpendRepo.getAll()).toMatchObject([{ txid: 'T1', outpoints: ['X:1'] }]);
  });
});
