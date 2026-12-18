# FEAT-001 — Fresh v2 parser, green render and regime bootstrap

- Status: done
- Requested: 2026-12-17 (human)
- Source: planning Q&A in pi session (fresh jawikt-style SPJE3 repo, green theme, shared common repo, no server, whole regime, legacy corpus kept)

## Request
Create a fresh repo in jawikt's style that parses SPJE3 instead of Wiktionary,
green instead of orange, sharing common code via a common repo, adhering
closely to spje3's gold `dictTypes.ts`, with the secondary server removed, the
same scope (skip コラム, stop before appendix), the old corpus kept for later
review, the full jawikt agent regime, and dictionary data never committed.

## Wanted behaviour
- `npm run build` / `build:sample` produce a green Yomitan zip from PJE.html.
- Parsing uses the v1 gold types with typed quarantine reasons and budgets.
- Deinflection rules come from a local Jitendex ref-index (no server).
- Corpus, budgets, lints, verify gates and docs follow the jawikt regime.

## Acceptance
- [x] `yomitan-dict-common` exists, built/tested, pinned in package.json.
- [x] Gold `src/model/dictTypes.ts` copied verbatim + parent-free serialise + strict Zod.
- [x] Strict parser with reason codes, budgets, recursive content, repairs, image kanji.
- [x] Green `data-sc-sp` renderer + CSS, CSS/leak lint, style board.
- [x] Active corpus cases cover every rule; legacy corpus kept reference-only.
- [x] Full jawikt docs/scripts/tests/budgets; verify PASS.
- [x] Data never committed (`guard:data`, gitignore).

## Build (builder fills in)
- Implementation (Constitution Art. 5 order): model gold copied -> parser/render/build -> corpus cases -> docs; deinflection via local ref-index; no server.
- General rule (rule + data class + class size): heading/sense/meaning/example/text rules general over HTML shapes; class sizes measured by full build (`out/stats.json`, `kb/DATA-FINDINGS.md`); single documented exception D-003 (かくしん repair).
- Regression (existing frozen corpus case(s) and/or test file + test; case meta `covers` + `features` filled): corpus cases `heading-reading-computer`, `heading-multi-aigamo`, `sense-ai-no-ko`, `ruby-aikata`, `image-aun`, `deinflect-oou`, `repair-kakushin`, `promote-korikatamaru`, `column-ie`, `appendix-argyle`; tests `tests/parse.test.ts` ("parses I/II senses, numbered meanings and examples"), `tests/render.test.ts` ("emits data-sc-sp roles and no inline styles"), `tests/build.test.ts` ("builds an 8-tuple row with empty tags and SC definition").
- Docs updated: PLAN, CONSTITUTION, STYLE, ARCHITECTURE, ORCHESTRATION, DECISIONS, TYPES, kb/DATA-FINDINGS, future-todo.
- Branch/commit: main bootstrap.
