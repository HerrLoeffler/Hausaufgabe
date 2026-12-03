# GC-EXTENDED-QUESTION-TYPES-01 — Offline mixed-series preparation

Base: existing Kreativlabor PR456 (7e5d4ffce8acd54a6cf6d3843768d19663a244c4).
This is an isolated companion to existing scoring and lab evidence, not a second runtime.
The verified isolated preview remains untouched. No API jobs, deploys or provider charges.

- Thirty intentionally different requests in six subject areas: 18 development and 12 held-out.
  Fixture expected formats include deliberate negatives (a base fee is not Dreisatz; reading
  one number in a table does not require a chart) and variants that require authentic media.
  Treat these as targeted calibration requests, not generated or accepted tasks. Do not send
  the holdout contents to recipe optimization; use a fresh sealed cohort if a grader has seen it.
- A local journal retains versioned adjudications by criterion, separate from immutable
  old versions; fix/recheck does not add a task. Same event ID with same content is idempotent.
  A conflicting duplicate, competing writer, stale response, or unauthorized comparison
  cohort is rejected. Accepted changes require a comparable gain with no regression or
  critical issue, and are only candidates for unseen evaluation.
- Normalize structured task identity by objective, material and interaction. These are
  explicit, supplied fields, not semantic deduplication by an LLM; a label alone cannot
  prove pedagogical diversity. Source and blocked revised versions remain available.
- Cheap deterministic checks first, then blind independent judging only for ambiguous or
  semantic decisions, then visual/browser checks and the held-out comparison. Do not
  repeat failed paid calls blindly. Tape-tested local replay still is not an API throughput
  benchmark. Keep the older browser regression for direct labels under selectable markers.
- Local persistence uses atomic replacement and an exclusive writer lock. It is not a
  distributed Firestore queue. A leftover lock is evidence of an uncertain writer, not a
  reason to restart automatically. Provider receipts are deduped for accounting; this module
  does not grant authorization or enforce a server-side spending limit.
- Next: connect only the verified request/receipt adapters and actual screenshot checks
  in an isolated Functions build; add transactional cost reservation and lifecycle tests
  before enabling a paid pilot. Measure the first real mixed batch before estimating 1,000.
