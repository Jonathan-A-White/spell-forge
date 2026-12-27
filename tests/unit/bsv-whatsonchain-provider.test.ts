import { describe, it, expect, vi, afterEach } from 'vitest';
import { WhatsOnChainProvider } from '../../src/bsv/whatsonchain-provider';
import { ChainError } from '../../src/bsv/chain-error';
import type { ChainConfig } from '../../src/bsv/config';
import unspentFixture from '../fixtures/bsv/unspent.json';
import historyFixture from '../fixtures/bsv/history.json';
import unconfirmedHistoryFixture from '../fixtures/bsv/unconfirmed-history.json';

const testConfig: ChainConfig = {
  network: 'testnet',
  providerBaseUrl: 'https://api.whatsonchain.com/v1/bsv/test',
  anchorAddress: 'mpHF9jLctkpJfgBkksYVbdVvhqcYm5MS2b',
  feeRateSatPerKb: 1,
  collectionId: 'spellforge-leaderboard-testnet',
};

const address = 'mpHF9jLctkpJfgBkksYVbdVvhqcYm5MS2b';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function noopDelay() {
  return vi.fn().mockResolvedValue(undefined);
}

describe('WhatsOnChainProvider', () => {
  it('getUtxos returns typed UTXOs from a URL under the configured base', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(unspentFixture));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const utxos = await provider.getUtxos(address);

    expect(utxos).toEqual([
      { txid: unspentFixture[0].tx_hash, vout: 0, satoshis: 600, height: 2432624 },
      { txid: unspentFixture[1].tx_hash, vout: 1, satoshis: 400, height: 2432700 },
    ]);

    const [requestedUrl] = fetchFn.mock.calls[0];
    expect(String(requestedUrl)).toMatch(/^https:\/\/api\.whatsonchain\.com\/v1\/bsv\/test/);
    expect(String(requestedUrl)).toContain(`/address/${address}/unspent`);
  });

  it('getUtxos lists an outpoint WhatsOnChain double-lists around confirmation only once, keeping the entry with the greater height', async () => {
    // Observed live 2026-09-23: /unspent listed a freshly-confirmed outpoint twice, once at
    // height 0 and once at its real height. Spending both copies is rejected by the node as
    // "bad-txns-inputs-duplicate". Covers both orders the two copies can arrive in.
    const [first, second] = unspentFixture;
    const fetchFn = vi.fn().mockResolvedValue(
      jsonResponse([
        { ...first, height: 0 },
        second,
        { ...first, height: 2432800 },
        { ...second, height: 0 },
      ]),
    );
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const utxos = await provider.getUtxos(address);

    expect(utxos).toEqual([
      { txid: first.tx_hash, vout: 0, satoshis: 600, height: 2432800 },
      { txid: second.tx_hash, vout: 1, satoshis: 400, height: 2432700 },
    ]);
  });

  it('retries once after a 429 then returns the result on 200, waiting via the injected delay', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(jsonResponse(unspentFixture));
    const delay = noopDelay();
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, delay);

    const utxos = await provider.getUtxos(address);

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(delay).toHaveBeenCalledTimes(1);
    expect(utxos).toHaveLength(2);
  });

  it('throws a ChainError after three consecutive 429s, calling fetch exactly three times', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('rate limited', { status: 429 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    await expect(provider.getUtxos(address)).rejects.toThrow(ChainError);
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it('retries a rejected fetch the same as a 429, then returns the result on 200, waiting via the injected delay', async () => {
    // A browser sees WhatsOnChain's 429 as a rejected fetch, not a response: its 429 body
    // carries no access-control-allow-origin header, so a cross-origin fetch throws TypeError
    // instead of resolving with status 429 (mw-0ym9.17).
    const fetchFn = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(unspentFixture));
    const delay = noopDelay();
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, delay);

    const utxos = await provider.getUtxos(address);

    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(delay).toHaveBeenNthCalledWith(1, 500);
    expect(delay).toHaveBeenNthCalledWith(2, 1000);
    expect(utxos).toHaveLength(2);
  });

  it('throws a ChainError naming both offline and rate-limiting when fetch rejects on every attempt, never trying a 4th time', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    let caught: unknown;
    try {
      await provider.getUtxos(address);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChainError);
    expect((caught as Error).message).toMatch(/offline/i);
    expect((caught as Error).message).toMatch(/rate-limit/i);
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it('spaces two requests issued at once by the hard-coded minimum, via the injected delay', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(unspentFixture))
      .mockResolvedValueOnce(jsonResponse(historyFixture));
    const delay = noopDelay();
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, delay);

    const [utxos, history] = await Promise.all([
      provider.getUtxos(address),
      provider.getAddressHistory(address),
    ]);

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(delay).toHaveBeenCalledTimes(1);
    expect(delay).toHaveBeenCalledWith(350);

    const [, secondFetchOrder] = fetchFn.mock.invocationCallOrder;
    const [delayOrder] = delay.mock.invocationCallOrder;
    expect(delayOrder).toBeLessThan(secondFetchOrder);

    expect(utxos).toHaveLength(2);
    expect(history).toHaveLength(2);
  });

  it('throws a readable ChainError on a non-2xx response', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('boom', { status: 500 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    await expect(provider.getUtxos(address)).rejects.toThrow(/WhatsOnChain said 500/);
  });

  it('getAddressHistory returns txids with heights from the history fixture', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(historyFixture));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const history = await provider.getAddressHistory(address);

    expect(history).toEqual([
      { txid: historyFixture[0].tx_hash, height: 2432624 },
      { txid: historyFixture[1].tx_hash, height: 0 },
    ]);

    const [requestedUrl] = fetchFn.mock.calls[0];
    expect(String(requestedUrl)).toContain(`/address/${address}/history`);
  });

  it('getTransactionHex returns the trimmed hex body from the tx/{txid}/hex route', async () => {
    const txid = 'a1b2c3d4';
    const fetchFn = vi.fn().mockResolvedValue(new Response('  deadbeef00\n', { status: 200 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const hex = await provider.getTransactionHex(txid);

    expect(hex).toBe('deadbeef00');
    const [requestedUrl] = fetchFn.mock.calls[0];
    expect(String(requestedUrl)).toContain(`/tx/${txid}/hex`);
  });

  it('broadcast posts the tx hex to tx/raw and returns the unquoted txid', async () => {
    const txHex = 'deadbeef00';
    const fetchFn = vi.fn().mockResolvedValue(new Response('"resulttxid123"', { status: 200 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const txid = await provider.broadcast(txHex);

    expect(txid).toBe('resulttxid123');
    const [requestedUrl, requestInit] = fetchFn.mock.calls[0];
    expect(String(requestedUrl)).toContain('/tx/raw');
    expect(requestInit?.method).toBe('POST');
    expect(requestInit?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(requestInit?.body as string)).toEqual({ txhex: txHex });
  });

  it('broadcast throws a readable ChainError when the node rejects the transaction', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('tx has no inputs', { status: 400 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    await expect(provider.broadcast('deadbeef')).rejects.toThrow(/WhatsOnChain said 400/);
  });

  it('carries the response body text after the status when the node rejects a broadcast', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(new Response('bad-txns-inputs-missingorspent', { status: 400 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    let caught: unknown;
    try {
      await provider.broadcast('deadbeef');
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChainError);
    expect((caught as Error).message).toBe('WhatsOnChain said 400: bad-txns-inputs-missingorspent');
  });

  it('omits the body suffix when a non-OK response has an empty body', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('', { status: 404 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    let caught: unknown;
    try {
      await provider.getUtxos(address);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChainError);
    expect((caught as Error).message).toBe('WhatsOnChain said 404');
  });

  it('truncates a long response body to at most 200 characters', async () => {
    const longBody = 'x'.repeat(500);
    const fetchFn = vi.fn().mockResolvedValue(new Response(longBody, { status: 400 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    let caught: unknown;
    try {
      await provider.getUtxos(address);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChainError);
    expect((caught as Error).message).toBe(`WhatsOnChain said 400: ${'x'.repeat(200)}`);
  });

  it('getTransactionHex trims surrounding whitespace and newlines from the txid before building the URL', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('deadbeef00', { status: 200 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    await provider.getTransactionHex('  a1b2c3d4\n');

    const [requestedUrl] = fetchFn.mock.calls[0];
    expect(String(requestedUrl)).toContain('/tx/a1b2c3d4/hex');
    expect(String(requestedUrl)).not.toMatch(/\s|%0A/i);
  });

  it('getAddressHistory trims surrounding whitespace and newlines from the address before building the URL', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(historyFixture));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    await provider.getAddressHistory(`  ${address}\n`);

    const [requestedUrl] = fetchFn.mock.calls[0];
    expect(String(requestedUrl)).toContain(`/address/${address}/history`);
    expect(String(requestedUrl)).not.toMatch(/\s|%0A/i);
  });

  it('getUnconfirmedAddressHistory maps the real WhatsOnChain envelope shape ({ address, script, result, error })', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(unconfirmedHistoryFixture));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const history = await provider.getUnconfirmedAddressHistory(address);

    expect(history).toEqual([
      { txid: unconfirmedHistoryFixture.result[0].tx_hash, height: 0 },
      { txid: unconfirmedHistoryFixture.result[1].tx_hash, height: 0 },
    ]);

    const [requestedUrl] = fetchFn.mock.calls[0];
    expect(String(requestedUrl)).toContain(`/address/${address}/unconfirmed/history`);
  });

  it('getUnconfirmedAddressHistory still maps a bare array (old form)', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(historyFixture));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const history = await provider.getUnconfirmedAddressHistory(address);

    expect(history).toEqual([
      { txid: historyFixture[0].tx_hash, height: 2432624 },
      { txid: historyFixture[1].tx_hash, height: 0 },
    ]);
  });

  it('getAddressHistory throws a clear ChainError naming the endpoint on an unexpected shape', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse({ unexpected: 'shape' }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    let caught: unknown;
    try {
      await provider.getAddressHistory(address);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChainError);
    expect((caught as Error).message).toContain(`/address/${address}/history`);
    expect((caught as Error).message).toContain('unexpected response shape');
  });

  it('getTransactionHex retries a 404 and returns the hex once WhatsOnChain catches up, waiting via the injected delay', async () => {
    const txid = 'a1b2c3d4';
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      .mockResolvedValueOnce(new Response('deadbeef00', { status: 200 }));
    const delay = noopDelay();
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, delay);

    const hex = await provider.getTransactionHex(txid);

    expect(hex).toBe('deadbeef00');
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(delay).toHaveBeenCalledTimes(2);
    expect(delay).toHaveBeenCalledWith(1000);
  });

  it('getTransactionHex throws a ChainError once a 404 persists past the retry window', async () => {
    const txid = 'a1b2c3d4';
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(new Response('', { status: 404 })));
    const delay = noopDelay();
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, delay);

    await expect(provider.getTransactionHex(txid)).rejects.toThrow(/WhatsOnChain said 404/);
    expect(fetchFn).toHaveBeenCalledTimes(15);
    expect(delay).toHaveBeenCalledTimes(14);
  });

  it('getTransactionHex does not retry a non-404 error', async () => {
    const txid = 'a1b2c3d4';
    const fetchFn = vi.fn().mockResolvedValue(new Response('boom', { status: 500 }));
    const delay = noopDelay();
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, delay);

    await expect(provider.getTransactionHex(txid)).rejects.toThrow(/WhatsOnChain said 500/);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(delay).not.toHaveBeenCalled();
  });

  it('getUnconfirmedAddressHistory throws a clear ChainError naming the endpoint on an unexpected shape', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse({ unexpected: 'shape' }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    let caught: unknown;
    try {
      await provider.getUnconfirmedAddressHistory(address);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChainError);
    expect((caught as Error).message).toContain(`/address/${address}/unconfirmed/history`);
    expect((caught as Error).message).toContain('unexpected response shape');
  });

  it('getUtxos throws a clear ChainError naming the endpoint on an unexpected shape', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse({ unexpected: 'shape' }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    let caught: unknown;
    try {
      await provider.getUtxos(address);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChainError);
    expect((caught as Error).message).toContain(`/address/${address}/unspent`);
    expect((caught as Error).message).toContain('unexpected response shape');
  });
});

describe('WhatsOnChainProvider: a server that goes silent (mw-svm3a3g)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const silentFetch = () => vi.fn<typeof fetch>(() => new Promise<Response>(() => {}));
  const endlessBodyFetch = () =>
    vi.fn<typeof fetch>(() => Promise.resolve(new Response(new ReadableStream(), { status: 200 })));

  /** What `request` has ended in so far: the value it rejected with, or undefined while it is still waiting. */
  function watch(request: Promise<unknown>): { error?: unknown } {
    const outcome: { error?: unknown } = {};
    request.catch((error: unknown) => {
      outcome.error = error;
    });
    return outcome;
  }

  it.each([
    ['a fetch that never answers', silentFetch],
    ['a 200 whose body never ends', endlessBodyFetch],
  ])('rejects a read after 30 s on %s: no status, one fetch, the signal aborted', async (_name, makeFetch) => {
    vi.useFakeTimers();
    const fetchFn = makeFetch();
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    const outcome = watch(provider.getUtxos(address));
    await vi.advanceTimersByTimeAsync(29_999);
    expect(outcome.error).toBeUndefined();
    expect(fetchFn.mock.calls[0][1]?.signal?.aborted).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(outcome.error).toBeInstanceOf(ChainError);
    expect((outcome.error as ChainError).status).toBeUndefined();
    expect((outcome.error as Error).message).toBe('WhatsOnChain did not answer in 30 s');
    expect(fetchFn.mock.calls[0][1]?.signal?.aborted).toBe(true);

    await vi.advanceTimersByTimeAsync(120_000);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves no timer pending after a request answered in time', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse(unspentFixture));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    await provider.getUtxos(address);

    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves no timer pending after a refused fetch, a 429 and an error reply', async () => {
    vi.useFakeTimers();
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(new Response('boom', { status: 500 }));
    const provider = new WhatsOnChainProvider(testConfig, fetchFn, noopDelay());

    await expect(provider.getUtxos(address)).rejects.toThrow(/WhatsOnChain said 500/);

    expect(vi.getTimerCount()).toBe(0);
  });
});
