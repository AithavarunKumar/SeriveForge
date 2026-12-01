# AI-Use Log — C2 Review Layer

**Feature:** Feature 2: Parts Reservation  
**Session date:** 2026-12-01

---

## AI tools and agents used

| Tool / Agent | Used for |
|---|---|
| Claude Sonnet 4.6 (Claude Code) | Wrote all new files, ran hook tests, ran Maven tests, generated review reports |
| `review-agent` (new) | Defined as a read-only review agent; executed inline as part of this session |
| `tester-agent` (existing) | Referenced; Feature-2 tests already passing from C1 session |

---

## Files created or modified

| Action | File |
|---|---|
| Created | `.claude/hooks/secrets-scan.js` |
| Created | `.claude/settings.json` |
| Created | `.claude/rules/review-checklist-rule.md` |
| Created | `.claude/agents/review-agent.md` |
| Modified | `CLAUDE.md` (+4 lines: review standard section) |
| Modified | `pipeline/orchestration.md` (+12 lines: step 4 review stage) |
| Created | `docs/reviews/FEAT-2-review.md` (clean review — Ship) |
| Created | `docs/reviews/FEAT-2-violation-review.md` (planted violation — No-Ship) |
| Created | `docs/reviews/FEAT-2-ai-use-log.md` (this file) |
| Auto-created | `.claude/hooks/scan-results.log` (by hook at runtime) |

---

## What the review agent found that QA could not structurally detect

| Finding | Why QA misses it |
|---|---|
| **Secrets hook evidence verification (3.1)** | QA runs tests; it cannot verify that the hook actually ran and produced a clean log entry for each file. The review agent reads `scan-results.log` directly. |
| **Scope creep check (2.3)** | QA writes tests for what the spec asks; it does not audit whether files outside the spec scope were touched. |
| **Angular T5 not implemented (5.4)** | QA tests the backend. The review agent checked the full ADR and flagged that the frontend layer is unreviewed — a gap no test can catch. |
| **`synchronized` removal (4.2 — planted)** | The concurrency test (AC-7) passes even without `synchronized` in a low-load test environment. Only a rules-compliance check that reads the source directly catches the missing keyword. |

---

## Checklist strictness assessment

The first clean review found item 5.4 (`Needs Human Decision`) for the Angular layer — which is a real gap, not a false positive. The checklist was strict enough to surface it without the QA agent flagging it. Item 3.1 (secrets-hook log check) is the most novel item — it requires physical evidence from the hook's log file, not just a code scan.

---

## Which AC came closest to being superficially satisfied

**AC-7 (Concurrency)** — the test `ac7_concurrentRequests_exactlyOneSucceedsAndStockNeverGoesBelowZero` passes whether or not `synchronized` is present in a low-thread-count JUnit test, because thread scheduling is not guaranteed to interleave at exactly the right moment. The test passes, but the protection is gone. Only a direct source-code check (checklist item 4.2) catches the missing `synchronized`.
