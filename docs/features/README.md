# Features

Human-requested new features live one file each here: `FEAT-NNN.md` (copy
`_TEMPLATE.md`). Queue order is in `INDEX.md`; status values: `proposed`,
`in-progress`, `done`, `rejected`.

Ingest: capture request + acceptance + pointers; build one feature per
session. A done feature must fill `General rule` (Art. 11) and `Regression`
(Art. 12) fields; `npm run trace:check` validates them.
