import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
// Not '@testing-library/react': importing it here would register its auto-unmount before a step file's
// dont-cleanup-after-each import can switch that off (a feature's steps are separate tests over one rendered screen).
import { configure } from '@testing-library/dom';
import { ASYNC_WAIT_MS } from 'pwa-kit/test-preset';
import { tapGuard } from '../src/shell/tap-guard';

// findBy*/waitFor default to 1 s, which a cold lazy-loaded screen (Tutor)
// overruns when the machine is loaded: they wait the preset's loaded-host budget.
configure({ asyncUtilTimeout: ASYNC_WAIT_MS });

// Tests may tap the instant a screen is drawn: the Shell's tap guard (src/shell/tap-guard.ts) is off. Its own test turns it back on.
tapGuard.ms = 0;

// jsdom has no ResizeObserver, and a grid makes one in an effect that can still be pending when a test ends. A describe's afterEach runs before the
// file's, which unmounts the page: so it is set here and not stubbed, and vi.unstubAllGlobals() puts this one back rather than taking it away.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
