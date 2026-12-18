import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { parseCorpusHtml } from '../src/source/load.js';
import { serialiseEntryValue } from '../src/model/serialize.js';
import type { Example, Meaning, Section, Sense, Text } from '../src/model/dictTypes.js';

function isSense(node: unknown): node is Sense {
  return typeof node === 'object' && node !== null && 'numeral' in node;
}
function isMeaning(node: unknown): node is Meaning {
  return typeof node === 'object' && node !== null && 'index' in node;
}
function isExample(node: unknown): node is Example {
  return (
    typeof node === 'object' &&
    node !== null &&
    'jp' in node &&
    'en' in node &&
    !('contents' in node)
  );
}
function hasContents(node: Section | undefined): node is Sense | Meaning {
  return node !== undefined && 'contents' in node;
}

const legacyDir = path.resolve(import.meta.dirname, '../corpus/legacy');
function legacyHtml(slug: string): string {
  return fs.readFileSync(path.join(legacyDir, slug, 'input.html'), 'utf8');
}

void describe('parse legacy fixtures', () => {
  void it('parses plain section with ruby', () => {
    const summary = parseCorpusHtml(legacyHtml('aikata'));
    assert.equal(summary.quarantine.length, 0);
    assert.equal(summary.entries.length, 1);
    const entry = summary.entries[0];
    assert.equal(entry?.term, '合方');
    assert.equal(entry?.reading, 'あいかた');
    const contents = entry?.contents[0];
    assert.ok(contents !== undefined);
    assert.equal(contents.definition?.some((t: Text) => t.ruby === 'はやしかた'), true);
  });

  void it('expands multi-kanji heading and strips notation sup marks', () => {
    const summary = parseCorpusHtml(legacyHtml('aigamo'));
    assert.deepEqual(
      summary.entries.map((e) => e.term),
      ['合鴨', '間鴨'],
    );
    for (const entry of summary.entries) assert.equal(entry.reading, 'あいがも');
  });

  void it('parses I/II senses, numbered meanings and examples', () => {
    const summary = parseCorpusHtml(legacyHtml('ai-no-ko'));
    assert.equal(summary.quarantine.length, 0);
    const entry = summary.entries[0];
    const first = entry?.contents[0];
    assert.ok(first !== undefined && isSense(first) && first.numeral === 'I');
    const child = first.contents[0];
    assert.ok(child !== undefined && isMeaning(child) && child.index === 1);
    const second = entry?.contents[1];
    assert.ok(second !== undefined && isSense(second) && second.numeral === 'II');
    const example = second.contents[0];
    assert.ok(example !== undefined && isExample(example));
    assert.match(example.jp.map((t: Text) => t.text).join(''), /これは小説とエッセイ/);
    assert.equal(example.en.length > 0, true);
  });

  void it('parses examples under numbered meanings', () => {
    const summary = parseCorpusHtml(legacyHtml('sage'));
    const entry = summary.entries[0];
    const meaning = entry?.contents[1];
    assert.ok(meaning !== undefined && isMeaning(meaning) && meaning.index === 2);
    assert.equal(meaning.contents.length, 2);
    const second = meaning.contents[1];
    assert.ok(second !== undefined && 'en' in second);
    assert.equal(second.en.some((t: Text) => t.style === 'italic'), true);
  });

  void it('parses コラム links by dropping the (⇒コラム) wrapper', () => {
    const summary = parseCorpusHtml(legacyHtml('computer'));
    assert.equal(summary.quarantine.length, 0);
    assert.equal(summary.entries.length, 1);
    const entry = summary.entries[0];
    assert.equal(entry?.term, 'コンピュータ');
    const definition = entry?.contents[0]?.definition ?? [];
    assert.equal(definition.some((t) => t.text.includes('コラム')), false);
    assert.equal(definition.some((t) => t.link?.term === 'コラム'), false);
  });

  void it('skips コラム headings with a SKIPPED_COLUMN warning', () => {
    const summary = parseCorpusHtml(
      '<idx:entry><idx:orth value="いえ"></idx:orth><h3>家・住居</h3><blockquote>《家・住居》house</blockquote></idx:entry>',
    );
    assert.equal(summary.entries.length, 0);
    assert.equal(summary.warnings[0]?.code, 'SKIPPED_COLUMN');
  });

  void it('repairs the かくしん heading', () => {
    const summary = parseCorpusHtml(legacyHtml('kakushin'));
    assert.equal(summary.quarantine.length, 0);
    assert.equal(summary.entries[0]?.term, '核心');
  });

  void it('stops at the appendix headword', () => {
    const summary = parseCorpusHtml('<idx:entry><idx:orth value="アーガイル"></idx:orth><h3>アーガイル</h3><blockquote>〔服地〕argyle</blockquote></idx:entry>');
    assert.equal(summary.entries.length, 0);
    assert.equal(summary.appendixStopped, true);
  });

  void it('preserves whitespace after ruby and bold headword ruby', () => {
    const summary = parseCorpusHtml(`
      <idx:entry><idx:orth value="あいこく"></idx:orth><h3>あいこく&nbsp;<br>愛国</h3>
        <blockquote>である<blockquote>• 愛国心を披瀝(<span><font size="-3">ひれき</font></span>)する｜express <i>patriotic sentiments</i></blockquote></blockquote>
      </idx:entry>`);
    assert.equal(summary.quarantine.length, 0);
    const entry = summary.entries[0];
    assert.ok(entry !== undefined);
    const node = entry.contents[0];
    assert.ok(hasContents(node));
    const example = node.contents[0];
    assert.ok(isExample(example));
    assert.equal(example.jp.some((t: Text) => t.ruby === 'ひれき'), true);
  });

  void it('preserves bold ruby on subentry headwords and multiple example rubies', () => {
    const summary = parseCorpusHtml(`
      <idx:entry><idx:orth value="あじつけ"></idx:orth><h3>あじつけ&nbsp;<br>味付け</h3>
        <blockquote>である<blockquote><b>味付け海苔</b>(<span><font size="-3">のり</font></span>)｜seasoned laver</blockquote><blockquote>• 鷺(<span><font size="-3">さぎ</font></span>)を烏(<span><font size="-3">からす</font></span>)と言いくるめる｜<i>talk</i> black <i>into</i> white</blockquote></blockquote>
      </idx:entry>`);
    assert.equal(summary.quarantine.length, 0);
    const entry = summary.entries[0];
    assert.ok(entry !== undefined);
    const node = entry.contents[0];
    assert.ok(hasContents(node));
    const examples = node.contents.filter(isExample);
    const first = examples[0];
    assert.ok(isExample(first));
    assert.equal(first.jp.some((t: Text) => t.ruby === 'のり' && t.style === 'bold'), true);
    const second = examples[1];
    assert.ok(isExample(second));
    assert.deepEqual(second.jp.filter((t: Text) => t.ruby !== undefined).map((t: Text) => t.ruby), ['さぎ', 'からす']);
  });

  void it('serialises to a parent-free JSON array', () => {
    const summary = parseCorpusHtml(legacyHtml('ai-no-ko'));
    const json = JSON.stringify(serialiseEntryValue(summary.entries));
    assert.equal(json.includes('"parent"'), false);
  });
});
