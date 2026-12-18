# AGENTS.md — read this first (binding, short)

Project: fresh jawikt-style Yomitan dictionary builder for **SPJE3**
(Shogakukan Progressive Japanese-English Dictionary 3rd ed., Kindle HTML
`input/PJE/PJE.html`). Gold model: `src/model/dictTypes.ts`.
Plan: `docs/PLAN.md`. Rules: `docs/CONSTITUTION.md`. Process:
`docs/ORCHESTRATION.md`. Look: `docs/STYLE.md`. Layout/model:
`docs/ARCHITECTURE.md`.

## Never
- Access `/home/mws/OneDrive/` in any way.
- Read raw data files directly (`input/PJE/PJE.html`, `out/**`, `.cache/ref-index.json`,
  zips). Use `npm run sample -- --orth <word>`, `npm run report`, `npm run status`.
- Commit dictionary data. `input/*` (except `input/SOURCES.json`), `out/`, `.cache/`,
  `dist/`, and all `*.zip` are gitignored and guarded by `npm run guard:data`.
  SPJE3 is copyrighted Shogakukan data: local personal use only.
- Edit `corpus/*/expected.*` (makers). Only the checker freezes via `npm run corpus:freeze`.
  `corpus/legacy/**` is read-only reference from v1 (`npm run legacy:diff` reports drift).
- Raise a number in `budgets/` (only a checker-approved DECISIONS entry may; Constitution
  Art. 7). Lower it when you reduce a bucket.
- Use `any`, `as unknown as`, `!`, `.passthrough()`/`.loose()`, `catch {}` without a
  reason code, or silent fallbacks (`?? ''`, "best effort" text).
- Add inline `style` to structured content. Styling = roles (`src/render/roles.ts`) +
  `src/render/styles.css`.
- Edit spje3 v1 (`~/git/spje3-dict-builder`) — read-only reference.
- Call web tools unless your brief grants them.
- Hardcode word/spelling/record-specific special cases in `src/` — fixes and features
  are general rules (Constitution Art. 11); exceptions only via a human `DECISIONS.md`
  entry (D-003 records the one dom repair exception from v1).
- Edit `src/model/dictTypes.ts` without human review — it is the gold v1 schema.

## Always
- Follow change order: schema → KB → code → corpus case → docs (Constitution Art. 5).
- Back every new rule/mapping with a real SPJE3 entry as a corpus case
  (`npm run corpus:add`).
- Record the general rule + measured class size and name the regression guard
  (frozen corpus case(s)/tests) in the ticket Resolution/Build block; fill the case's
  `meta.json` `covers` (non-empty) and `issues`/`features` (Art. 12).
- Record new data facts in `kb/DATA-FINDINGS.md` with counts and 2–3 sample words.
- Keep tool output small: dot test reporter, targeted test files, `build:sample` not
  full `build`.
- `@mwsmws22/yomitan-dict-common` is pinned to a commit in `package.json`; bump it
  deliberately and re-run `npm run typecheck && npm run lint && npm test`.
- Finish with: `npm run typecheck && npm run lint && npm test && npm run build:sample`.
- End your run with a ≤15-line summary: changes, cases added, bucket before→after, doubts.
- Stuck twice on the same thing → write it in `docs/ESCALATIONS.md` and stop.

## Issues / Features
Human-reported dictionary defects live one file each in `docs/issues/`
(`ISS-NNN.md`, template `_TEMPLATE.md`, queue `INDEX.md`).
Human-requested features live one file each in `docs/features/`
(`FEAT-NNN.md`, template `_TEMPLATE.md`, queue `INDEX.md`).
Fix one issue / build one feature per session.

## Glossary
entry = gold domain object (`dictTypes.ts`) · row = Yomitan term bank row ·
case = active corpus fixture dir · legacy = copied v1 fixture (reference-only) ·
bucket = quarantine/warning reason code · freeze = write live output over expected
goldens (checker only) · ref-index = local Jitendex lookup JSON (no server).
