import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { normaliseJson, normaliseRender } from '@mwsmws22/yomitan-dict-common';
import {
  computeLive,
  serialiseEntryJson,
  serialiseRenderText,
  serialiseRowsJson,
} from '../src/corpus/pipeline.js';

const corpusDir = path.resolve(import.meta.dirname, '../corpus');

function listSlugs(): string[] {
  if (!fs.existsSync(corpusDir)) return [];
  return fs
    .readdirSync(corpusDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'legacy')
    .map((entry) => entry.name)
    .sort();
}

void describe('active corpus goldens', () => {
  for (const slug of listSlugs()) {
    void it(`${slug} matches expected.*`, async () => {
      const live = await computeLive(slug);
      const dir = path.join(corpusDir, slug);
      if (live.status === 'no-entry') {
        const expected = JSON.parse(
          fs.readFileSync(path.join(dir, 'expected.entry.json'), 'utf8'),
        ) as { noEntry?: string };
        assert.equal(expected.noEntry, live.code);
        return;
      }
      const entryExpected = normaliseJson(
        fs.readFileSync(path.join(dir, 'expected.entry.json'), 'utf8'),
      );
      assert.equal(normaliseJson(serialiseEntryJson(live.output.entries)), entryExpected);
      const rowsExpected = normaliseJson(
        fs.readFileSync(path.join(dir, 'expected.rows.json'), 'utf8'),
      );
      assert.equal(normaliseJson(serialiseRowsJson(live.output.rows)), rowsExpected);
      const renderExpected = normaliseRender(
        fs.readFileSync(path.join(dir, 'expected.render.html'), 'utf8'),
      );
      assert.equal(normaliseRender(serialiseRenderText(live.output.render)), renderExpected);
    });
  }
});
