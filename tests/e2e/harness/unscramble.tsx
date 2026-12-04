// tests/e2e/harness/unscramble.tsx: the unscramble round's letter board in a real browser, for tests/e2e/unscramble-touch-drag.spec.ts.
// The round that plays it sits behind a drill and a coin gate; this page hands the board one word ("cat" scrambled as "tca") and writes
// the answer it is given into #result, so the spec can see what a drop put in the slots.
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';
import { UnscrambleDragDrop } from '../../../src/features/practice/unscramble-drag-drop';

function Page() {
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <div className="min-h-screen bg-sf-bg max-w-lg mx-auto px-4 py-5">
      <UnscrambleDragDrop scrambledLetters="tca" wordLength={3} onSubmit={setAnswer} tapTargetSize={56} submitLabel="Check" />
      <p id="result" data-answer={answer ?? ''}>{answer ?? ''}</p>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
