# MORNING-REPORT — spje3-dict-builder-v2 bootstrap

- Goal: fresh jawikt-style SPJE3 builder + shared common repo, green theme, no
  dict server, full regime, data never committed.
- Common repo: `mwsmws22/yomitan-dict-common` (pinned `7aa41b4`).
- New repo: `spje3-dict-builder-v2` — gold v1 `dictTypes.ts`, strict parser
  with quarantine codes, green `sp` renderer, local ref-index, active corpus
  + legacy reference corpus, budgets, docs, tests.
- Full build baseline: 51,452 chunks; stop at appendix after 48,421; 48,047
  entries/rows; quarantine 1,522 (RUBY 798 / CONTENT 343 / EXAMPLE 251 /
  ANCHOR 130); warnings 43,427 (NO_REF_RULES 40,219 / NO_REF_READING 3,178 /
  SKIPPED_COLUMN 28 / MULTI_REF_RULES 2).
- Legacy corpus: 23 copied; 18 identical, 5 improved (deep examples kept,
  nested sections promoted, uniform trim).
- Open future work: appendix parse (F1), コラム parse (F2), Term extraction
  (F3), filepos link resolution (F4), `<idx:infl>` heuristics (F5).
- Human next: eyeball `docs/style-board/green.html`, review legacy diffs one
  by one, optionally burn down quarantine buckets while lowering budgets.
