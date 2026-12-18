import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isSection, type Entry, type Meaning, type Sense } from '../src/model/dictTypes.js';
import { EntryArraySchema } from '../src/model/entry.zod.js';
import { serialiseEntryValue } from '../src/model/serialize.js';

const sense: Sense = {
  numeral: 'I',
  contents: [],
};
const meaning: Meaning = {
  index: 1,
  definition: [{ text: '混血児' }],
  contents: [
    {
      jp: [{ text: '例' }],
      en: [{ text: 'example', style: 'italic' }],
      parent: sense,
    },
  ],
};
sense.contents.push(meaning);
const sample: Entry = {
  term: '合いの子',
  reading: 'あいのこ',
  contents: [sense],
};

void describe('dictTypes', () => {
  void it('guards recognise section prefixes', () => {
    assert.equal(isSection([{ text: 'I', style: 'bold' }]), true);
    assert.equal(isSection([{ text: '2', style: 'bold' }]), true);
    assert.equal(isSection([{ text: '3', style: 'italic' }]), false);
    assert.equal(isSection([{ text: 'x', style: 'bold' }]), false);
  });
});

void describe('serialize', () => {
  void it('omits cyclic parent pointers', () => {
    const value = serialiseEntryValue([sample]) as unknown[];
    const json = JSON.stringify(value);
    assert.equal(json.includes('"parent"'), false);
    assert.equal(json.includes('"term":"合いの子"'), true);
    assert.doesNotThrow(() => EntryArraySchema.parse(value));
  });

  void it('rejects unknown keys in the serialised schema', () => {
    const value = serialiseEntryValue([sample]);
    const bad = Array.isArray(value) ? value.map((e) => ({ ...(e as object), extra: 1 })) : [];
    assert.throws(() => EntryArraySchema.parse(bad));
  });
});
