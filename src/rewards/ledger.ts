// src/rewards/ledger.ts: what has been paid once. A coin row paid for a `once` keeps it as its `source`; a row from
// before src/rewards had none, so it is read as its id: 'word-mastered' with a wordId is masteredWordOnce(wordId), and
// 'all-learning' and 'all-familiar' are their own ids. Nobody is paid twice for the past.
import type { CoinTransaction, CoinTransactionReason, Subject } from '../contracts/types';
import { coinTransactionRepo } from '../data/repositories/coin-transaction-repo';

/** The once id of a Spelling word mastered, the id a 'word-mastered' row from before is read as. */
export function masteredWordOnce(wordId: string): string {
  return `word-mastered:${wordId}`;
}

/** Spelling's two steps, whose once ids are the reasons their rows have always had. */
const SPELLING_STEPS: readonly CoinTransactionReason[] = ['all-learning', 'all-familiar'];

/** The once id a coin row stands for: its source, else what a row from before is read as, else none. */
export function onceOf(row: CoinTransaction): string | undefined {
  if (row.source) return row.source;
  if (row.reason === 'word-mastered' && row.wordId) return masteredWordOnce(row.wordId);
  if (SPELLING_STEPS.includes(row.reason)) return row.reason;
  return undefined;
}

/** Whether this child has already been paid for this once id. */
export async function paidOnce(profileId: string, once: string): Promise<boolean> {
  return coinTransactionRepo.hasAny(profileId, (row) => onceOf(row) === once);
}

/**
 * The reason a coin row is written with. Spelling's rows keep the reasons they have always had ('word-mastered', and
 * its two steps by their own names), so the coin history reads them as before; any other is the earning's kind.
 */
export function reasonOf(
  kind: 'mastered' | 'step' | 'set',
  subject: Subject,
  once: string | undefined,
): CoinTransactionReason {
  if (kind === 'mastered' && subject === 'spelling') return 'word-mastered';
  if (kind === 'step' && subject === 'spelling' && once && (SPELLING_STEPS as readonly string[]).includes(once)) {
    return once as CoinTransactionReason;
  }
  return kind;
}
