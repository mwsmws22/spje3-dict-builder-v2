import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { ACCENTS, accentTokens, lintCss } from '@mwsmws22/yomitan-dict-common';
import { parseCorpusHtml } from '../src/source/load.js';
import { entryToStructuredContent } from '../src/render/sc.js';
import { KIND_VALUES, ROLE_VALUES } from '../src/render/roles.js';

const legacyDir = path.resolve(import.meta.dirname, '../corpus/legacy');
const css = fs.readFileSync(path.resolve(import.meta.dirname, '../src/render/styles.css'), 'utf8');

void describe('styles contract', () => {
  void it('keeps roles and selectors bijective under the shared linter', () => {
    const result = lintCss(css, {
      roleValues: ROLE_VALUES,
      kindValues: KIND_VALUES,
      prefix: 'sp',
      maxBytes: 6 * 1024,
    });
    assert.equal(result.ok, true, result.errors.join('; '));
    assert.ok(result.size <= 6 * 1024);
  });

  void it('uses the green theme tokens', () => {
    const tokens = accentTokens({ prefix: 'sp', accent: ACCENTS.green });
    assert.equal(css.includes(tokens), true);
    assert.equal(ACCENTS.green, '#1f8a4c');
  });
});

void describe('structured content', () => {
  void it('emits data-sc-sp roles and no inline styles', () => {
    const html = fs.readFileSync(path.join(legacyDir, 'ai-no-ko/input.html'), 'utf8');
    const entry = parseCorpusHtml(html).entries[0];
    assert.ok(entry !== undefined);
    const sc = entryToStructuredContent(entry);
    const json = JSON.stringify(sc);
    assert.equal(json.includes('"style"'), false);
    assert.equal(json.includes('"sp":"entry"'), true);
    assert.equal(json.includes('"sp":"blocks"'), true);
    assert.equal(json.includes('"sp":"sense"'), true);
    assert.equal(json.includes('"sp":"sense-head"'), true);
    assert.equal(json.includes('"sp":"sense-body"'), true);
    assert.equal(json.includes('"sp":"numeral"'), true);
    assert.equal(json.includes('"sp":"meaning"'), true);
    assert.equal(json.includes('"sp":"index"'), true);
    assert.equal(json.includes('"sp":"example"'), true);
  });

  void it('renders styled ruby and example ruby runs', () => {
    const html = parseCorpusHtml(`
      <idx:entry><idx:orth value="あじつけ"></idx:orth><h3>あじつけ&nbsp;<br>味付け</h3>
        <blockquote>である<blockquote><b>味付け海苔</b>(<span><font size="-3">のり</font></span>)｜seasoned laver</blockquote><blockquote>• 愛国心を披瀝(<span><font size="-3">ひれき</font></span>)する｜express <i>patriotic sentiments</i></blockquote></blockquote>
      </idx:entry>`).entries[0];
    assert.ok(html !== undefined);
    const json = JSON.stringify(entryToStructuredContent(html));
    assert.match(json, /"sp":"hl"/);
    assert.match(json, /"tag":"ruby"/);
    assert.match(json, /のり/);
    assert.match(json, /ひれき/);
  });

  void it('keeps internal links as plain anchors without data', () => {
    const html = fs.readFileSync(path.join(legacyDir, 'ai-no-ko/input.html'), 'utf8');
    const entry = parseCorpusHtml(html).entries[0];
    assert.ok(entry !== undefined);
    const json = JSON.stringify(entryToStructuredContent(entry));
    assert.match(json, /"tag":"a","href":"\?query=/);
  });
});
