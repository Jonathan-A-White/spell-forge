// mw-z361n.2: the word-list grind (grinds/word-list.json) is read by the mill, not by this app,
// so this test holds its shape to millwright's GrindFile (application/grist.go): the same
// fields with the same types, files that exist, and an answer schema that agrees with the
// hand-written guard the device uses on what comes back.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isWordListAnswer, WORD_LIST_GRIND } from '../../src/grist/word-list-answer';
import { requestNodes } from '../../src/learn/spelling/place-words';
import samples from '../fixtures/grist/word-list-answers.json';

const root = process.cwd();
const readJson = (rel: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(root, rel), 'utf8')) as Record<string, unknown>;

const grind = readJson('grinds/word-list.json');

describe('grinds/word-list.json', () => {
  it('has exactly the GrindFile fields', () => {
    expect(Object.keys(grind).sort()).toEqual(
      ['answerSchema', 'app', 'attachments', 'effort', 'grind', 'instructions', 'kind', 'model', 'versions'],
    );
  });

  it('has the values the story names, with GrindFile types', () => {
    expect(grind.grind).toBe(1);
    expect(grind.app).toBe('spellforge');
    expect(grind.kind).toBe('word-list');
    expect(grind.versions).toEqual(['1', '2', '3']);
    expect(grind.model).toBe('sonnet');
    expect(grind.effort).toBe('medium');
    expect(grind.instructions).toBe('grinds/word-list.md');
    // one answer schema for every version: each is the one before and an optional field, so an older request is answered validly too
    expect(grind.answerSchema).toBe('grinds/word-list-answer-3.schema.json');
    expect(grind.attachments).toEqual({
      min: 1,
      max: 4,
      mime: ['image/jpeg', 'image/png', 'image/webp'],
      maxBytes: 4194304,
    });
  });

  it('uses an effort the mill accepts and mimes section 18 allows', () => {
    expect(['low', 'medium', 'high', 'xhigh', 'max']).toContain(grind.effort);
    const attachments = grind.attachments as { mime: string[] };
    for (const mime of attachments.mime) {
      expect(['image/jpeg', 'image/png', 'image/webp']).toContain(mime);
    }
  });

  it('names instructions and an answer schema that exist', () => {
    expect(existsSync(join(root, grind.instructions as string))).toBe(true);
    expect(existsSync(join(root, grind.answerSchema as string))).toBe(true);
  });

  it('agrees with the constants the app sends and checks: the newest version', () => {
    const versions = grind.versions as string[];
    expect(WORD_LIST_GRIND).toEqual({ app: grind.app, kind: grind.kind, v: versions[versions.length - 1] });
  });

  it('keeps every version\'s request and answer schema beside it', () => {
    for (const v of grind.versions as string[]) {
      expect(existsSync(join(root, `grinds/word-list-request-${v}.schema.json`)), `request ${v}`).toBe(true);
      expect(existsSync(join(root, `grinds/word-list-answer-${v}.schema.json`)), `answer ${v}`).toBe(true);
    }
  });
});

describe('word-list request schema', () => {
  const schema = readJson('grinds/word-list-request-1.schema.json') as {
    $schema: string;
    type: string;
    required: string[];
    additionalProperties: boolean;
    properties: Record<string, Record<string, unknown>>;
  };

  it('is a JSON Schema object with the request fields', () => {
    expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(schema.type).toBe('object');
    expect(schema.additionalProperties).toBe(false);
    expect([...schema.required].sort()).toEqual(['language', 'requestType', 'schemaVersion']);
    expect(Object.keys(schema.properties).sort()).toEqual(['language', 'listName', 'requestType', 'schemaVersion']);
    expect(schema.properties.schemaVersion.const).toBe('1');
    expect(schema.properties.requestType.const).toBe('word-list');
    expect(schema.properties.language.enum).toEqual(['en', 'es']);
    expect(schema.properties.listName.type).toBe('string');
  });
});

describe('word-list request schema 2', () => {
  const schema = readJson('grinds/word-list-request-2.schema.json') as {
    required: string[];
    additionalProperties: boolean;
    properties: Record<string, Record<string, unknown> & { items?: { required: string[]; properties: Record<string, unknown> } }>;
  };

  it('is request 1 with the graph\'s nodes: an id, a name and the patterns each teaches', () => {
    expect(schema.additionalProperties).toBe(false);
    expect([...schema.required].sort()).toEqual(['language', 'nodes', 'requestType', 'schemaVersion']);
    expect(Object.keys(schema.properties).sort()).toEqual(['language', 'listName', 'nodes', 'requestType', 'schemaVersion']);
    expect(schema.properties.schemaVersion.const).toBe('2');
    expect(schema.properties.language.enum).toEqual(['en', 'es']);
    expect(schema.properties.nodes.type).toBe('array');
    expect(schema.properties.nodes.items?.required).toEqual(['id', 'name', 'patterns']);
  });

  it('accepts what the app sends, nodes and all', () => {
    const nodes = requestNodes();
    expect(nodes.length).toBeLessThanOrEqual(schema.properties.nodes.maxItems as number);
    for (const n of nodes) expect(n.patterns.length).toBeLessThanOrEqual((schema.properties.nodes.items as unknown as { properties: { patterns: { maxItems: number } } }).properties.patterns.maxItems);
  });
});

