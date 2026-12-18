import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { deinflectRulesFor, loadRefIndex, lookupRef } from '../src/ref/jitendex.js';
import { paths } from '../src/config.js';

const overrides = new Map<string, string>();

void describe('ref index', () => {
  void it('loads after `npm run ref:index`', () => {
    if (!fs.existsSync(paths.refIndex)) return;
    const index = loadRefIndex(paths.refIndex);
    assert.ok(Object.keys(index).length > 100000);
    assert.equal(lookupRef(index, '存在しない語').length, 0);
  });

  void it('resolves rules and reports missing terms', () => {
    const index = { 食べる: [{ reading: 'たべる', rules: ['v1'] }] };
    const ok = deinflectRulesFor(index, '食べる', 'たべる', overrides);
    assert.equal(ok.rules, 'v1');
    assert.equal(ok.warnings.length, 0);
    const missing = deinflectRulesFor(index, '未知', 'みち', overrides);
    assert.equal(missing.rules, '');
    assert.equal(missing.warnings[0]?.code, 'NO_REF_READING');
    const multi = deinflectRulesFor(
      { 語: [{ reading: 'ご', rules: ['v5', 'v1'] }] },
      '語',
      'ご',
      overrides,
    );
    assert.equal(multi.rules, 'v5');
    assert.equal(multi.warnings[0]?.code, 'MULTI_REF_RULES');
  });
});
