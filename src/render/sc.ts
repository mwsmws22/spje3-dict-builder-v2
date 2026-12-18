/**
 * SPJE3 domain tree (`dictTypes`) → Yomitan structured content.
 * Styling is entirely in `src/render/styles.css` via `data-sc-sp` roles; this
 * module never emits inline `style` (Constitution Art. 9, STYLE.md §0).
 */
import type { StructuredContentNode } from '@mwsmws22/yomitan-dict-common';
import type {
  Entry,
  Example,
  Meaning,
  Section,
  Sense,
  Term,
  Text,
} from '../model/dictTypes.js';
import type { Role } from './roles.js';

function data(r: Role): Record<string, string> {
  return { sp: r };
}

function div(r: Role, content: StructuredContentNode): StructuredContentNode {
  return { tag: 'div', data: data(r), content };
}

function span(r: Role, content: StructuredContentNode): StructuredContentNode {
  return { tag: 'span', data: data(r), content };
}

function ol(r: Role, content: StructuredContentNode): StructuredContentNode {
  return { tag: 'ol', data: data(r), content };
}

function ul(r: Role, content: StructuredContentNode): StructuredContentNode {
  return { tag: 'ul', data: data(r), content };
}

function li(r: Role, content: StructuredContentNode): StructuredContentNode {
  return { tag: 'li', data: data(r), content };
}

/** Yomitan internal search link. `a` never carries `data` (schema forbids it). */
function yomitanQueryHref(term: string): string {
  return `?query=${encodeURIComponent(term)}&wildcards=off`;
}

function renderText(t: Text): StructuredContentNode {
  if (t.link !== undefined) {
    return {
      tag: 'a',
      href: yomitanQueryHref(t.link.term),
      content: t.text,
    };
  }
  if (t.ruby !== undefined) {
    return {
      tag: 'ruby',
      content: [t.text, { tag: 'rt', content: t.ruby }],
    };
  }
  if (t.style === 'bold') return span('hl', t.text);
  if (t.style === 'italic') return span('emph', t.text);
  return t.text;
}

function renderTexts(texts: readonly Text[]): StructuredContentNode[] {
  return texts.map(renderText);
}

function renderDefinition(definition: readonly Text[] | undefined): StructuredContentNode | null {
  if (definition === undefined) return null;
  return div('definition', renderTexts(definition));
}

function renderExample(example: Example): StructuredContentNode {
  const parts: StructuredContentNode[] = [div('ex-jp', renderTexts([example.jp]))];
  if (example.en.length > 0) parts.push(div('ex-en', renderTexts(example.en)));
  return li('example', parts);
}

function isMeaningNode(node: Meaning | Example | Term): node is Meaning {
  return !('jp' in node);
}

function isExampleNode(node: Meaning | Example | Term): node is Example {
  return 'jp' in node && !('contents' in node);
}

function isTermNode(node: Meaning | Example | Term): node is Term {
  return 'jp' in node && 'contents' in node;
}

function renderMeaningBody(meaning: Meaning): StructuredContentNode[] {
  const parts: StructuredContentNode[] = [];
  if (meaning.index !== undefined) parts.push(span('index', String(meaning.index)));
  const definition = renderDefinition(meaning.definition);
  if (definition !== null) parts.push(definition);
  parts.push(...renderMixedContents(meaning.contents));
  return parts;
}

function renderTerm(term: Term): StructuredContentNode {
  const parts: StructuredContentNode[] = [span('term-jp', renderTexts([term.jp]))];
  if (term.en !== undefined && term.en.length > 0) {
    parts.push(span('term-en', renderTexts(term.en)));
  }
  if (term.contents !== null) parts.push(...renderMixedContents(term.contents));
  return li('term', parts);
}

/**
 * Render a mixed contents list, grouping contiguous Meanings / Terms /
 * Examples into their semantic lists while preserving document order.
 */
function renderMixedContents(
  contents: readonly (Meaning | Example | Term)[],
): StructuredContentNode[] {
  const out: StructuredContentNode[] = [];
  let meanings: Meaning[] = [];
  let terms: Term[] = [];
  let examples: Example[] = [];

  const flushMeanings = (): void => {
    if (meanings.length === 0) return;
    out.push(ol('meanings', meanings.map((m) => li('meaning', renderMeaningBody(m)))));
    meanings = [];
  };
  const flushTerms = (): void => {
    if (terms.length === 0) return;
    out.push(ul('terms', terms.map(renderTerm)));
    terms = [];
  };
  const flushExamples = (): void => {
    if (examples.length === 0) return;
    out.push(ul('examples', examples.map(renderExample)));
    examples = [];
  };
  const flushAll = (): void => {
    flushMeanings();
    flushTerms();
    flushExamples();
  };

  for (const node of contents) {
    if (isMeaningNode(node)) {
      flushTerms();
      flushExamples();
      meanings.push(node);
    } else if (isTermNode(node)) {
      flushMeanings();
      flushExamples();
      terms.push(node);
    } else if (isExampleNode(node)) {
      flushMeanings();
      flushTerms();
      examples.push(node);
    } else {
      throw new Error(`Unknown SPJE3 content node: ${JSON.stringify(node)}`);
    }
  }
  flushAll();
  return out;
}

function isSenseSection(section: Section): section is Sense {
  return 'numeral' in section;
}

function isMeaningSection(section: Section): section is Meaning {
  return 'contents' in section;
}

function renderSection(section: Section): StructuredContentNode {
  const parts: StructuredContentNode[] = [];
  let contents: readonly (Meaning | Example | Term)[] = [];

  if (isSenseSection(section)) {
    parts.push(div('section-head', span('numeral', section.numeral)));
    if (section.contents.length > 0) contents = section.contents;
  } else if (isMeaningSection(section)) {
    if (section.index !== undefined) {
      parts.push(div('section-head', span('index', String(section.index))));
    }
    if (section.contents.length > 0) contents = section.contents;
  }

  const definition = renderDefinition(section.definition);
  if (definition !== null) parts.push(definition);

  if (contents.length > 0) parts.push(...renderMixedContents(contents));
  return div('section', parts);
}

/** Entry → top-level structured-content node. */
export function entryToStructuredContent(entry: Entry): StructuredContentNode {
  return div(
    'entry',
    div('sections', entry.contents.map(renderSection)),
  );
}
