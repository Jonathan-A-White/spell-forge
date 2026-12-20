# Testing SpellForge

How the rig's tests are shaped (the vault's pwa-best-practices topics 20, 21 and 35 are the reasons; this is the where and the how). The gate is in `CLAUDE.md`.

<!-- toc -->

- [What runs where](#what-runs-where)
- [The times tables demo taps](#the-times-tables-demo-taps)
- [Features (BDD)](#features-bdd)
- [Timing tests](#timing-tests)

<!-- /toc -->

## What runs where

| Command | What it runs |
|---|---|
| `npm test` | vitest: `tests/unit/**`, `tests/features/**` (the BSV rules) and `features/steps/**` (the Gherkin features of the app). jsdom, `fake-indexeddb`, `TZ=UTC`. |
| `npm run test:bdd` | the Gherkin features alone (`features/steps`) |
| `npx playwright test --project=phone` (`npm run test:phone`) | the phone-width specs, every `*.spec.ts` in `tests/e2e/phone/` (a new phone spec goes there and nothing else is edited: see below) (`tests/e2e/phone/phone-width.spec.ts`, and `tests/e2e/phone/times-tables.spec.ts`: the Times tables screen, its list, chips, locks and Learn, with a shot of the list and of Learn, `tests/e2e/phone/times-tables-demo.spec.ts`: the demo walk, taps below, with a shot of each step, `tests/e2e/phone/answer-pad-fits.spec.ts`: Check, the tiles and the question inside the window with a Drill row open, and Check in Math, and the Ask button under the scroll box and over no Drill row, `tests/e2e/phone/fill-tray-pinned.spec.ts`: Fill on x0 keeps its tray of tiles pinned at the bottom while the rows scroll, and `tests/e2e/phone/fill-drag.spec.ts`: a Fill tile dragged onto an open row fills it, one dropped on no row goes back, with a shot mid-drag, and `tests/e2e/phone/fill-marks.spec.ts`: a wrong tile and a right one mark the row and tile with a cross and a tick, with a shot of each, and the last row of Fill sits above Ask, and `tests/e2e/phone/times-tables-playground.spec.ts`: after a wrong 2 × 4 in Math the quiet buttons and Next sit inside the window, "Visualize it" opens the playground inside the window with nothing to scroll (at 390x844 and 360x740), a mouse drag and a touch drag sent through a CDP session (`hasTouch` on) move the corner with no `pointercancel`, no scroll and no node added to or taken from the board, Escape closes it with the focus back on the button, and with less motion nothing of it has a transition over 1 ms or any delay, with shots `playground-open` and `playground-dragged`) at 390x844 against the BUILT app: it runs `npm run build`, then `vite preview` on a port of its own, and blocks service workers |
| `npx playwright test --project=chromium` | the older specs in `tests/e2e/` (not the `phone/` folder), against the same built app. `playwright.config.ts` builds and serves it once (one worker) for every spec, and each spec calls `noTapGuard(page)` from `tests/e2e/tap-guard.ts` (the tap guard's `sf-tap-guard-ms` seam set to 0). `worlds.spec.ts` serves the app with `vite` (dev) on its own port, one above. `spelling-world.spec.ts` serves the app with `vite` (dev) on its own port, three above (the Spelling world has no card on Home yet, so the tutor's `go` opens it; pictures, words and a coin are put in Dexie through the dev server's own modules). `front-door.spec.ts` walks the built app with the Tutor on (the door is the landing view): `page.route` plays the Postern backend and the mill (it opens each delivered tutor-talk grist and answers it), a share is parked in the `spell-forge-share` database as the worker parks it, and voice-kit's `speechInitScript` and `micInitScript` stand in for the voice and the ear. `maths-world.spec.ts` walks the real app with `vite` (dev) five ports above (a picture for every maths concept and a homework session are put in Dexie through the dev server's own modules; the Maths world has no card on Home yet, so the tutor's `go` opens it). `grown-ups.spec.ts` walks the real app with `vite` (dev) four ports above, and reaches How is it going from the Grown-ups home (the Spelling world's progress is put in localStorage first). `preset-faces.spec.ts` opens Settings on the built app and checks each preset row's computed font-family, that `document.fonts` reports OpenDyslexic loaded, and (service worker allowed, network off) that its woff2 is in the precache. The testnet spec went with the BSV Debug screen |
| `npm run test:ocr-changed` | `scripts/test-ocr-changed.mjs`: when a file changed since the merge-base with `origin/main` (committed or not) is under `src/ocr/`, a photo in `tests/fixtures/`, or a photo spec (`tests/e2e/ocr-real-photos-on-device.spec.ts` and `tests/e2e/unit2-photo-on-device.spec.ts`: every spec that imports the helper `tests/e2e/photo-on-device.ts`, read from `tests/e2e`) or that helper, it runs both specs in one Playwright call in Chromium against the built app, built and served once (the way a phone reads a photo) and exits with its status; otherwise it prints `no photo-reading file changed` and exits 0 at once, building nothing; with no `origin/main` it says so and runs the specs. Run it before a story that touches the photo reader lands (the nightly run would find a break only the night after). `tests/unit/test-ocr-changed.test.ts` holds the choosing. |
| `npm run test:nightly` | everything: `TZ=UTC vitest run`, then every Playwright spec, timing tests included |

The app is built for `/` now (`scripts/app-base.mjs`), but `playwright.config.ts` sets `SF_BASE=/spell-forge/` for every build and dev server the specs start, so each spec still opens the app under `/spell-forge/` and a base other than `/` stays proved. `tests/e2e/moved.spec.ts` is the exception: it builds the moved page (`vite.moved.config.ts`) into a temp directory and serves it itself.

**Where a new phone spec goes.** In `tests/e2e/phone/`, named `<thing>.spec.ts` (mw-g2cslw4.34). The phone project's `testDir` is that folder and the chromium project ignores it, so `playwright.config.ts` names no spec and is not edited: two stories that each add a phone spec no longer conflict at landing. A spec there imports the helpers one level up (`../shot`, `../door`, `../tap-guard`) and the app's modules from `../../../src/`. A spec that is not about a phone's width stays directly in `tests/e2e/`. `tests/unit/playwright-config.test.ts` fails if the config names a spec file; `npx playwright test --project=phone --list` shows what the phone project runs.

The phone project's port is derived from the worktree's path (4400 to 5399, `tests/support/preview-port.ts`), so landings on one host run side by side; `PREVIEW_PORT=<n>` overrides it (for every project) and `PW_REUSE=1` reuses a preview you already started. A spec that asserts a phone's bounds sets its own viewport (`test.use({ viewport })`) and ends with `shot(page, name)` (`tests/e2e/shot.ts`, written to `shots/`, ignored by git).

- Playwright is pinned to 1.63.0 to match the Chromium build on the Laptop.

## The times tables demo taps

`tests/e2e/phone/times-tables-demo.spec.ts` (`npm run test:phone -- tests/e2e/phone/times-tables-demo.spec.ts`, mw-g2cslw4.19) walks the demo of mw-g2cslw4.8 (with the playground step of mw-g2cslw4.60) and writes a shot of each step to `shots/demo-times-tables-<step>.png`. The same taps, in order, on his son's phone at kestrel.allmymind.org:

1. Tutor > Grown-ups, the PIN (chosen the first time). Open "Math: where to start", pick "Times tables", "Start here" (so Math asks the tables). Open "Math: Times tables" and tick ×4 (untick ×1, which placing him opened) (`1-tick`).
2. Back to Home. The "Times tables" tile (`2-tile`); tap it.
3. The list: ×4 says Learning, ×5 says Locked with "Opens when x2 is solid" and no buttons (`3-list`).
4. "Learn" on ×4: 13 rows with their products, 4 × 7 = 28 (`4-learn`). Back.
5. "Drill" on ×4: tap the row 4 × 3, tap the tiles 1 and 2, "Check": "Right! Well done." and the row shows = 12 (`5-drill`). Back.
6. "Fill" on ×4: tap the tile 8, then the row 4 × 2; tap the tile 36, then the row 4 × 9 (`6-fill`).
7. Back to Home, "Math". Answer 2 × 4 wrongly (9): "Not quite yet", and the button "Practice the x4 table" shows (`7-wrong`). The walk passes each other question with "Not sure" until 2 × 4 is asked; on the phone, any ×4 fact answered wrongly shows the button.
   Then tap "Visualize it" (`7b-visualize`): the playground opens on 2 × 4 = 8 and fills the screen. Put a finger on the bottom-right corner dot and pull it one row down: the picture and the words change to 3 × 4 = 12 (`7c-pulled`). Two things only the phone shows: the phone's own Back (the gesture or button, not on-screen Done) closes the playground and lands on the same feedback, and each step of the pull is felt as a small tick. Tap "Done" (or Back) to return: "Not quite yet" and the buttons are as they were.
8. Tap "Practice the x4 table": ×4 opens in Drill with the row 4 × 2 (2 × 4) ringed and no product shown (`8-landing`).

The spec writes localStorage once to make 2 × 4 come quickly: every topic but Times tables is marked solid, so a sitting asks only the tables (a real child's Math mixes the other topics in).

## Features (BDD)

A behaviour is a scenario in `features/<name>.feature`, run by `features/steps/<name>.steps.ts(x)` through `@amiceli/vitest-cucumber`; `vitest.config.ts` includes `features/steps/**`. The acceptance id goes in the Scenario title (tags do not reach vitest's names). Things that bite:

- Each step is a test of its own. Reset state once per scenario in `BeforeEachScenario`, never in `beforeEach` (it would unmount the screen between When and Then).
- Import `@testing-library/react/dont-cleanup-after-each` first in a step file that renders. `tests/setup.ts` imports `@testing-library/dom`, not `/react`, so that import can still switch RTL's auto-unmount off.
- `features/app-opens.feature` renders the whole `App` in jsdom (it needs `HTMLCanvasElement.prototype.getContext` stubbed: the themes draw on a canvas). `features/share-target.feature` runs `src/sw.ts` as the worker (`tests/support/share-worker.ts`) and then the app at the address the worker redirected to.
- The service worker is tested with a fake POST (Node's `Request` cannot parse a jsdom `File`): `tests/unit/share-target.test.ts` also holds `public/manifest.json`'s `share_target` equal to the worker's path.
- esbuild refuses to run inside jsdom: a test that needs a real build runs `node node_modules/vite/bin/vite.js build --outDir <tmp>` in a child process.

## Timing tests

A timing test needs a real clock to mean anything (it waits for time itself). Try fake timers first. The rig's `timing_tests` key (vault `rigs/spell-forge.toml`, set by the Mayor) leaves them out of every gate (`MW_TIMING=skip`, `MW_TIMING_TESTS=<globs>`, read by `timingFilter` in `vitest.config.ts` and `playwrightTimingFilter` in `playwright.config.ts`) and runs them in the nightly timing job (`MW_TIMING=only`). Each carries a `covers:` line in its first ten lines and says why it needs the real clock.

The timing tests, and the value of `MW_TIMING_TESTS`:

```
tests/unit/device-key-warm-licence.test.tsx,tests/e2e/tutor-speech-bar.spec.ts
```

| File | Runner | Why it needs the real clock |
|---|---|---|
| `tests/unit/device-key-warm-licence.test.tsx` | vitest | both tests wait a real 50 ms for a stray second licence call or a late alert to show itself: a fake clock cannot say that something does not happen later |
| `tests/e2e/tutor-speech-bar.spec.ts` | Playwright (project `chromium`) | the browser's own speech clock runs the slowed honest voice for the length of the spec while the bar's Pause, Resume and Restart are proved |

To check it: `MW_TIMING=skip MW_TIMING_TESTS=tests/unit/device-key-warm-licence.test.tsx,tests/e2e/tutor-speech-bar.spec.ts npm test` passes and skips the first; `MW_TIMING=only` with the same list runs it alone.

Real waits that are NOT timing tests, and why they stay in the gate (a pass can only be too early, never a flake, or the file is mostly fake timers; each could move to fake timers in a story that touches it):

- `tests/unit/tutor-reading.test.tsx` (4 places), `tests/unit/tutor-math.test.tsx`, `tests/unit/photo-import.test.ts` (2): a 50 to 100 ms pause for a negative check ("nothing more happens"), inside files that are otherwise `waitFor` and fake timers.
- `tests/unit/audio.test.ts` (60 ms for the fake phone to list its voices; the long-speech tests use fake timers), `tests/unit/themes.test.ts` (5 waits of 50 ms for a fire-and-forget Dexie write: a `waitFor` would do).
- `tests/unit/list-editor-photo-import.test.tsx`, `tests/unit/ask-the-tutor.test.tsx`: a 150 ms simulated slow call; the assertions are about state, not duration.
- `tests/unit/bsv-scan-records.test.ts`: 5 ms inside a fake provider that counts concurrent calls.
