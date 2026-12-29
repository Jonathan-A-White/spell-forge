// tests/e2e/photo-offline.spec.ts
//
// mw-mr4xgrw.131: a photo is read on the device with no other origin at all, and, after the first photo read with signal, with no signal.
// tesseract.js takes its worker and core from cdn.jsdelivr.net unless it is told where they are, and nothing kept the language file.
//
// "No signal" here is real for every request there is: the app is reached through a small proxy of the config's preview server that this spec
// switches off (a browser's offline emulation does not reach a service worker's own fetches), and the browser's HTTP cache is cleared first,
// so only what the service worker kept can answer.
//
//   npm run test:e2e -- photo-offline

import { expect, test, type BrowserContext } from '@playwright/test';
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { importOnDevice, openWordLists } from './photo-on-device';
import { noTapGuard } from './tap-guard';

const PHOTO = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'spelling-list-unit3-wk6.jpg');

/** Aborts every request to an origin other than `own`, the page's, a worker's and a service worker's script alike; gives the URLs refused. */
async function refuseOtherOrigins(context: BrowserContext, own: string): Promise<string[]> {
  const refused: string[] = [];
  await context.route(
    (url) => (url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== own,
    (route) => {
      refused.push(route.request().url());
      return route.abort('internetdisconnected');
    },
  );
  return refused;
}

/** A server in front of `target` that can be switched off: then every connection is dropped. */
async function signalProxy(target: string): Promise<{ origin: string; off: () => void; close: () => Promise<void> }> {
  const { hostname, port } = new URL(target);
  let signal = true;
  const server: Server = createServer((incoming, outgoing) => {
    if (!signal) return void incoming.socket.destroy();
    const onward = request({ hostname, port, path: incoming.url, method: incoming.method, headers: incoming.headers }, (response) => {
      outgoing.writeHead(response.statusCode ?? 502, response.headers);
      response.pipe(outgoing);
    });
    onward.on('error', () => incoming.socket.destroy());
    incoming.pipe(onward);
  });
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
  return {
    origin: `http://localhost:${(server.address() as AddressInfo).port}`,
    off: () => {
      signal = false;
      server.closeAllConnections();
    },
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

test('AC1: with every request to another origin refused, Import from photo reads the photo on the device', async ({ page, context, baseURL }) => {
  test.setTimeout(300_000);
  const refused = await refuseOtherOrigins(context, new URL(baseURL!).origin);
  await noTapGuard(page);
  await openWordLists(page);

  const read = await importOnDevice(page, PHOTO);

  expect(read.words.length, `words read; refused: ${refused.join(', ')}`).toBeGreaterThan(3);
  expect(refused.filter((url) => /jsdelivr|unpkg|cdnjs/.test(url))).toEqual([]);
});

test('AC2: after one photo read with signal, a photo is read with the network off and the page loaded again', async ({ browser, baseURL }) => {
  test.setTimeout(600_000);
  const proxy = await signalProxy(baseURL!);
  const context = await browser.newContext({ baseURL: proxy.origin, serviceWorkers: 'allow' });
  try {
    await refuseOtherOrigins(context, proxy.origin);
    const page = await context.newPage();
    await noTapGuard(page);
    await openWordLists(page);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    const first = await importOnDevice(page, PHOTO);
    expect(first.words.length).toBeGreaterThan(3);

    // the signal goes: no server, no HTTP cache, and the page says it is offline
    const session = await context.newCDPSession(page);
    await session.send('Network.clearBrowserCache');
    proxy.off();
    await context.setOffline(true);

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Word Lists' })).toBeVisible();
    const second = await importOnDevice(page, PHOTO);
    expect(second).toEqual(first);
  } finally {
    await context.close();
    await proxy.close();
  }
});

test('mw-o7mst42: two photo imports whose language file is refused leave no web worker running', async ({ page, context }) => {
  test.setTimeout(300_000);
  let refused = 0;
  await context.route('**/tessdata/eng.traineddata', (route) => {
    refused += 1;
    return route.abort('internetdisconnected');
  });
  await noTapGuard(page);
  await openWordLists(page);

  for (const attempt of [1, 2]) {
    const read = await importOnDevice(page, PHOTO);
    expect(read.words).toEqual([]);
    // each import tried the file afresh
    expect(refused).toBe(attempt);
  }

  await expect.poll(() => page.workers().length).toBe(0);
});
