/**
 * SPJE3 domain tree (`dictTypes`) → Yomitan structured content.
 *
 * Hierarchy-first layout (STYLE.md §2): one article card holds the whole entry;
 * I/II senses are header strips with a hairline; 1–5 meanings are nested
 * badges; examples hang under their meaning/sense as JP then EN lines.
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
  let node: StructuredContentNode =
    t.ruby !== undefined
      ? {
          tag: 'ruby',
          content: [t.text, { tag: 'rt', content: t.ruby }],
        }
      : t.text;
  if (t.style === 'bold') node = span('hl', node);
  else if (t.style === 'italic') node = span('emph', node);
  if (t.link !== undefined) {
    node = {
      tag: 'a',
      href: yomitanQueryHref(t.link.term),
      content: node,
    };
  }
  return node;
}

function renderTexts(texts: readonly Text[]): StructuredContentNode[] {
  return texts.map(renderText);
}

function renderDefinition(definition: readonly Text[] | undefined): StructuredContentNode | null {
  if (definition === undefined || definition.length === 0) return null;
  return div('definition', renderTexts(definition));
}

function renderExample(example: Example): StructuredContentNode {
  const parts: StructuredContentNode[] = [div('ex-jp', renderTexts(example.jp))];
  if (example.en.length > 0) parts.push(div('ex-en', renderTexts(example.en)));
  return li('example', parts);
}

function renderExamples(examples: readonly Example[]): StructuredContentNode {
  return ol(
    'examples',
    examples.map(renderExample),
  );
}

function renderTerms(terms: readonly Term[]): StructuredContentNode {
  return ul(
    'terms',
    terms.map((term) => {
      const parts: StructuredContentNode[] = [span('term-jp', renderTexts([term.jp]))];
      if (term.en !== undefined && term.en.length > 0) {
        parts.push(span('term-en', renderTexts(term.en)));
      }
      if (term.contents !== null) parts.push(...renderMixedContents(term.contents));
      return li('term', parts);
    }),
  );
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

/** Render one numbered/plain meaning row. Indexed meanings indent their body. */
function renderMeaning(meaning: Meaning): StructuredContentNode {
  const parts: StructuredContentNode[] = [];
  const head: StructuredContentNode[] = [];
  if (meaning.index !== undefined) head.push(span('index', String(meaning.index)));
  const definition = renderDefinition(meaning.definition);
  if (definition !== null) head.push(definition);
  if (head.length > 0) parts.push(div('meaning-head', head));

  if (meaning.contents.length > 0) {
    const inner = renderMixedContents(meaning.contents);
    if (meaning.index !== undefined) {
      parts.push(div('meaning-body', inner));
    } else {
      parts.push(...inner);
    }
  }
  return div('meaning', parts);
}

/**
 * Render a mixed contents list, preserving document order and grouping
 * contiguous examples / terms into their semantic lists.
 */
function renderMixedContents(
  contents: readonly (Meaning | Example | Term)[],
): StructuredContentNode[] {
  const out: StructuredContentNode[] = [];
  let examples: Example[] = [];
  let terms: Term[] = [];

  const flushExamples = (): void => {
    if (examples.length === 0) return;
    out.push(renderExamples(examples));
    examples = [];
  };
  const flushTerms = (): void => {
    if (terms.length === 0) return;
    out.push(renderTerms(terms));
    terms = [];
  };

  for (const node of contents) {
    if (isMeaningNode(node)) {
      flushExamples();
      flushTerms();
      out.push(renderMeaning(node));
    } else if (isTermNode(node)) {
      flushExamples();
      terms.push(node);
    } else if (isExampleNode(node)) {
      flushTerms();
      examples.push(node);
    } else {
      throw new Error(`Unknown SPJE3 content node: ${JSON.stringify(node)}`);
    }
  }
  flushExamples();
  flushTerms();
  return out;
}

function renderSense(sense: Sense): StructuredContentNode {
  const head: StructuredContentNode[] = [span('numeral', sense.numeral)];
  const definition = renderDefinition(sense.definition);
  if (definition !== null) head.push(definition);

  const parts: StructuredContentNode[] = [div('sense-head', head)];
  if (sense.contents.length > 0) {
    parts.push(div('sense-body', renderMixedContents(sense.contents)));
  }
  return div('sense', parts);
}

function isSenseSection(section: Section): section is Sense {
  return 'numeral' in section;
}

function isMeaningSection(section: Section): section is Meaning {
  return 'contents' in section;
}

function renderSection(section: Section): StructuredContentNode {
  if (isSenseSection(section)) return renderSense(section);
  if (isMeaningSection(section)) return renderMeaning(section);
  const definition = renderDefinition(section.definition);
  const parts: StructuredContentNode[] = definition === null ? [] : [definition];
  return div('meaning', parts);
}

/** Entry → top-level structured-content node. */
export function entryToStructuredContent(entry: Entry): StructuredContentNode {
  return div(
    'entry',
    div('blocks', entry.contents.map(renderSection)),
  );
}
