// tests/unit/fact-store.test.ts — Where the facts are kept (docs/times-tables-path.md, Part 2, Story 15): the value under sf-maths-facts:<profileId>,
// read and written whole, never touching the keep.
import { beforeEach, describe, expect, it } from 'vitest';
import { storageKeep } from '../../src/worlds/maths/maths-store';
import { memoryFactStore, noteAnswers, storageFactStore } from '../../src/worlds/maths/fact-store';

const NOW = Date.UTC(2026, 9, 25, 9, 0, 0);

beforeEach(() => {
  localStorage.clear();
});

describe('reading', () => {
  it('an empty Storage reads as no facts and no times', async () => {
    expect(await storageFactStore('kit').load()).toEqual({ facts: {}, times: {} });
  });

  it('a value that is not JSON reads the same', async () => {
    localStorage.setItem('sf-maths-facts:kit', '{not json');
    expect(await storageFactStore('kit').load()).toEqual({ facts: {}, times: {} });
  });

  it('a value of the wrong shape reads the same', async () => {
    localStorage.setItem('sf-maths-facts:kit', '[1,2]');
    expect(await storageFactStore('kit').load()).toEqual({ facts: {}, times: {} });
  });

  it('a memory store starts empty, and one given a value starts with it', async () => {
    expect(await memoryFactStore().load()).toEqual({ facts: {}, times: {} });
    const store = memoryFactStore({ facts: {}, times: { '4': { best: { right: 1, of: 1, ms: 5, at: 1 }, runs: [] } } });
    expect(Object.keys((await store.load()).times)).toEqual(['4']);
  });
});

describe('writing', () => {
  it('an answer written reads back through a second store over the same Storage', async () => {
    await noteAnswers(storageFactStore('kit'), [{ fact: '3x4', right: true, how: 'recalled' }], NOW);
    const back = await storageFactStore('kit').load();
    expect(back.facts['3x4']?.last).toEqual([true]);
    expect(back.facts['3x4']?.review).toBeDefined();
    expect(localStorage.getItem('sf-maths-facts:kit')).not.toBeNull();
  });

  it('two writes one after the other both land', async () => {
    const store = storageFactStore('kit');
    await noteAnswers(store, [{ fact: '3x4', right: true, how: 'recalled' }], NOW);
    await noteAnswers(store, [{ fact: '2x7', right: false, how: 'recalled' }], NOW);
    const back = await storageFactStore('kit').load();
    expect(back.facts['3x4']?.last).toEqual([true]);
    expect(back.facts['2x7']?.last).toEqual([false]);
  });

  it('two writes started at once both land', async () => {
    const store = memoryFactStore();
    await Promise.all([
      noteAnswers(store, [{ fact: '3x4', right: true, how: 'recalled' }], NOW),
      noteAnswers(store, [{ fact: '2x7', right: true, how: 'recalled' }], NOW),
    ]);
    expect(Object.keys((await store.load()).facts).sort()).toEqual(['2x7', '3x4']);
  });

  it('some answers at once each go through noteFact, in order', async () => {
    const store = memoryFactStore();
    await noteAnswers(store, [{ fact: '3x4', right: true, how: 'recalled' }, { fact: '3x4', right: false, how: 'recalled' }], NOW);
    expect((await store.load()).facts['3x4']?.last).toEqual([true, false]);
  });

  it('an answer that writes nothing leaves the record equal', async () => {
    const store = storageFactStore('kit');
    await noteAnswers(store, [{ fact: '3x4', right: true, how: 'recalled' }], NOW);
    const before = localStorage.getItem('sf-maths-facts:kit');
    await noteAnswers(store, [{ fact: '3x4', right: true, how: 'helped' }, { fact: '5x6', right: true, how: 'chosen' }], NOW);
    expect(localStorage.getItem('sf-maths-facts:kit')).toBe(before);
  });

  it('the value under sf-maths-keep: is equal before and after a write', async () => {
    await storageKeep('kit').save({ placement: null, tries: { 'times-tables': [true] }, tables: [1, 2] });
    const before = localStorage.getItem('sf-maths-keep:kit');
    expect(before).not.toBeNull();
    await noteAnswers(storageFactStore('kit'), [{ fact: '3x4', right: true, how: 'recalled' }], NOW);
    expect(localStorage.getItem('sf-maths-keep:kit')).toBe(before);
  });

  it('another child\'s facts are not touched', async () => {
    await noteAnswers(storageFactStore('a'), [{ fact: '3x4', right: true, how: 'recalled' }], NOW);
    expect(await storageFactStore('b').load()).toEqual({ facts: {}, times: {} });
  });
});
