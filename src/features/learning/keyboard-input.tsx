// src/features/learning/keyboard-input.tsx — Free-form text input for boss levels and stage 3

import { useState, useCallback } from 'react';
import { SpellingField } from '../practice/custom-keyboard';
import { sameSpelling } from '../../i18n/spelling-fold';
import { hapticSuccess, hapticError } from '../../core/haptics';

interface KeyboardInputProps {
  word: string;
  onComplete: (correct: boolean, responseTimeMs: number, mistakes: number) => void;
  tapTargetSize: number;
  /** The keyboard's language (English when absent): a letter it has no key for is graded as its base letter. */
  language?: string;
}

export function KeyboardInput({ word, onComplete, tapTargetSize, language = 'en' }: KeyboardInputProps) {
  const [value, setValue] = useState('');
  const [wrongFlash, setWrongFlash] = useState(false);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [startTime] = useState(() => Date.now());

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (trimmed.length === 0) return;

    const responseTimeMs = Date.now() - startTime;

    if (sameSpelling(trimmed, word, language)) {
      hapticSuccess();
      onComplete(true, responseTimeMs, mistakeCount);
    } else {
      hapticError();
      setMistakeCount((prev) => prev + 1);
      // The word and the red border stay until the next key (mw-0cmj09r).
      setWrongFlash(true);
      setValue('');
    }
  }, [value, word, onComplete, startTime, mistakeCount, language]);

  const handleChange = useCallback((next: string) => {
    setWrongFlash(false);
    setValue(next);
  }, []);

  const fontSize = `${Math.max(16, tapTargetSize * 0.4)}px`;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <SpellingField
        value={value}
        onChange={handleChange}
        onSubmit={handleSubmit}
        placeholder="Type the word..."
        tapTargetSize={tapTargetSize}
        fontSize={fontSize}
        submitLabel="Check"
        ariaLabel="Type the spelling word"
        language={language}
        displayClassName={wrongFlash ? 'border-red-400 bg-red-50' : undefined}
      />
      <p role="status" className="text-red-600 font-medium min-h-[1.5em]">
        {wrongFlash ? 'Not quite, try again' : ''}
      </p>
    </div>
  );
}
