// src/worlds/maths/kept-sitting.ts — A sitting a closed app must not lose (mw-r3lxnc9.51). A phone that closes or kills the app unmounts nothing, and a sitting is said only at a
// round's end or when its screen is left, so while the page is hidden a copy of its count is kept in localStorage (at once: the page may be gone a moment later). The page back takes
// the copy away; a page that never comes back leaves it, and the next opening of Math or a table family's screen pays it. The rules are maths-earnings.ts's (keepHeld, takeBack,
// payKeptSittings); this is the store and the two hooks a screen uses.
import { useEffect, useRef, type MutableRefObject } from 'react';
import { keepHeld, payKeptSittings, takeBack, type Held, type MathsEarn, type SittingHeld, type SittingStore } from './maths-earnings';

/** The child's kept sittings, by id, under one key. A store that cannot be read is empty, and one that cannot be written keeps nothing. */
export function storageSittingStore(profileId: string, storage: Storage = localStorage): SittingStore {
  const key = `sf-maths-sittings:${profileId}`;
  const read = (): Record<string, SittingHeld> => {
    try {
      const value: unknown = JSON.parse(storage.getItem(key) ?? '{}');
      return typeof value === 'object' && value !== null ? (value as Record<string, SittingHeld>) : {};
    } catch {
      return {};
    }
  };
  const write = (all: Record<string, SittingHeld>): boolean => {
    try {
      if (Object.keys(all).length === 0) storage.removeItem(key);
      else storage.setItem(key, JSON.stringify(all));
      return true;
    } catch {
      return false;
    }
  };
  return {
    put: (id, sitting) => write({ ...read(), [id]: sitting }),
    take: (id) => {
      const all = read();
      if (!(id in all)) return false;
      delete all[id];
      write(all);
      return true;
    },
    takeAll: () => {
      const all = Object.values(read());
      // what cannot be removed is not paid: it would be paid at every opening
      return all.length > 0 && write({}) ? all : [];
    },
  };
}

/** While a screen holds a sitting: the page hidden or closed keeps a copy of it, the page back takes the copy away. Nothing is kept without a store. */
export function useSittingKept(held: MutableRefObject<Held>, store: SittingStore | undefined): void {
  useEffect(() => {
    const keep = () => keepHeld(held.current, store);
    const back = () => takeBack(held.current);
    const changed = () => (document.visibilityState === 'hidden' ? keep() : back());
    document.addEventListener('visibilitychange', changed);
    window.addEventListener('pagehide', keep);
    window.addEventListener('pageshow', back);
    return () => {
      document.removeEventListener('visibilitychange', changed);
      window.removeEventListener('pagehide', keep);
      window.removeEventListener('pageshow', back);
    };
  }, [held, store]);
}

/** As a screen opens: the sittings a closed app left are paid, to the `earn` of the open child (not the one a screen sums for its end line). */
export function useKeptSittings(store: SittingStore, earn: MathsEarn | undefined): void {
  const given = useRef(earn);
  useEffect(() => {
    given.current = earn;
  });
  useEffect(() => payKeptSittings(store, given.current), [store]);
}
