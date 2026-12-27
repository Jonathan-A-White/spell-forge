// src/features/said/use-said.tsx: a screen's one sentence about its last write. A handler rejects when nothing was kept; the screen
// words that here, in a parent's words, never the error's own.
import { useCallback, useState, type ReactNode } from 'react';
import { SaidLine } from './said-line';

interface Said {
  /** Which control asked, so the sentence stands by it. */
  key: string;
  text: string;
  failed: boolean;
}

export interface Saying {
  /**
   * Does `work` and takes the last sentence away. When it rejects, says `failed` at `key`; when it holds, says `done` there
   * if there is one. Resolves true when it held, so the screen can give him back what he typed when it did not.
   */
  tell: (key: string, work: () => unknown, failed: string, done?: string) => Promise<boolean>;
  /** The sentence that stands at `key`, or nothing. */
  line: (key: string) => ReactNode;
}

export function useSaid(): Saying {
  const [said, setSaid] = useState<Said | null>(null);
  const tell = useCallback<Saying['tell']>(async (key, work, failed, done) => {
    setSaid(null);
    try {
      await work();
    } catch (error) {
      console.error(failed, error);
      setSaid({ key, text: failed, failed: true });
      return false;
    }
    if (done) setSaid({ key, text: done, failed: false });
    return true;
  }, []);
  const line = (key: string) => (said?.key === key ? <SaidLine failed={said.failed}>{said.text}</SaidLine> : null);
  return { tell, line };
}
