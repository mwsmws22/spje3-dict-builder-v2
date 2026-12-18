/**
 * Strict DOM helpers for the SPJE3 parser (Constitution Art. 1).
 * Every helper either narrows to the exact tag or fails through the caller's
 * reason code; nothing relies on non-null assertions or `any`.
 */

import { fail, type ReasonCode } from '../model/errors.js';

export interface ElementAttr {
  key: string;
  value: string;
}

export function elementsOf(collection: HTMLCollection): Element[] {
  return Array.from(collection);
}

export function elementsByTag(root: Element, tag: string): Element[] {
  return Array.from(root.getElementsByTagName(tag));
}

export function childNodesOf(node: Node): ChildNode[] {
  return Array.from(node.childNodes);
}

export function childElementsOf(node: Element): Element[] {
  return Array.from(node.children);
}

export function isElementNode(node: ChildNode | null | undefined): node is Element {
  return node != null && node.nodeType === 1;
}

export function isTextNode(node: ChildNode | null | undefined): node is Text {
  return node != null && node.nodeType === 3;
}

function isTag<T extends string>(
  node: ChildNode | null | undefined,
  tag: T,
): node is Element & { tagName: T } {
  return isElementNode(node) && node.tagName === tag;
}

function isLeafTag<T extends string>(
  node: ChildNode | null | undefined,
  tag: T,
): node is Element & { tagName: T } {
  return isTag(node, tag) && node.children.length === 0;
}

export function isBold(node: ChildNode | null | undefined): node is Element & { tagName: 'B' } {
  return isLeafTag(node, 'B');
}

export function isItalic(
  node: ChildNode | null | undefined,
): node is Element & { tagName: 'I' } {
  return isLeafTag(node, 'I');
}

export function isSup(node: ChildNode | null | undefined): node is Element & { tagName: 'SUP' } {
  return isLeafTag(node, 'SUP');
}

export function isBr(node: ChildNode | null | undefined): node is Element & { tagName: 'BR' } {
  return isTag(node, 'BR');
}

export function isSpan(node: ChildNode | null | undefined): node is Element & { tagName: 'SPAN' } {
  return isTag(node, 'SPAN');
}

export function isFont(node: ChildNode | null | undefined): node is Element & { tagName: 'FONT' } {
  return isTag(node, 'FONT');
}

export function isAnchor(
  node: ChildNode | null | undefined,
): node is Element & { tagName: 'A' } {
  return isTag(node, 'A');
}

export function isBlockquote(
  node: ChildNode | null | undefined,
): node is Element & { tagName: 'BLOCKQUOTE' } {
  return isTag(node, 'BLOCKQUOTE');
}

export function attrsOf(element: Element): ElementAttr[] {
  return Array.from(element.attributes).map((attr) => ({
    key: attr.name,
    value: attr.value,
  }));
}

/** `node.textContent` with an explicit failure instead of a silent fallback. */
export function textOf(node: Node, code: Parameters<typeof throwDom>[0]): string {
  const text = node.textContent;
  if (text === null) throwDom(code, `missing textContent on ${node.nodeName}`);
  return text;
}

/** Owned document of an element; jsdom always provides one. */
export function documentOf(node: Node, code: Parameters<typeof throwDom>[0]): Document {
  const doc = node.ownerDocument;
  if (doc === null) throwDom(code, `missing ownerDocument on ${node.nodeName}`);
  return doc;
}

function throwDom(code: ReasonCode, message: string): never {
  fail(code, message);
}
