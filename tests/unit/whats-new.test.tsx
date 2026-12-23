// What's new (mw-vmx5cb.3): public/changelog.json read by pwa-kit's useChangelog from BASE_URL, the sheet shown once
// after a version change on the grown-up screens only, and About's What's new and Check for updates rows.
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getUpdateState } from 'pwa-kit/app-update';
import { compareVersions, parseChangelog, useChangelog, versionsSince, type StorageLike } from 'pwa-kit/whats-new';
import { APP_VERSION } from '../../src/version';
import { AboutScreen } from '../../src/features/about';
import {
  WHATS_NEW_STORAGE_KEY,
  WhatsNewOnUpdate,
  whatsNewShownOn,
} from '../../src/features/about';
import { UpdateBanner, startUpdates } from '../../src/features/update';

const changelogJson = readFileSync(join(__dirname, '..', '..', 'public', 'changelog.json'), 'utf8');
const ENTRIES = parseChangelog(JSON.parse(changelogJson));

function changelogFetch(): typeof fetch {
  return vi.fn(async () => new Response(changelogJson, { status: 200 })) as unknown as typeof fetch;
}

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

afterEach(cleanup);

describe('public/changelog.json', () => {
  // mw raises the version once per batch and writes a line only from a closing comment, so a release with no
  // What's new line has no entry: the file may lag APP_VERSION but never run ahead of it.
  it('lists at least two versions, none newer than the current one', () => {
    const versions = new Set(ENTRIES.map((e) => e.version));
    for (const version of versions) expect(compareVersions(version, APP_VERSION)).toBeLessThanOrEqual(0);
    expect(versions.size).toBeGreaterThanOrEqual(2);
    expect(ENTRIES.length).toBe((JSON.parse(changelogJson) as unknown[]).length); // every entry is well formed
  });

  it('is read by useChangelog from BASE_URL, and versionsSince picks the entries newer than a stored version', async () => {
    const fetchFn = changelogFetch();
    const { result } = renderHook(() => useChangelog('/spell-forge/', fetchFn));
    await waitFor(() => expect(result.current).not.toBeNull());
    expect((fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe('/spell-forge/changelog.json');
    const groups = versionsSince(result.current ?? [], '0.1.160');
    // Releases are added at the top as the app ships, so the two this was written for are the oldest groups.
    expect(groups.map((g) => g.version).slice(-2)).toEqual(['0.1.162', '0.1.161']);
    expect(groups.map((g) => g.version)).not.toContain('0.1.160');
    expect(versionsSince(result.current ?? [], APP_VERSION)).toEqual([]);
  });

  it('is fetched from the app BASE_URL by the grown-up wiring', async () => {
    const fetchFn = changelogFetch();
    render(<WhatsNewOnUpdate view="about" storage={memoryStorage({ [WHATS_NEW_STORAGE_KEY]: '0.1.160' })} fetchFn={fetchFn} />);
    await screen.findByRole('dialog');
    expect((fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBe(`${import.meta.env.BASE_URL}changelog.json`);
  });
});

describe('the sheet once after an update', () => {
  let storage: ReturnType<typeof memoryStorage>;
  beforeEach(() => {
    storage = memoryStorage({ [WHATS_NEW_STORAGE_KEY]: '0.1.160' });
  });

  it('opens once after a version change, lists the versions since, and not again once closed', async () => {
    const fetchFn = changelogFetch();
    const first = render(<WhatsNewOnUpdate view="settings" storage={storage} fetchFn={fetchFn} />);
    const sheet = await screen.findByRole('dialog');
    expect(sheet.textContent).toContain("What's new");
    expect(sheet.textContent).toContain('0.1.162');
    expect(sheet.textContent).toContain('0.1.161');
    expect(sheet.textContent).not.toContain('0.1.160');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(storage.data[WHATS_NEW_STORAGE_KEY]).toBe(APP_VERSION);
    first.unmount();

    render(<WhatsNewOnUpdate view="settings" storage={storage} fetchFn={fetchFn} />);
    await waitFor(() => expect((fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('on a first install only remembers the version and shows nothing', async () => {
    const fresh = memoryStorage();
    render(<WhatsNewOnUpdate view="about" storage={fresh} fetchFn={changelogFetch()} />);
    await waitFor(() => expect(fresh.data[WHATS_NEW_STORAGE_KEY]).toBe(APP_VERSION));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('a release with no What\'s new line', () => {
  // The changelog as it is when the current version has no entry: everything but APP_VERSION and anything newer.
  const scratch = parseChangelog(JSON.parse(changelogJson)).filter((e) => compareVersions(e.version, APP_VERSION) < 0);
  const scratchJson = JSON.stringify(scratch);
  const newest = scratch.map((e) => e.version).sort(compareVersions).reverse()[0];
  const scratchFetch = () => vi.fn(async () => new Response(scratchJson, { status: 200 })) as unknown as typeof fetch;

  it('has an older newest entry, and versionsSince finds nothing new for the current version', async () => {
    expect(compareVersions(newest, APP_VERSION)).toBeLessThan(0);
    const fetchFn = scratchFetch();
    const { result } = renderHook(() => useChangelog('/spell-forge/', fetchFn));
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(versionsSince(result.current ?? [], newest)).toEqual([]);
    expect(versionsSince(result.current ?? [], APP_VERSION)).toEqual([]);
  });

  it('shows no sheet on the update, remembers the version, and does not reopen', async () => {
    const storage = memoryStorage({ [WHATS_NEW_STORAGE_KEY]: newest });
    const fetchFn = scratchFetch();
    const first = render(<WhatsNewOnUpdate view="settings" storage={storage} fetchFn={fetchFn} />);
    await waitFor(() => expect(storage.data[WHATS_NEW_STORAGE_KEY]).toBe(APP_VERSION));
    expect(screen.queryByRole('dialog')).toBeNull();
    first.unmount();

    render(<WhatsNewOnUpdate view="settings" storage={storage} fetchFn={fetchFn} />);
    await waitFor(() => expect((fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(storage.data[WHATS_NEW_STORAGE_KEY]).toBe(APP_VERSION);
  });

  it('keeps About working: the What\'s new button still lists the older versions', async () => {
    const fetchFn = scratchFetch();
    render(<AboutScreen onBack={() => {}} fetchFn={fetchFn} />);
    await waitFor(() => expect(screen.getByRole('button', { name: "What's new" })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: "What's new" }));
    expect(screen.getByRole('dialog').textContent).toContain(newest);
  });
});

describe('never on a child screen', () => {
  const GROWN_UP = ['about', 'settings', 'requests', 'conversations'];
  const CHILD = ['tutor', 'practice', 'practice-games', 'quiz', 'learning', 'home', 'progress', 'profile-select', 'onboarding', 'loading', 'monster-stable'];

  it.each(GROWN_UP)('whatsNewShownOn(%s) is true', (view) => {
    expect(whatsNewShownOn(view)).toBe(true);
  });

  it.each(CHILD)('whatsNewShownOn(%s) is false and nothing is fetched, shown or stored there', async (view) => {
    const fetchFn = changelogFetch();
    const storage = memoryStorage({ [WHATS_NEW_STORAGE_KEY]: '0.1.160' });
    const { container } = render(<WhatsNewOnUpdate view={view} storage={storage} fetchFn={fetchFn} />);
    expect(whatsNewShownOn(view)).toBe(false);
    await Promise.resolve();
    expect(container.innerHTML).toBe('');
    expect(fetchFn).not.toHaveBeenCalled();
    expect(storage.data[WHATS_NEW_STORAGE_KEY]).toBe('0.1.160');
  });
});

describe('About', () => {
  it("shows a What's new button that opens the sheet with every version, and Close shuts it", async () => {
    render(<AboutScreen onBack={() => {}} fetchFn={changelogFetch()} />);
    await waitFor(() => expect(screen.getByRole('button', { name: "What's new" })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: "What's new" }));
    const sheet = screen.getByRole('dialog');
    expect(sheet.textContent).toContain('0.1.160');
    expect(sheet.textContent).toContain('0.1.162');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a Check for updates row that asks the service worker registration and says Up to date', async () => {
    const registration = { update: vi.fn(async () => undefined), waiting: null, active: null, installing: null };
    render(<AboutScreen onBack={() => {}} fetchFn={changelogFetch()} registration={registration} />);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Up to date'));
    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  it('says Update ready when the check finds a build waiting', async () => {
    const registration = { update: vi.fn(async () => undefined), waiting: {}, active: null, installing: null };
    render(<AboutScreen onBack={() => {}} fetchFn={changelogFetch()} registration={registration} />);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Update ready'));
  });
});

// mw-mr4xgrw.109: he tapped Update now, the page reloaded, and the old version would not let go. The offer came back and
// stayed up; pwa-kit/app-update calls that 'stuck' and there is nothing to tap.
describe("after a tap the old version will not let go ('stuck')", () => {
  const WORDS = 'Close the app and open it again to finish the update.';
  const waiting = { state: 'installed' as ServiceWorkerState, postMessage: vi.fn(), addEventListener: () => {} };
  const registration = {
    waiting,
    installing: null,
    active: null,
    update: async () => undefined,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  // The waiting build has news (a line after the running version), so it is offered and never taken quietly.
  const newer = APP_VERSION.replace(/\d+$/, (patch) => String(Number(patch) + 1));
  const news = [{ version: newer, date: '2026-12-23', story: 'mw-x', kind: 'fixed' as const, text: 'A fix.' }];
  let takeOver: () => void;
  let reload: ReturnType<typeof vi.fn<() => void>>;
  let stop: () => void;

  // The page as it opens after that reload: the earlier page's tap is remembered in the session (pwa-kit's own key, held
  // by the state assertions below), and the same worker still waits behind the one in control.
  beforeEach(async () => {
    sessionStorage.setItem('pwa-kit:app-update:tapped', APP_VERSION);
    reload = vi.fn<() => void>();
    const container = {
      controller: {},
      addEventListener: (_type: 'controllerchange', listener: () => void) => {
        takeOver = listener;
      },
      removeEventListener: () => {},
    };
    ({ stop } = startUpdates(registration, { container, reload, read: async () => news }));
    await act(async () => {});
  });

  afterEach(() => {
    cleanup(); // unmount first: stop() puts the state back to 'none'
    stop();
    sessionStorage.clear();
  });

  it('the banner is the plain words alone: no button, no summary, no Later', () => {
    render(<UpdateBanner view="home" />);
    expect(screen.getByRole('status').textContent).toBe(WORDS);
    expect(screen.queryByRole('button')).toBeNull();
    expect(getUpdateState()).toBe('stuck');
  });

  it('the banner stays off a child screen', () => {
    const { container } = render(<UpdateBanner view="practice" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('the banner goes and the page reloads once the new build takes over', () => {
    render(<UpdateBanner view="home" />);
    act(() => takeOver());
    expect(screen.queryByRole('status')).toBeNull();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("About's Check for updates puts the words where Update now stood", async () => {
    render(<AboutScreen onBack={() => {}} fetchFn={changelogFetch()} registration={registration} />);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(WORDS));
    expect(screen.queryByRole('button', { name: 'Update now' })).toBeNull();
    expect(screen.queryByText('Update ready')).toBeNull();
    expect(getUpdateState()).toBe('stuck');
  });
});

// mw-mr4xgrw.119: after the tap, while the new worker takes over, About's button still read Update now and was enabled.
// Keep this last in the file: a tap made here is remembered by pwa-kit for the rest of the module's life, and a page that
// made the tap itself is never 'stuck'.
describe("while the update is under way ('updating')", () => {
  const waiting = { state: 'installed' as ServiceWorkerState, postMessage: vi.fn(), addEventListener: () => {} };
  const registration = {
    waiting,
    installing: null,
    active: null,
    update: async () => undefined,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const newer = APP_VERSION.replace(/\d+$/, (patch) => String(Number(patch) + 1));
  const news = [{ version: newer, date: '2026-12-23', story: 'mw-x', kind: 'fixed' as const, text: 'A fix.' }];
  let stop: () => void;

  beforeEach(async () => {
    sessionStorage.clear();
    const container = { controller: {}, addEventListener: () => {}, removeEventListener: () => {} };
    ({ stop } = startUpdates(registration, { container, reload: () => {}, read: async () => news }));
    await act(async () => {});
  });

  afterEach(() => {
    cleanup(); // unmount first: stop() puts the state back to 'none'
    stop();
    sessionStorage.clear();
  });

  it("About's button says Updating… and is disabled, as the bar's is", async () => {
    render(<AboutScreen onBack={() => {}} fetchFn={changelogFetch()} registration={registration} />);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Update now' }));
    expect(getUpdateState()).toBe('updating');
    expect(screen.getByRole('button', { name: 'Updating…' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Update now' })).toBeNull();
  });
});
