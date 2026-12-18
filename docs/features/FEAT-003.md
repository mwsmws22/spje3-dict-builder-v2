# FEAT-003 — Preserve inline ruby in example JP

- Status: done
- Requested: 2026-12-18 (human verdict B in RUBY_UNEXPECTED fix)

## Request
Keep inline furigana in example JP sentences instead of dropping it or
quarantining the entry. Chosen direction B: widen `Example.jp` from `Text` to
`Text[]` so inline ruby runs render as `<ruby>`.

## Wanted behaviour
- `Example.jp` carries `Text[]` runs, preserving ruby/style/link per run.
- Plain examples (no ruby) still collapse to a single Text run as before.
- Renderer emits inline `<ruby>/<rt>` in `ex-jp`; styled ruby is wrapped in the
  style span (`hl`/`emph`) and links wrap the styled/ruby content.
- Zod mirror, serialisation, tests, corpus goldens and docs follow D-014.

## Acceptance
- [x] Gold `dictTypes.ts`, Zod `ExampleSchema`, parser `buildJp`, renderer
      `renderText`.
- [x] New corpus cases + tests; corpus goldens refrozen; budgets updated;
      full verify PASS.

## Build
- Implementation: model/schema -> parser -> renderer -> tests -> corpus freeze -> docs.
- General rule: any `Example` with inline ruby stores `jp` as `Text[]` runs;
  plain examples store `[collapsed Text]`; renderer renders `Text[]` for both
  `ex-jp` and `ex-en`; styled ruby renders style span around `<ruby>`; links
  wrap content without `data`.
- Regression: `corpus/ruby-rest-space`, `corpus/ruby-bold-example`, `corpus/ruby-example-multi`; `tests/parse.test.ts` "preserves bold ruby on subentry headwords and multiple example rubies"; `tests/render.test.ts` "renders styled ruby and example ruby runs"; `tests/model.test.ts` "omits cyclic parent pointers".
- Docs updated: D-014, reference/dict-types, ARCHITECTURE, STYLE, TYPES.