describe('word-list answer schema 2', () => {
  const schema = readJson('grinds/word-list-answer-2.schema.json') as {
    required: string[];
    additionalProperties: boolean;
    properties: {
      words: unknown;
      placed: { type: string; maxItems: number; items: { required: string[]; additionalProperties: boolean; properties: { word: { minLength: number }; node: { type: string } } } };
    };
  };
  const v1 = readJson('grinds/word-list-answer-1.schema.json') as { properties: Record<string, unknown> };

  it('is answer 1 and an optional `placed`: a word and, unless none fits, the node id', () => {
    expect(schema.additionalProperties).toBe(false);
    expect(schema.required).toEqual(['words']);
    expect(Object.keys(schema.properties).sort()).toEqual(['confidence', 'notes', 'placed', 'words']);
    expect(schema.properties.words).toEqual(v1.properties.words);
    expect(schema.properties.placed).toMatchObject({ type: 'array', maxItems: 200 });
    expect(schema.properties.placed.items.required).toEqual(['word']);
    expect(schema.properties.placed.items.additionalProperties).toBe(false);
    expect(schema.properties.placed.items.properties.word.minLength).toBe(1);
    expect(schema.properties.placed.items.properties.node.type).toBe('string');
  });

  it('agrees with the guard on the boundary it states', () => {
    const { maxItems } = schema.properties.placed;
    const placed = (n: number) => Array(n).fill({ word: 'a' });
    expect(isWordListAnswer({ words: [], placed: placed(maxItems) })).toBe(true);
    expect(isWordListAnswer({ words: [], placed: placed(maxItems + 1) })).toBe(false);
  });
});

describe('word-list answer schema', () => {
  const schema = readJson('grinds/word-list-answer-1.schema.json') as {
    $schema: string;
    type: string;
    required: string[];
    additionalProperties: boolean;
    properties: {
      words: { type: string; maxItems: number; items: { type: string; minLength: number } };
      confidence: { type: string; minimum: number; maximum: number };
      notes: { type: string };
    };
  };

  it('is a JSON Schema 2020-12 object that refuses extra fields', () => {
    expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(schema.type).toBe('object');
    expect(schema.additionalProperties).toBe(false);
  });

  it('requires words only, and describes words, confidence and notes', () => {
    expect(schema.required).toEqual(['words']);
    expect(Object.keys(schema.properties).sort()).toEqual(['confidence', 'notes', 'words']);
    expect(schema.properties.words).toMatchObject({
      type: 'array',
      maxItems: 200,
      items: { type: 'string', minLength: 1 },
    });
    expect(schema.properties.confidence).toMatchObject({ type: 'number', minimum: 0, maximum: 1 });
    expect(schema.properties.notes.type).toBe('string');
  });

  it('agrees with the guard on the boundaries it states', () => {
    const { words, confidence } = schema.properties;
    expect(isWordListAnswer({ words: Array(words.maxItems).fill('a') })).toBe(true);
    expect(isWordListAnswer({ words: Array(words.maxItems + 1).fill('a') })).toBe(false);
    expect(isWordListAnswer({ words: [], confidence: confidence.minimum })).toBe(true);
    expect(isWordListAnswer({ words: [], confidence: confidence.maximum })).toBe(true);
    expect(isWordListAnswer({ words: [], confidence: confidence.maximum + 0.01 })).toBe(false);
    expect(isWordListAnswer({ words: [], confidence: confidence.minimum - 0.01 })).toBe(false);
  });
});

describe('isWordListAnswer', () => {
  for (const sample of samples.valid) {
    it(`accepts: ${sample.name}`, () => {
      expect(isWordListAnswer(sample.answer)).toBe(true);
    });
  }
  for (const sample of samples.invalid) {
    it(`refuses: ${sample.name}`, () => {
      expect(isWordListAnswer(sample.answer)).toBe(false);
    });
  }
});

describe('word-list version 3: the list\'s title (mw-coyi5b9)', () => {
  const v2 = readJson('grinds/word-list-answer-2.schema.json') as { properties: Record<string, unknown> };
  const v3 = readJson('grinds/word-list-answer-3.schema.json') as { required: string[]; additionalProperties: boolean; properties: Record<string, { type?: string; maxLength?: number }> };
  const request3 = readJson('grinds/word-list-request-3.schema.json') as { properties: Record<string, { const?: string }> };
  const request2 = readJson('grinds/word-list-request-2.schema.json') as { properties: Record<string, unknown> };

  it('is answer 2 and an optional `title`; the old answers are still read', () => {
    expect(v3.additionalProperties).toBe(false);
    expect(v3.required).toEqual(['words']);
    expect(Object.keys(v3.properties).sort()).toEqual(['confidence', 'notes', 'placed', 'title', 'words']);
    expect(v3.properties.title.type).toBe('string');
    for (const [key, value] of Object.entries(v2.properties)) expect(v3.properties[key]).toEqual(value);
    expect(isWordListAnswer({ words: ['badge'], placed: [{ word: 'badge' }] })).toBe(true);
  });

  it('asks as request 2 does, as version 3', () => {
    expect(request3.properties.schemaVersion.const).toBe('3');
    expect(Object.keys(request3.properties).sort()).toEqual(Object.keys(request2.properties).sort());
  });

  it('agrees with the guard: a title is a string no longer than the schema says', () => {
    const max = v3.properties.title.maxLength as number;
    expect(isWordListAnswer({ words: ['cat'], title: 'Unit 2 Week 5' })).toBe(true);
    expect(isWordListAnswer({ words: ['cat'], title: 'x'.repeat(max) })).toBe(true);
    expect(isWordListAnswer({ words: ['cat'], title: 'x'.repeat(max + 1) })).toBe(false);
    expect(isWordListAnswer({ words: ['cat'], title: 3 })).toBe(false);
    expect(isWordListAnswer({ words: [], title: 'Unit 2 Week 5' })).toBe(true);
  });

  it('asks the mill for the title and only the spelling words', () => {
    const instructions = readFileSync(join(root, 'grinds/word-list.md'), 'utf8');
    expect(instructions).toMatch(/`title`/);
    expect(instructions).toMatch(/Unit 2 Week 5/);
  });
});
