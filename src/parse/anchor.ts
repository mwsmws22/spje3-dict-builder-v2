import { fail, ReasonCode } from '../model/errors.js';
import { isIndex, type Heading, type Text } from '../model/dictTypes.js';
import { attrsOf, childNodesOf, isBold, isTextNode, textOf } from './dom.js';
import { cbes, mbo } from './util.js';

/**
 * TO filepos markers (ignore) or FROM `#filepos…` → Heading.
 * Returns extra childNodes to skip (コラム wrapper `)`).
 */
export function parseAnchor(a: Element, out: Text[], nodes: ChildNode[], i: number): number {
  const attrs = mbo(attrsOf(a), ReasonCode.ANCHOR_UNEXPECTED);
  // TO links, empty <a> destination markers — ignore.
  // [CORPUS] 朝晩 : `<blockquote><a id="filepos274207" /><b>1</b>…`
  if (attrs.key === 'id' && attrs.value.startsWith('filepos')) {
    if (a.textContent === null) fail(ReasonCode.ANCHOR_UNEXPECTED, 'Empty marker has null text');
    if (a.children.length !== 0) fail(ReasonCode.ANCHOR_UNEXPECTED, 'Marker should have no children');
    return 0;
  }
  // FROM links: href="#filepos…" points at a TO id="filepos…".
  // [CORPUS] 合いの子 : `<a href="#filepos…"><b>こんけつじ</b>(<b>混血児</b>)</a>`
  if (attrs.key === 'href' && attrs.value.startsWith('#filepos')) {
    const link = parseHeadingFromLink(a);
    if (link === undefined) return dropColumnLinkWrapper(out, nodes, i);
    out.push({ text: cbes(textOf(a, ReasonCode.ANCHOR_UNEXPECTED), ReasonCode.ANCHOR_UNEXPECTED), link });
    return 0;
  }
  fail(ReasonCode.ANCHOR_UNEXPECTED, `Invalid link attr: ${attrs.key}=${attrs.value}`);
}

/** FROM-link `<a href="#filepos…">` → Heading. */
function parseHeadingFromLink(a: Element): Heading | undefined {
  // Bare links with just textContent (no element children).
  if (a.children.length === 0) {
    const t = cbes(textOf(a, ReasonCode.ANCHOR_UNEXPECTED), ReasonCode.ANCHOR_UNEXPECTED);
    // column refs are not headings
    // [CORPUS] コンピュータ : `<a>コラム</a>`
    if (t === 'コラム') return undefined;
    // no <b>: term === reading
    // [CORPUS] コンピュータ : `<a>コンピュータ恐怖症</a>`
    return { term: t, reading: t };
  }

  const children = childNodesOf(a);
  const first = children[0];
  if (!isBold(first)) fail(ReasonCode.ANCHOR_UNEXPECTED, 'Complex link first child must be <b>');
  const reading = cbes(textOf(first, ReasonCode.ANCHOR_UNEXPECTED), ReasonCode.ANCHOR_UNEXPECTED);
  // one <b>: reading-only
  // [CORPUS] あざとい : `<b>あくどい</b>`
  if (children.length === 1) return { term: reading, reading };

  // <b>reading</b>(<b>term</b>) then optional I/II / 1–5
  // [CORPUS] アーチェリー : `<b>ようきゅう</b>(<b>洋弓</b>)`
  const open = children[1];
  if (!isTextNode(open) || textOf(open, ReasonCode.ANCHOR_UNEXPECTED) !== '(') {
    fail(ReasonCode.ANCHOR_UNEXPECTED, `Expected '(' after reading, found: ${openText(open)}`);
  }
  const termNode = children[2];
  if (!isBold(termNode)) fail(ReasonCode.ANCHOR_UNEXPECTED, "Expected <b>term</b> after '('");
  const term = cbes(textOf(termNode, ReasonCode.ANCHOR_UNEXPECTED), ReasonCode.ANCHOR_UNEXPECTED);
  const close = children[3];
  if (!isTextNode(close)) fail(ReasonCode.ANCHOR_UNEXPECTED, "Expected ')' after term");
  const closeText = textOf(close, ReasonCode.ANCHOR_UNEXPECTED);
  if (!closeText.startsWith(')')) {
    fail(ReasonCode.ANCHOR_UNEXPECTED, `Expected ')' after term, found: ${closeText}`);
  }
  assertLinkSenseSuffix(closeText.slice(1), children.slice(4));
  return { term, reading };
}

function openText(node: ChildNode | undefined): string {
  return node === undefined ? '<missing>' : (node.textContent ?? '<null>');
}

/** After `)`, only I/II and/or a 1–5 index (text or `<b>`). */
function assertLinkSenseSuffix(afterParen: string, rest: ChildNode[]): void {
  let s = afterParen;
  if (s.startsWith('II')) s = s.slice(2);
  else if (s.startsWith('I')) s = s.slice(1);
  s = s.trimStart();

  if (rest.length === 0) {
    if (s === '') return;
    if (isIndex(s)) return;
    fail(ReasonCode.ANCHOR_UNEXPECTED, `Unexpected link suffix "${afterParen}"`);
  }

  if (s !== '') fail(ReasonCode.ANCHOR_UNEXPECTED, `Unexpected text after sense suffix "${s}"`);
  if (rest.length !== 1) fail(ReasonCode.ANCHOR_UNEXPECTED, 'Unexpected extra nodes in link');
  const indexNode = rest[0];
  if (!isBold(indexNode)) fail(ReasonCode.ANCHOR_UNEXPECTED, 'Link sense index must be <b>');
  const n = cbes(textOf(indexNode, ReasonCode.ANCHOR_UNEXPECTED), ReasonCode.ANCHOR_UNEXPECTED);
  if (!isIndex(n)) fail(ReasonCode.ANCHOR_UNEXPECTED, `Link sense <b> is not 1–5: ${n}`);
}

/**
 * Drop wrapping `(⇒…)` around a コラム FROM-link.
 * Previous node drops `(⇒`, next node which should be `)` is skipped.
 */
function dropColumnLinkWrapper(out: Text[], nodes: ChildNode[], i: number): number {
  // [CORPUS] コンピュータ : `a computer (⇒<a>コラム</a>)`
  const prev = out[out.length - 1];
  if (prev === undefined || !prev.text.endsWith('(⇒')) {
    fail(ReasonCode.ANCHOR_UNEXPECTED, 'コラム link must be wrapped in (⇒…)');
  }
  const next = nodes[i + 1];
  if (!isTextNode(next) || textOf(next, ReasonCode.ANCHOR_UNEXPECTED) !== ')') {
    fail(ReasonCode.ANCHOR_UNEXPECTED, 'コラム link missing closing )');
  }
  prev.text = prev.text.slice(0, -'(⇒'.length).trimEnd();
  if (prev.text === '') fail(ReasonCode.ANCHOR_UNEXPECTED, 'Column links should have previous text');
  return 1;
}
