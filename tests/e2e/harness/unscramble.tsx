// tests/e2e/harness/unscramble.tsx: the unscramble round's letter board in a real browser, for tests/e2e/unscramble-touch-drag.spec.ts.
// The round that plays it sits behind a drill and a coin gate; the page hands the board one word ("cat" scrambled as "tca") and writes
// the answer it is given into #result, so the spec can see what the drops put in the slots.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';
import { UnscramblePage } from './unscramble-page';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UnscramblePage />
  </StrictMode>,
);
