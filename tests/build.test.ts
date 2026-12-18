import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { buildDictionaryIndex, entryToRow, validateEntry, zipFileName } from '../src/build/build.js';
import { parseCorpusHtml } from '../src/source/load.js';
import { paths } from '../src/config.js';
import { loadRefIndex, type RefIndex } from '../src/ref/jitendex.js';

const legacyDir = path.resolve(import.meta.dirname, '../corpus/legacy');

void describe('build rows', () => {
  void it('builds an 8-tuple row with empty tags and SC definition', () => {
    const html = fs.readFileSync(path.join(legacyDir, 'aikata/input.html'), 'utf8');
    const entry = parseCorpusHtml(html).entries[0];
    assert.ok(entry !== undefined);
    validateEntry(entry);
    const index: RefIndex = fs.existsSync(paths.refIndex) ? loadRefIndex(paths.refIndex) : {};
    const built = entryToRow(entry, index);
    assert.equal(built.row.length, 8);
    assert.equal(built.row[0], '合方');
    assert.equal(built.row[1], 'あいかた');
    assert.equal(built.row[2], '');
    assert.equal(built.row[7], '');
    const definition = built.row[5][0];
    assert.ok(definition !== undefined);
    assert.ok(!Array.isArray(definition));
    assert.ok(typeof definition === 'object');
    assert.ok('type' in definition);
    assert.equal(definition.type, 'structured-content');
  });

  void it('index metadata is ja→en with revision', () => {
    const index = buildDictionaryIndex('abc1234');
    assert.equal(index.sourceLanguage, 'ja');
    assert.equal(index.targetLanguage, 'en');
    assert.equal(index.revision, 'spje3-v2.abc1234');
    assert.equal(zipFileName(index.revision), 'spje3-v2.abc1234.zip');
  });
});
