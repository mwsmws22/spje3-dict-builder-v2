import { fail, ReasonCode } from '../model/errors.js';
import { documentOf, elementsByTag } from './dom.js';

/**
 * Fix known-bad source HTML before heading / content parse.
 * DOM only — no regex on entry markup.
 */
export function applyEntryRepairs(root: Element): void {
  repairKakushinCoreHeading(root);
}

/**
 * PJE drops the kanji after `<br>` for かくしん〈核心〉; idx:infl still has 核心.
 * [CORPUS] かくしん : `<h3>かくしん <br></h3>` with `<idx:iform value="核心"/>`
 */
function repairKakushinCoreHeading(root: Element): void {
  const orthEl = elementsByTag(root, 'idx:orth')[0];
  if (orthEl === undefined) return;
  if (orthEl.getAttribute('value') !== 'かくしん') return;

  const isCore = elementsByTag(root, 'idx:iform').some(
    (form) => form.getAttribute('value') === '核心',
  );
  if (!isCore) return;

  const h3 = elementsByTag(root, 'h3')[0];
  if (h3 === undefined) fail(ReasonCode.CONTENT_UNEXPECTED, 'かくしん repair: missing h3');
  h3.appendChild(documentOf(h3, ReasonCode.CONTENT_UNEXPECTED).createTextNode('核心'));
}
