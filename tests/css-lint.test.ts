import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { lintCss } from '@mwsmws22/yomitan-dict-common';
import { KIND_VALUES, ROLE_VALUES } from '../src/render/roles.js';

void describe('css-lint', () => {
  void it('passes the shipped stylesheet', () => {
    const css = fs.readFileSync(path.resolve(import.meta.dirname, '../src/render/styles.css'), 'utf8');
    const result = lintCss(css, { roleValues: ROLE_VALUES, kindValues: KIND_VALUES, prefix: 'sp' });
    assert.equal(result.ok, true, result.errors.join('; '));
  });

  void it('rejects a missing role selector', () => {
    const result = lintCss('[data-sc-sp="entry"]{color:red;}', {
      roleValues: ['entry', 'gloss'],
      kindValues: [],
      prefix: 'sp',
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes('gloss')));
  });
});
