# Constitution

Binding for humans and agents. Amend only through a human decision in
`docs/DECISIONS.md`. Adapted from jawikt's constitution for the SPJE3 HTML
input: one entry per `<idx:entry>` chunk, failures are per entry and budgeted.

## Art. 1 — Hard typing
Everything from raw HTML chunk to structured content is typed. No `any`, no
`as unknown as`, no non-null `!`. Unexpected values fail through a closed
`ReasonCode` (`ParseError`), never runtime guesswork.

## Art. 2 — Two golds
- `src/model/dictTypes.ts` is the gold **domain model** copied verbatim from
  spje3 v1. Editing it needs human review. `src/model/entry.zod.ts` mirrors the
  serialised (parent-free) tree strictly; unknown keys/enum values fail.
- `src/source/load.ts` + `src/parse/*` are the single HTML → `dictTypes`
  translator. No second parser or parallel shape in render/build/tests.

## Art. 3 — Every rule has a real example
Each rule id in `src/model/rules.ts` and each reason code is backed by ≥1
active corpus case built from a real SPJE3 entry (`corpus/<slug>/input.html`,
minimised but never invented). `coverage:strict` enforces the rule side.

## Art. 4 — Every bit has a regression test
Corpus goldens (entry JSON, term rows, rendered HTML) run on every change. A
failing test means not done. Never weaken an assertion or widen a type to make
a test pass.

## Art. 5 — Change order
1. model/schema/reason codes (if the model was wrong)
2. KB/resource (e.g. `resources/image-kanji-glossary.json`)
3. parser / render / build code
4. corpus case(s) + tests
5. docs: `kb/DATA-FINDINGS.md` (facts), `docs/TYPES.md` (regenerate),
   `docs/DECISIONS.md` (if a policy changed)

Never ship 3 without 4. Never ship 1 without 3+4.

## Art. 6 — Boundaries break loudly, then the knowledge base learns
When an entry violates the parser boundary it is quarantined with a typed
reason code (or warned with a soft code). The fix is to **learn**: record the
fact in `kb/DATA-FINDINGS.md` (count + sample words), extend parser/resource
deliberately, add a case. Silent fallbacks (`?? ''`, `catch {}` without a code,
"best effort" rendering) are forbidden.

## Art. 7 — Budgets only go down
`budgets/<CODE>.json` holds the max count per code. A unit may lower budgets;
raising one requires a checker-approved decision entry explaining why the old
count was wrong. Initial budgets are established from a measured full build
(D-006).

## Art. 8 — Maker never freezes
Makers write code and add cases. Only the checker runs `corpus:freeze`, in its
own commit `freeze(corpus): <slugs> — <one-line reason>`. A maker that edits any
`expected.*` file fails review automatically — enforced by `npm run guard:expected`
(part of `lint`). `corpus/legacy/**` is read-only reference and never frozen.

## Art. 9 — Style is a contract
Structured content carries semantic roles only; `styles.css` owns appearance.
The `data-sc-sp` role enum and the stylesheet stay in bijection (`lint:css`).
No inline `style`; no `data` on `a`.

## Art. 10 — Scope is human-owned
The scope table (PLAN §1), the dictionary title, the done definition, and
`future-todo` promotions are human decisions. Agents escalate; they don't expand
scope.

## Art. 11 — Fixes are general rules
Every fix or feature is implemented as a general rule over record fields / data
classes (or a resource mapping), never as a word-, spelling- or record-specific
special case in `src/`. A genuine exception needs a human decision recorded in
`docs/DECISIONS.md` naming its exact scope (D-003 carries the single v1
`かくしん` DOM repair exception).

## Art. 12 — Every fixed ticket has a regression guard
Every `fixed` issue and `done` feature names at least one existing regression
guard: frozen corpus case slug(s) and/or an explicit test file + test name. A
new or changed rule/behaviour ships with ≥1 corpus case whose `meta.json` has a
non-empty `covers` list (valid rule ids) and names the source ticket in
`"issues": ["ISS-NNN"]` / `"features": ["FEAT-NNN"]`. Metadata- or CSS-only
changes still name the unit test that pins them. `trace:check` enforces it.
