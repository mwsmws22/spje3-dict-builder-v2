import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findLeaks, lintRows } from '@mwsmws22/yomitan-dict-common';

void describe('leak lint', () => {
  void it('flags markup residue', () => {
    assert.ok(findLeaks('<b>x</b>').length > 0);
  });

  void it('allows internal query hrefs and clean text', () => {
    const rows = [[
      '語', 'ご', '', '', 0, [{ type: 'structured-content', content: { tag: 'div', content: [{ tag: 'a', href: '?query=漢字&wildcards=off', content: '漢字' }] } }], 0, '',
    ]];
    const result = lintRows(rows, { allowedHref: (href) => href.startsWith('?query=') });
    assert.equal(result.totalOccurrences, 0);
  });
});
