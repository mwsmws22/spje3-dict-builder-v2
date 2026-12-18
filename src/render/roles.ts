/**
 * Render roles — the closed `data-sc-sp` contract (Constitution Art. 9,
 * STYLE.md §0/§2). `sc.ts` emits these role strings as the `sp` data key of a
 * structured-content element; Yomitan turns `data: { sp: 'meaning' }` into
 * `data-sc-sp="meaning"`. `styles.css` targets exactly these roles and
 * `lint:css` enforces the bijection.
 */
export const ROLE_VALUES = [
  'entry',
  'sections',
  'section',
  'section-head',
  'numeral',
  'index',
  'definition',
  'meanings',
  'meaning',
  'terms',
  'term',
  'term-jp',
  'term-en',
  'examples',
  'example',
  'ex-jp',
  'ex-en',
  'hl',
  'emph',
] as const;

export type Role = (typeof ROLE_VALUES)[number];

/** No modifier values in v1; kept so the shared CSS lint contract is uniform. */
export const KIND_VALUES = [] as const;
