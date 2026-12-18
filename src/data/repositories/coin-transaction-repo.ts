import type { CoinTransaction, CoinTransactionReason, Subject } from '../../contracts/types';
import { db } from '../db';
import { sortNewestFirst } from '../../core/sort-with-tie-break';
import { v4 as uuidv4 } from 'uuid';

async function create(
  profileId: string,
  amount: number,
  reason: CoinTransactionReason,
  description: string,
  wordId?: string,
  /** What src/rewards keeps on a row it pays: the subject, and the `once` id (source). Both are left off when absent. */
  kept: { subject?: Subject; source?: string } = {},
): Promise<CoinTransaction> {
  const transaction: CoinTransaction = {
    id: uuidv4(),
    profileId,
    amount,
    reason,
    description,
    wordId,
    createdAt: new Date(),
    ...(kept.subject ? { subject: kept.subject } : {}),
    ...(kept.source ? { source: kept.source } : {}),
  };
  await db.coinTransactions.put(transaction);
  return transaction;
}

async function getByProfileId(profileId: string): Promise<CoinTransaction[]> {
  const txns = await db.coinTransactions.where('profileId').equals(profileId).toArray();
  return sortNewestFirst(txns, (t) => t.createdAt, (t) => t.id);
}

async function hasMilestoneBeenAwarded(profileId: string, reason: string): Promise<boolean> {
  const match = await db.coinTransactions
    .where('profileId')
    .equals(profileId)
    .and((txn) => txn.reason === reason)
    .first();
  return match !== undefined;
}

/** Whether any of the child's rows holds: the ledger's question (src/rewards/ledger.ts), never a screen's. */
async function hasAny(profileId: string, holds: (txn: CoinTransaction) => boolean): Promise<boolean> {
  const match = await db.coinTransactions.where('profileId').equals(profileId).and(holds).first();
  return match !== undefined;
}

async function deleteForProfile(profileId: string): Promise<void> {
  await db.coinTransactions.where('profileId').equals(profileId).delete();
}

export const coinTransactionRepo = {
  create,
  getByProfileId,
  hasMilestoneBeenAwarded,
  hasAny,
  deleteForProfile,
} as const;
