# ORCHESTRATION — who does what, and how cheaply

Adapted from jawikt's regime.

## Roles and models

| Role | Lifetime | Does |
|---|---|---|
| Coordinator | one long pi session | reads `status`, writes unit briefs, spawns makers/checkers, merges, runs `verify` on main in a background task, writes MORNING-REPORT. **Never edits src/.** |
| Foundation maker | one session per unit | schema/model/parser/render foundations |
| Maker | one session per unit | ordinary features, fixes, burn-down units |
| Checker | one session per unit review | rubric review, `corpus:freeze`, APPROVE/REJECT |

For cheap-model units the checker is a different model (independent eyes) or a
fresh session that never saw the maker's reasoning, plus the mechanical gates
(`guard:expected`, `guard:data`, budgets, lints, coverage, trace).

## Unit lifecycle

```
brief written ─► maker (branch unit/<ID>) ─► checker ─► APPROVE ─► coordinator merges to main ─► verify on main
                      ▲                         │
                      └── REJECT (≤2 retries, continue the SAME maker session with the reject list)
                                                └── 3rd failure ─► docs/ESCALATIONS.md, unit parked
```

## Git

- `main` is always green (`verify` PASS) except transiently during a merge.
- Each unit works on branch `unit/<ID>`; commits are small and conventional.
- The checker's freeze is a separate commit titled `freeze(corpus): …`.
- **Dictionary data is never committed**: `input/`, `out/`, `.cache/`, `dist/`,
  `*.zip` are gitignored; `guard:data` fails lint when a tracked file violates
  this.

## Concurrency and file ownership

- Schema/model gold locks (exclusive, one unit at a time):
  `src/model/dictTypes.ts` (human review), `src/model/entry.zod.ts`,
  `src/model/errors.ts`, `src/model/rules.ts`, `src/render/roles.ts`,
  `src/render/styles.css`.
- Max 3 makers + 2 checkers in flight. Two in-flight units may not share an
  owner file (except `corpus/*/meta.json` additions and one-file budgets).
- Budgets live one-file-per-code in `budgets/<CODE>.json`; raising requires a
  DECISIONS entry (Art. 7).

## Token-burn rules

1. Never read `input/PJE/PJE.html`, `out/**`, `.cache/**` or zips directly.
   Use `npm run sample -- --orth W`, `report`, `status`.
2. Use the npm scripts; outputs are budgeted.
3. Read only the files your brief lists, plus AGENTS.md.
4. Makers run `build:sample`, not the full `build`.
5. Tests with the dot reporter; rerun only failing files while iterating.
6. Final message ≤ 15 lines: what changed, cases added, bucket delta, doubts.
7. Checkers start from `git diff --stat main...unit/<ID>` and `corpus:diff`.

---

## Templates

### Unit brief (`docs/units/<ID>.md`, ≤ 40 lines)

```
# <ID> — <short title>
Phase: Pn  Model: <model>  Branch: unit/<ID>
Goal: <one sentence>
Owner files: <paths>        Read first: AGENTS.md, <≤4 more paths>
Inputs: <bucket code + count + 5 sample words from `npm run report`>
Acceptance:
- <observable acceptance criterion>
- general rule (no word/record special cases) + class-size scan
- regression guard: corpus case(s) + meta `covers` / ticket ref
Out of scope: <explicit>
Done message: ≤15 lines (changes, cases, bucket before→after, doubts)
```

### Maker prompt

```
You are a MAKER on ~/git/spje3-dict-builder-v2, branch unit/<ID>.
Read AGENTS.md, then docs/units/<ID>.md, then only the files it lists.
Follow docs/CONSTITUTION.md Art. 5 order. Never edit corpus/*/expected.* files.
Never raise a budget. Never commit input/out/cache/zips. Iterate with
`npm run build:sample`, `npm run typecheck`, targeted tests. When done:
`npm run typecheck && npm run lint && npm test && npm run build:sample` must pass.
Every fix must be a general rule (Art. 11); fill corpus meta `covers` + ticket
ref and name the regression guard (Art. 12). Commit, push branch, reply ≤15 lines.
You have no network/web tools — do not call web_fetch, fetch_content, web_search,
or any web tool; use only the repo, its npm scripts, and the facts in your brief.
```

### Checker prompt

```
You are the CHECKER for unit/<ID>. Read AGENTS.md, docs/CONSTITUTION.md,
docs/units/<ID>.md, and the maker's diff (`git diff --stat main...unit/<ID>`).
Verify: gold model untouched (or human-approved); no casts/any/!; no silent
fallbacks; general rule only; corpus case(s) real + meta covers/ticket; budgets
not raised; guard:data clean; tests/lints pass. Run `npm run corpus:diff`.
If the Diff is correct, commit `freeze(corpus): <slugs> — <reason>` and APPROVE.
Otherwise REJECT with a numbered list of concrete defects (≤ 10 lines).
You have no network/web tools — do not call any web tool.
```
