import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { parseCorpusHtml } from '../src/source/load.js';
import { entryToStructuredContent } from '../src/render/sc.js';
import { renderStructuredContent } from '../scripts/snapshot.mjs';

void describe('yomitan snapshot', () => {
  void it('renders data-sc-sp attributes through the pinned generator', async () => {
    const html = fs.readFileSync(
      path.resolve(import.meta.dirname, '../corpus/legacy/aikata/input.html'),
      'utf8',
    );
    const entry = parseCorpusHtml(html).entries[0];
    assert.ok(entry !== undefined);
    const rendered = await renderStructuredContent(entryToStructuredContent(entry));
    assert.match(rendered, /data-sc-sp="entry"/);
    assert.match(rendered, /data-sc-sp="blocks"/);
    assert.match(rendered, /data-sc-sp="meaning"/);
    assert.match(rendered, /<ruby[^>]*>囃子方<rt[^>]*>はやしかた<\/rt><\/ruby>/);
  });

  void it('renders I/II sense header strips with nested body', async () => {
    const html = fs.readFileSync(
      path.resolve(import.meta.dirname, '../corpus/legacy/ai-no-ko/input.html'),
      'utf8',
    );
    const entry = parseCorpusHtml(html).entries[0];
    assert.ok(entry !== undefined);
    const rendered = await renderStructuredContent(entryToStructuredContent(entry));
    assert.match(rendered, /data-sc-sp="sense"/);
    assert.match(rendered, /data-sc-sp="sense-head"/);
    assert.match(rendered, /data-sc-sp="sense-body"/);
    assert.match(rendered, /data-sc-sp="numeral"/);
  });
});
