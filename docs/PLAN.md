# spje3-dict-builder-v2 — Master plan

A fresh TypeScript repo that turns **SPJE3** Kindle HTML
(`input/PJE/PJE.html`) into a polished **Japanese → English Yomitan dictionary
zip** in jawikt's engineering style, green instead of orange, with **no
secondary dict server**. Built under a strict schema-first, maker/checker
regime.

Read order for any agent: `AGENTS.md` → this file (only your phase/unit) →
the docs your unit names.

Binding companions: `docs/CONSTITUTION.md` (rules), `docs/DECISIONS.md` (why),
`docs/STYLE.md` (look), `docs/ORCHESTRATION.md` (who does what, prompts),
`docs/ARCHITECTURE.md` (pipeline + model), `docs/future-todo/` (out of scope).

---

## 1. Product spec (v1)

| Item | Value |
|---|---|
| Dictionary title | `プログレッシブ和英中辞典 第3版` |
| Output | `out/dist/spje3-v2.<gitShortSha>.zip` + `out/dist/index.json` |
| `index.json` | `format: 3`, `revision: "spje3-v2.<sha>"`, `sequenced: true`, `sourceLanguage: "ja"`, `targetLanguage: "en"`, `author: "mwsmws22"`, `url` repo |
| Licence of code | MIT |
| Data | SPJE3 © Shogakukan; input/output local-only, never committed |
| Gold model | `src/model/dictTypes.ts` (verbatim v1 schema) |
| Content | headings (`term`/`reading`, `・` expansion), I/II senses, 1–5 meanings, plain definitions, examples (jp/en, styles/ruby/links) |
| Scope | same as v1: skip コラム entries, stop at appendix (アーガイル); appendix/コラム parsing in `docs/future-todo/` |
| Deinflection | local Jitendex ref-index `.cache/ref-index.json` (no server) |
| Not in v1 | コラム parsing, appendix (人名・地名), `Term` nesting from HTML (type exists), full cross-entry link resolution, pitch/POS inference |

### Scope filter

- Source = `input/PJE/PJE.html` Kindle HTML (`<mbp:frameset>`, split on `<hr>`).
- コラム headings (reading-only `<h3>` whose entry contains `《`) → skipped with
  `SKIPPED_COLUMN` warning (deliberate-skip).
- Appendix starts at `<h3>アーガイル</h3>` → parsing stops (counted, not a
  failure); documented in `docs/future-todo/`.
- Every parse error is a typed `ParseError(code)` → quarantined in
  `out/quarantine/<CODE>.jsonl`; never silently dropped.

---

## 2. Architecture (short)

```
input/PJE/PJE.html
  └─ src/source/load.ts (frameset → hr → chunks → filter/limit)
       └─ per chunk: replaceImageKanji → applyEntryRepairs → parseEntry
            ├─ src/parse/heading.ts → Heading[] (・ expansion, コラム skip)
            └─ src/parse/content.ts → Section[] (Sense/Meaning/Example)
       ParseError → out/quarantine/<CODE>.jsonl
  └─ Entry[] validated by src/model/entry.zod.ts (parent-free JSON view)
  └─ src/build/build.ts
       ├─ src/ref/jitendex.ts (.cache/ref-index.json, rules only)
       ├─ src/render/sc.ts (Entry → StructuredContent with data-sc-sp roles)
       ├─ src/render/styles.css (shipped green stylesheet)
       └─ Dictionary (vendor via @mwsmws22/yomitan-dict-common) → zip
```

Shared code lives in the pinned common repo
`github:mwsmws22/yomitan-dict-common#7aa41b4...`: vendored
`yomichan-dict-builder`, theme token generator, CSS/leak linters, corpus/verify
helpers.

### Repo layout

```
AGENTS.md                      binding rules
docs/                          PLAN, CONSTITUTION, DECISIONS, STYLE, ORCHESTRATION, ARCHITECTURE,
                               TYPES (generated), ESCALATIONS, DONE, units/, future-todo/,
                               reference/, style-board/, issues/, features/
kb/DATA-FINDINGS.md            observed SPJE3 facts (counts + samples)
budgets/<CODE>.json            per-code max counts (ratchet down only)
corpus/<slug>/                 active goldens: input.html, meta.json, expected.{entry.json,rows.json,render.html}
corpus/legacy/<slug>/          copied v1 corpus (reference-only; not active assertions)
resources/image-kanji-glossary.json  <img> glyph → kanji map
src/
  config.ts                    paths, profile constants, overrides, title
  model/dictTypes.ts           GOLD v1 domain schema (human-reviewed)
  model/entry.zod.ts           strict Zod mirror of the serialised tree
  model/serialize.ts           parent-free JSON serialisation contract
  model/errors.ts              ReasonCode enum + ParseError + quarantine/warning shapes
  model/rules.ts               rule registry (docs/TYPES.md)
  source/load.ts               HTML split/parse/quarantine entrypoint
  parse/*                      heading, content, example, ruby, anchor, repairs, imageKanji, bounds
  ref/jitendex.ts              local ref-index loader + rule lookup
  render/roles.ts | sc.ts | styles.css
  build/build.ts               pipeline + zip + buckets + stats
  corpus/pipeline.ts           live corpus seam (computeLive)
scripts/                       fetch, ensure-yomitan, ref-index, build, corpus, verify, lints, sample, report, status,
                               legacy-diff, coverage-strict, trace, docs-types, snapshot, validate
tests/                         node:test suites
input/  out/  .cache/  dist/   gitignored (input/SOURCES.json tracked)
```

