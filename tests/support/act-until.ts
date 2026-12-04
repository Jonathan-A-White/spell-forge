// tests/support/act-until.ts: wait for a check to hold without React's "not wrapped in act" warning (mw-g2cslw4.99, from mw-g2cslw4.95).
import { act } from '@testing-library/react';

/** Waits for a check to hold by running short act() calls (after an optional first move), so the state a timer or voice-kit's fake mic changes meanwhile is
 * wrapped in act. Never vi.waitFor outside act (React warns on stderr) and never vi.waitFor inside one act (act holds React's flush, so nothing renders). */
export const actUntil = async (check: () => void, first?: () => void, timeoutMs = 8000): Promise<void> => {
  const end = Date.now() + timeoutMs;
  await act(async () => void first?.());
  for (;;) {
    try {
      check();
      return;
    } catch (error) {
      if (Date.now() > end) throw error;
    }
    await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 10))));
  }
};
