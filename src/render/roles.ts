/**
 * Render roles — the closed `data-sc-sp` contract (Constitution Art. 9,
 * STYLE.md §0/§2). `sc.ts` emits these role strings as the `sp` data key of a
 * structured-content element; Yomitan turns `data: { sp: 'meaning' }` into
 * `data-sc-sp="meaning"`. `styles.css` targets exactly these roles and the
 * shared `lintCss` enforces the bijection.
 */
export const ROLE_VALUES = [
  'entry',
  'blocks',
  'sense',
  'sense-head',
  'numeral',
  'sense-body',
  'meaning',
  'meaning-head',
  'index',
  'definition',
  'meaning-body',
  'examples',
  'example',
  'ex-jp',
  'ex-en',
  'terms',
  'term',
  'term-jp',
  'term-en',
  'hl',
  'emph',
] as const;

export type Role = (typeof ROLE_VALUES)[number];

/** No modifier values in v1; kept so the shared CSS lint contract is uniform. */
export const KIND_VALUES = [] as const;
