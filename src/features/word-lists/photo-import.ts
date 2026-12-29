// src/features/word-lists/photo-import.ts — A photo of a word list goes to the factory first (mw-z361n.4).
// The import is stored (photo and all) so it survives the app closing; the factory has two minutes to
// answer, after which the device's Tesseract reads the same photo. Words land straight in the list.
// Resumable: everything a pass needs is in the photoImports table, never in memory.

import { useEffect, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { PrivateKey } from '@bsv/sdk';
import { v4 as uuidv4 } from 'uuid';
import type { PhotoImport, PhotoImportFailure, PhotoImportStatus } from '../../contracts/types';
import { db } from '../../data/db';
import { sortNewestFirst } from '../../core/sort-with-tie-break';
import { bsvWalletRepo, profileRepo, wordListRepo } from '../../data/repositories';
import { setVisibleInterval } from '../../shell/visible-interval';
import { cleanImportedList, filterImportWords, OcrEngineLoadError, OcrUnreadableError } from '../../ocr';
import type { OcrManager } from '../../ocr';
import { WORD_LIST_GRIND, gristConfig, isWordListAnswer, readAnswer, sendGrist, shrinkPhoto } from '../../grist';
import type { GristPhoto, ReadAnswerParams, ReadAnswerResult, WordListAnswer } from '../../grist';
import { placeWords, requestNodes, type WordClaim } from '../../learn/spelling';
import { addWordsToList, normalizeWords } from './add-words';
import { isDefaultListName } from './list-name';

/** How long the factory has before the device reads the photo itself (Q4 B). */
export const PHOTO_IMPORT_DEADLINE_MS = 120_000;

export interface PhotoImportDeps {
  ocrManager: OcrManager;
  /** The seams below default to the real thing; tests replace them. */
  sendGrist?: typeof sendGrist;
  readAnswer?: (params: ReadAnswerParams<WordListAnswer>) => Promise<ReadAnswerResult<WordListAnswer>>;
  shrink?: (blob: Blob) => Promise<GristPhoto>;
  isOnline?: () => boolean;
  now?: () => Date;
}

export interface StartPhotoImportParams {
  listId: string;
  profileId: string;
  file: Blob;
  language: string;
}

// One pass at a time: the interval, the online event and a fresh import must never settle the same
// import twice.
let queued: Promise<unknown> = Promise.resolve();
function exclusive<T>(job: () => Promise<T>): Promise<T> {
  const run = queued.then(job, job);
  queued = run.catch(() => undefined);
  return run;
}

function readBytes(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

/** Ends an import: the status, why a read failed, and the photo bytes gone. Only an import still reading can be settled. */
async function settle(id: string, status: Exclude<PhotoImportStatus, 'reading'>, failure?: PhotoImportFailure): Promise<void> {
  await db.transaction('rw', db.photoImports, async () => {
    const row = await db.photoImports.get(id);
    if (!row || row.status !== 'reading') return;
    await db.photoImports.put({ ...row, status, photo: undefined, ...(failure ? { failure } : {}) });
  });
}

/** What the answer says of each word's node: version 2 names it (or leaves it out when none fits), version 1 says nothing. */
function claimsOf(answer: WordListAnswer): WordClaim[] {
  const named = new Map((answer.placed ?? []).map((p) => [p.word.trim().toLowerCase(), p.node ?? null]));
  return answer.words.map((word) => ({ word, ...(answer.placed ? { node: named.get(word.trim().toLowerCase()) ?? null } : {}) }));
}

/** The title a sheet gives its list: what the factory answered, else the heading the clean-up read; null for none. */
function titleOf(title: string | undefined): string | null {
  const trimmed = (title ?? '').replace(/\s+/g, ' ').trim();
  return trimmed === '' ? null : trimmed.slice(0, 60);
}

/**
 * Lands words in the import's list, each placed on the spelling graph; false when there was nothing to land.
 * The words come through cleanImportedList (numerals and heading lines dropped, apostrophes kept) and the profile's
 * heading words; a list still on its default name (or none) takes the sheet's heading as its name.
 */
async function landWords(row: PhotoImport, words: string[], claims: readonly WordClaim[] = [], title?: string): Promise<boolean> {
  const profile = await profileRepo.getById(row.profileId);
  const phrases = profile?.importFilterWords ?? [];
  // Lowercase first: the filter compares against lowercase heading words.
  const cleaned = cleanImportedList(words);
  const clean = normalizeWords(cleaned.words);
  const kept = phrases.length > 0 ? filterImportWords(clean, phrases) : clean;
  if (kept.length === 0) return false;
  const list = await wordListRepo.getById(row.listId);
  if (!list) return false;
  const heading = titleOf(title) ?? cleaned.name;
  const named = new Map(claims.map((claim) => [claim.word.trim().toLowerCase(), claim.node]));
  const placed = placeWords(kept.map((word) => ({ word, node: named.get(word) })));
  await wordListRepo.updateWithWords(list.id, {
    changes: heading && isDefaultListName(list.name) ? { name: heading } : undefined,
    addWords: () => addWordsToList({ listId: row.listId, profileId: row.profileId, words: kept, placed }),
  });
  return true;
}

/** What to keep of a failed device read; undefined for a cause the reader has no words for. */
function failureOf(error: unknown): PhotoImportFailure | undefined {
  if (error instanceof OcrEngineLoadError) return 'engine';
  if (error instanceof OcrUnreadableError) return 'unreadable';
  return undefined;
}

/** The device reads the stored photo; its words land the same way, status 'device' or, finding nothing, 'failed'. */
async function readOnDevice(id: string, deps: PhotoImportDeps): Promise<void> {
  const row = await db.photoImports.get(id);
  if (!row || row.status !== 'reading') return;
  let landed = false;
  let failure: PhotoImportFailure | undefined;
  try {
    if (row.photo) {
      const result = await deps.ocrManager.extractWords(new Blob([row.photo], { type: row.mime }));
      landed = await landWords(row, result.words, [], result.name);
    }
  } catch (error) {
    landed = false;
    failure = failureOf(error);
  }
  await settle(id, landed ? 'device' : 'failed', failure);
}

async function readFromFactory(row: PhotoImport, deps: PhotoImportDeps, key: PrivateKey): Promise<void> {
  if (!row.txid || !row.mill) return;
  const read = deps.readAnswer ?? readAnswer<WordListAnswer>;
  let result: ReadAnswerResult<WordListAnswer>;
  try {
    result = await read({ key, txid: row.txid, mill: row.mill, since: row.seq ?? 0, isAnswer: isWordListAnswer });
  } catch {
    return; // the factory cannot be reached right now: the next pass, or the deadline, decides
  }
  if ('pending' in result) return;

  // The device may have read it while this waited: an answer that comes late changes nothing.
  const current = await db.photoImports.get(row.id);
  if (!current || current.status !== 'reading') return;

  if (result.answer.status === 'answered' && (await landWords(current, result.answer.answer.words, claimsOf(result.answer.answer), result.answer.answer.title))) {
    await settle(row.id, 'factory');
    return;
  }
  await readOnDevice(row.id, deps);
}

async function walletKey(): Promise<PrivateKey | undefined> {
  const wallet = await bsvWalletRepo.getCurrent();
  if (!wallet) return undefined;
  try {
    return PrivateKey.fromWif(wallet.material);
  } catch {
    return undefined;
  }
}

/**
 * Stores the photo, then sends it to the factory. With no wallet key, no network, or a factory that will
 * not take it, the device reads it at once. Resolves when the import has settled or is waiting.
 */
export async function startPhotoImport(params: StartPhotoImportParams, deps: PhotoImportDeps): Promise<PhotoImport> {
  const now = deps.now ?? (() => new Date());
  const sentAt = now();
  const id = uuidv4();
  // Stored before anything is sent, so an app that closes mid-send still has the photo. With no txid yet
  // the poller leaves it alone until the deadline.
  await db.photoImports.add({
    id,
    listId: params.listId,
    profileId: params.profileId,
    photo: await readBytes(params.file),
    mime: params.file.type,
    language: params.language,
    sentAt,
    deadline: new Date(sentAt.getTime() + PHOTO_IMPORT_DEADLINE_MS),
    status: 'reading',
  });

  const key = await walletKey();
  let sent: { txid: string; seq: number; mill: string } | undefined;
  if (key && (deps.isOnline ?? (() => navigator.onLine))()) {
    try {
      const photo = await (deps.shrink ?? shrinkPhoto)(params.file);
      sent = await (deps.sendGrist ?? sendGrist)({
        key,
        files: [photo],
        input: { schemaVersion: WORD_LIST_GRIND.v, requestType: 'word-list', language: params.language, nodes: requestNodes() },
        header: WORD_LIST_GRIND,
      });
    } catch {
      sent = undefined; // offline, unlicensed, over the limits or refused: the device reads it now
    }
  }

  if (sent) {
    const { txid, seq, mill } = sent;
    await exclusive(() =>
      db.transaction('rw', db.photoImports, async () => {
        const row = await db.photoImports.get(id);
        if (row && row.status === 'reading') await db.photoImports.put({ ...row, txid, seq, mill });
      }),
    );
    activeQueue?.refresh();
  } else {
    await exclusive(() => readOnDevice(id, deps));
  }
  return (await db.photoImports.get(id)) as PhotoImport;
}

/**
 * One pass over every import still reading. `now` is the clock: an import past its deadline, and any
 * the factory answered with nothing usable, is read on the device.
 */
export async function pollPhotoImports(now: Date | number, deps: PhotoImportDeps): Promise<void> {
  const at = typeof now === 'number' ? now : now.getTime();
  await exclusive(async () => {
    const reading = await db.photoImports.where('status').equals('reading').toArray();
    const key = reading.some((row) => row.txid) ? await walletKey() : undefined;
    for (const row of reading) {
      if (at >= row.deadline.getTime()) {
        await readOnDevice(row.id, deps);
      } else if (row.txid && key) {
        await readFromFactory(row, deps, key);
      }
    }
  });
}

interface Queue {
  refresh(): void;
}
let activeQueue: Queue | undefined;

/**
 * Starts what the app keeps running: one pass now (an import left from before, a deadline passed while the
 * app was away), one on the window's 'online' event, and one every poll interval while any import is
 * reading. Returns the function that stops it.
 */
export function startPhotoImportQueue(deps: PhotoImportDeps): () => void {
  let stopTimer: (() => void) | undefined;
  let stopped = false;

  const refresh = async () => {
    if (stopped) return;
    const waiting = (await db.photoImports.where('status').equals('reading').count()) > 0;
    if (waiting && stopTimer === undefined) stopTimer = setVisibleInterval(() => void pass(), gristConfig.pollIntervalMs);
    if (!waiting && stopTimer !== undefined) {
      stopTimer();
      stopTimer = undefined;
    }
  };
  const pass = async () => {
    if (stopped) return;
    await pollPhotoImports((deps.now ?? (() => new Date()))(), deps).catch(() => undefined);
    await refresh();
  };
  const onOnline = () => void pass();

  const queue: Queue = { refresh: () => void refresh() };
  activeQueue = queue;
  window.addEventListener('online', onOnline);
  void pass();

  return () => {
    stopped = true;
    stopTimer?.();
    stopTimer = undefined;
    window.removeEventListener('online', onOnline);
    if (activeQueue === queue) activeQueue = undefined;
  };
}

async function newestImport(listId: string): Promise<PhotoImport | undefined> {
  const rows = await db.photoImports.where('listId').equals(listId).toArray();
  return sortNewestFirst(rows, (r) => r.sentAt, (r) => r.id)[0];
}

/** The status of the newest import for a list, live: 'reading' | 'factory' | 'device' | 'failed', or null for none. */
export function usePhotoImportStatus(listId: string | null | undefined): PhotoImportStatus | null {
  const [status, setStatus] = useState<PhotoImportStatus | null>(null);

  useEffect(() => {
    if (!listId) return;
    const subscription = liveQuery(async () => (await newestImport(listId))?.status ?? null)
      .subscribe({ next: setStatus, error: () => setStatus(null) });
    return () => subscription.unsubscribe();
  }, [listId]);

  return listId ? status : null;
}

/**
 * The newest import for a list when it failed, live, with why where that was kept; null otherwise. Both come
 * from one read of the row, so a screen never words the failure before it knows the reason.
 */
export function usePhotoImportFailure(listId: string | null | undefined): { reason?: PhotoImportFailure } | null {
  const [failed, setFailed] = useState<{ reason?: PhotoImportFailure } | null>(null);

  useEffect(() => {
    if (!listId) return;
    const subscription = liveQuery(async () => {
      const row = await newestImport(listId);
      return row?.status === 'failed' ? { reason: row.failure } : null;
    }).subscribe({ next: setFailed, error: () => setFailed(null) });
    return () => subscription.unsubscribe();
  }, [listId]);

  return listId ? failed : null;
}

/** Calls `onSettled` each time the number of imports still reading drops: words have landed, so lists should reload. */
export function useOnPhotoImportSettled(onSettled: () => void): void {
  const latest = useRef(onSettled);
  useEffect(() => {
    latest.current = onSettled;
  }, [onSettled]);

  useEffect(() => {
    let reading: number | undefined;
    const subscription = liveQuery(() => db.photoImports.where('status').equals('reading').count()).subscribe({
      next: (count) => {
        if (reading !== undefined && count < reading) latest.current();
        reading = count;
      },
      error: () => undefined,
    });
    return () => subscription.unsubscribe();
  }, []);
}

/** Drops a list's settled imports, and with them the 'Read on this device' note: called when the list is saved. */
export async function forgetSettledPhotoImports(listId: string): Promise<void> {
  await db.photoImports.where('listId').equals(listId).filter((row) => row.status !== 'reading').delete();
}
