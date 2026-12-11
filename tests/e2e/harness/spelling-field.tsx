// tests/e2e/harness/spelling-field.tsx: a test page for tests/e2e/keyboard-apostrophe.spec.ts (mw-2y20jqq): the spelling input (display field and keyboard) for the
// word let's, with the result shown in the page so the spec can read it. Served by the spec's own vite, never part of the build.
import { createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';

/* eslint-disable react-refresh/only-export-components -- a test page, not an app module */
import { SpellingInput } from '../../../src/features/practice/spelling-input';

function TestPage() {
  const [result, setResult] = useState<string | null>(null);
  return createElement(
    'div',
    { className: 'p-4 w-full' },
    createElement(SpellingInput, {
      word: "let's",
      tapTargetSize: 56,
      onComplete: (correct: boolean, _ms: number, mistakes: number) => setResult(`correct:${correct} mistakes:${mistakes}`),
    }),
    createElement('p', { 'data-testid': 'result' }, result ?? ''),
  );
}

createRoot(document.getElementById('root')!).render(createElement(TestPage));
