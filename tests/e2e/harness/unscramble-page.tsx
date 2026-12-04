// tests/e2e/harness/unscramble-page.tsx: the board and the answer it was given, for tests/e2e/harness/unscramble.tsx.
import { useState } from 'react';
import { UnscrambleDragDrop } from '../../../src/features/practice/unscramble-drag-drop';

export function UnscramblePage() {
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <div className="min-h-screen bg-sf-bg max-w-lg mx-auto px-4 py-5">
      <UnscrambleDragDrop scrambledLetters="tca" wordLength={3} onSubmit={setAnswer} tapTargetSize={56} submitLabel="Check" />
      <p id="result" data-answer={answer ?? ''}>{answer ?? ''}</p>
    </div>
  );
}
