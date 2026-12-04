// tests/e2e/harness/unscramble.tsx: a test page for tests/e2e/unscramble-touch-drag.spec.ts (mw-g2cslw4.63): the unscramble component alone, with its own
// answer shown in the page so the spec can read what was submitted. Served by the spec's own vite, never part of the build.
import { createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';

/* eslint-disable react-refresh/only-export-components -- a test page, not an app module */
import { UnscrambleDragDrop } from '../../../src/features/practice/unscramble-drag-drop';

function TestPage() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  return createElement(
    'div',
    { className: 'p-4 w-full' },
    createElement(UnscrambleDragDrop, {
      scrambledLetters: 'tca',
      wordLength: 3,
      onSubmit: setSubmitted,
      tapTargetSize: 56,
      submitLabel: 'Check',
    }),
    createElement('p', { 'data-testid': 'submitted' }, submitted === null ? '' : `submitted:${submitted}`),
  );
}

createRoot(document.getElementById('root')!).render(createElement(TestPage));