### npm scripts (contract)

| script | does | output budget |
|---|---|---|
| `fetch` | verify local input files + Jitendex sha256 | ≤ 5 lines |
| `ensure-yomitan` | clone/pin Yomitan into `.cache/yomitan` | ≤ 3 lines |
| `ref:index` | build `.cache/ref-index.json` from Jitendex zip | 1 line |
| `typecheck` / `lint` | tsc / eslint + `guard:expected` + `guard:data` | errors only |
| `guard:expected` | fails non-`freeze(corpus):` commits touching `corpus/*/expected.*` | errors only |
| `guard:data` | fails tracked input/out/cache/zips or files > 2 MiB | errors only |
| `test` / `test:verbose` | tests (dot / spec reporter) | failures only |
| `corpus:add` | add active case `input.html` + `meta.json` (never expecteds) | 1 line |
| `corpus:diff` | live vs expected, per artifact | 1 line/slug |
| `corpus:freeze` | checker-only: write live over expected | 1 line/slug |
| `legacy:diff` | reference-only compare of parser vs copied v1 goldens | ≤ 40 lines |
| `coverage:strict` | every rule id cited by an active corpus case | errors only |
| `trace:check` | Art. 12 traceability (cases ↔ tickets ↔ regression) | errors only |
| `lint:css` | roles ↔ stylesheet bijection + contract | errors only |
| `lint:leak` | scan built zip rows for markup/URL leaks | ≤ 40 lines |
| `budget:check` | counts vs `budgets/<CODE>.json` | errors only |
| `sample` | print minimal real entry HTML / quarantine sample | ≤ 60 lines |
| `report` | rank buckets with 3 samples | ≤ 40 lines |
| `status` | budgets + build + corpus status | ≤ 40 lines |
| `validate` | Yomitan's dictionary-validate over a zip | as needed |
| `snapshot` | render SC JSON to normalized HTML via Yomitan | as needed |
| `visual` | static style-board render (optional) | as needed |
| `build` / `build:sample` | full / deterministic slice build | ≤ 25 lines |
| `verify` | all gates PASS/FAIL table (`--sample` for fast) | ≤ 40 lines |

---

## 3. The gold model

`src/model/dictTypes.ts` is copied verbatim from spje3 v1 (human-owned):
`Entry = Heading{term,reading} + Section[]`; `Section`/`Sense(numeral I|II)`/
`Meaning(index 1–5, parent?)`/`Term`/`Example(jp,en[])`/`Text{text,style?,link?,ruby?}`;
guards `isNumeral/isIndex/isSection`. In-memory `parent` pointers are dropped by
`src/model/serialize.ts` for JSON/goldens and validated by
`src/model/entry.zod.ts` (strict; unknown keys fail).

### Reason codes

Hard (quarantine): `HEADING_UNEXPECTED`, `CONTENT_UNEXPECTED`, `RUBY_UNEXPECTED`,
`ANCHOR_UNEXPECTED`, `EXAMPLE_UNEXPECTED`, `IMAGE_KANJI_UNKNOWN`, `NO_CONTENT`.
Soft (warning): `SKIPPED_COLUMN`, `NO_REF_READING`, `NO_REF_RULES`,
`MULTI_REF_RULES`. Non-error: `APPENDIX_STOP`.

---

## 4. Change order (every unit)

1. model/schema/reason codes (gold changes need human review)
2. KB/resource (e.g. image-kanji glossary)
3. parser/render/build code
4. corpus case(s) + tests
5. docs (`kb/DATA-FINDINGS.md`, `docs/TYPES.md` regenerate, `docs/DECISIONS.md`)

---

## 5. Definition of done

- `npm run typecheck && npm run lint && npm test && npm run build:sample` pass.
- Active corpus cases: 0 pending, 0 failing; `coverage:strict` PASS.
- Budgets present for every bucket and not exceeded; `trace:check` PASS.
- No tracked dictionary data (`guard:data` PASS).
- `docs/style-board/green.html` exists; style/lint contracts pass.
