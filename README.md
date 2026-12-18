# spje3-dict-builder-v2

A fresh, jawikt-style [Yomitan](https://github.com/yomitan/yomitan) dictionary
builder for the **Shogakukan Progressive Japanese-English Dictionary, 3rd
edition (SPJE3 / PJE)** Kindle HTML. Japanese → English (`ja → en`), compact
green-accented look, strict typed parser, local corpus goldens, and **no
secondary dict server**.

Dictionary title: **プログレッシブ和英中辞典 第3版**

![Style board (green theme, static reference)](docs/style-board/green.html)

## What differs from spje3 v1

- **No Express dict server / axios Client.** Deinflection rules come from a
  local in-process Jitendex ref-index (`npm run ref:index`,
  `.cache/ref-index.json`) like jawikt.
- **Fresh strict parser** built on the v1 gold `dictTypes.ts` schema, with
  per-entry quarantine reason codes + ratcheting budgets instead of fatal
  throws; nested sections/examples are preserved instead of dropped.
- **CSS role styling** (green `#1f8a4c`, `data-sc-sp` roles) instead of inline
  styles.
- **jawikt regime**: corpus goldens, freeze/checker guard, budgets,
  issues/features, verify gates, style/lint contracts.
- **v1 corpus kept** under `corpus/legacy/` for one-by-one human review
  (`npm run legacy:diff`); active goldens live in `corpus/<slug>/`.
- Shared toolkit lives in
  [`mwsmws22/yomitan-dict-common`](https://github.com/mwsmws22/yomitan-dict-common)
  (pinned git dependency).

## Data is never committed

SPJE3 is copyrighted Shogakukan data. `input/*` (except `input/SOURCES.json`),
`out/`, `.cache/`, `dist/` and all `*.zip` are gitignored and checked by
`npm run guard:data`. Copy `PJE.html` + `PJE-intro.html` and the Jitendex
reference zip locally into `input/` yourself; never push them or built zips.

## Install in Yomitan

1. Build or obtain the dictionary zip: `out/dist/spje3-v2.<sha>.zip`
   (`out/dist/index.json` is written beside it).
2. Yomitan settings → **Dictionaries** → **Import Dictionary** and select the zip.

## Build

Requirements: Node.js 22+ and npm.

```sh
npm install
npm run fetch            # verify local input files + Jitendex sha256
npm run ensure-yomitan   # clone pinned Yomitan for snapshot/validate gates
npm run ref:index        # build .cache/ref-index.json (no server)
npm run build            # full PJE.html (stops at appendix)
npm run build:sample     # deterministic 2000-entry slice
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run verify -- --sample`.

## Licence

- Code: MIT (see `LICENSE`).
- Dictionary data: derived from SPJE3 (© Shogakukan); kept local, not
  redistributed by this repository. Use only for personal dictionary builds.
