import type { Heading } from '../model/dictTypes.js';
import { fail, ReasonCode, type ParseWarning } from '../model/errors.js';
import { childNodesOf, elementsByTag, isBr, isSup, isTextNode, textOf } from './dom.js';
import { cbes, mbo, mustStringList } from './util.js';

export interface HeadingParseResult {
  headings: Heading[];
  warnings: ParseWarning[];
}

/**
 * Parse the heading (`h3`) of one entry. Always returns a list: multi-`・`
 * kanji headings expand to several entries sharing the parsed contents; コラム
 * entries return an empty list plus a `SKIPPED_COLUMN` warning.
 */
export function parseHeading(entry: Element, orth: string): HeadingParseResult {
  const h3Element = mbo(elementsByTag(entry, 'h3'), ReasonCode.HEADING_UNEXPECTED);
  const h3Children = childNodesOf(h3Element);
  const brIndices = h3Children.flatMap((node, index) => (isBr(node) ? [index] : []));
  if (brIndices.length > 1) {
    fail(ReasonCode.HEADING_UNEXPECTED, 'More than 2 br tags found in entry header');
  }
  const brIndex = brIndices[0];
  if (brIndex === undefined) {
    const text = readingOnly(h3Children);
    // TODO: parse コラム contents (future-todo).
    if (entry.innerHTML.includes('《')) {
      return {
        headings: [],
        warnings: [{ code: ReasonCode.SKIPPED_COLUMN, message: `コラム '${text}' (orth ${orth})` }],
      };
    }
    return { headings: [{ term: text, reading: text }], warnings: [] };
  }

  const reading = readingBeforeBr(h3Children.slice(0, brIndex));
  const terms = termsAfterBr(h3Children.slice(brIndex + 1));
  return {
    headings: terms.map((term) => ({ term, reading })),
    warnings: [],
  };
}

/**
 * Reading-only `<h3>`: one text node, no space/nbsp.
 * Notably `・` remains as part of the word as it is often used for names.
 *
 * [CORPUS] あざとい : `<h3>あざとい</h3>`
 * [CORPUS] マルタン・デュ・ガール : `<h3>マルタン・デュ・ガール</h3>`
 */
function readingOnly(nodes: ChildNode[]): string {
  const node = mbo(nodes, ReasonCode.HEADING_UNEXPECTED);
  if (!isTextNode(node)) fail(ReasonCode.HEADING_UNEXPECTED, `Unexpected h3 child: ${node.nodeName}`);
  const raw = textOf(node, ReasonCode.HEADING_UNEXPECTED);
  if (raw.includes('\u00A0')) fail(ReasonCode.HEADING_UNEXPECTED, 'Unexpected nbsp in reading-only heading');
  if (raw.includes(' ')) fail(ReasonCode.HEADING_UNEXPECTED, 'Unexpected space in reading-only heading');
  return cbes(raw, ReasonCode.HEADING_UNEXPECTED);
}

/**
 * Reading before `<br>`: one text node ending in exactly one nbsp (stripped).
 *
 * [CORPUS] 合鴨 : `<h3>あいがも\u00A0<br>…</h3>`
 */
function readingBeforeBr(nodes: ChildNode[]): string {
  const node = mbo(nodes, ReasonCode.HEADING_UNEXPECTED);
  if (!isTextNode(node)) {
    fail(ReasonCode.HEADING_UNEXPECTED, `Unexpected h3 reading child: ${node.nodeName}`);
  }
  const raw = textOf(node, ReasonCode.HEADING_UNEXPECTED);
  if (!raw.endsWith('\u00A0')) {
    fail(ReasonCode.HEADING_UNEXPECTED, 'Reading before <br> must end with one nbsp');
  }
  const body = raw.slice(0, -1);
  if (body.includes('\u00A0')) fail(ReasonCode.HEADING_UNEXPECTED, 'Unexpected nbsp in reading before <br>');
  if (body.includes(' ')) fail(ReasonCode.HEADING_UNEXPECTED, 'Unexpected space in reading before <br>');
  return cbes(body, ReasonCode.HEADING_UNEXPECTED);
}

/**
 * Kanji term(s) after `<br>`: drop grade-mark `<sup>`, then split on `・`
 * (at most four terms).
 *
 * [CORPUS] 合鴨 : `<h3>…<br>合<sup>×</sup>鴨・<sup>▲</sup>間<sup>×</sup>鴨</h3>`
 * [CORPUS] 葦 : `<h3>…<br><sup>×</sup>葦・<sup>×</sup>芦・<sup>×</sup>蘆</h3>`
 */
function termsAfterBr(nodes: ChildNode[]): string[] {
  let term = '';
  for (const node of nodes) {
    if (isTextNode(node)) {
      term += textOf(node, ReasonCode.HEADING_UNEXPECTED);
      continue;
    }
    if (isSup(node)) {
      const mark = cbes(textOf(node, ReasonCode.HEADING_UNEXPECTED), ReasonCode.HEADING_UNEXPECTED);
      if (mark !== '×' && mark !== '▲') {
        fail(ReasonCode.HEADING_UNEXPECTED, `Unexpected <sup>: ${mark}`);
      }
      continue;
    }
    fail(ReasonCode.HEADING_UNEXPECTED, `Unexpected h3 term child: ${node.nodeName}`);
  }
  return mustStringList(cbes(term, ReasonCode.HEADING_UNEXPECTED).split('・'), ReasonCode.HEADING_UNEXPECTED, [1, 2, 3, 4]);
}
