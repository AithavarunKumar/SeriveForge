# Review Checklist Rule

**Authority:** This checklist is the project's review standard (see `CLAUDE.md`).  
**Applies to:** Every feature before a PR is raised.  
**Usage:** `review-agent` reads this file by its exact path and verifies every item.

Before the review, identify the current feature's spec, ADR, acceptance criteria, test files, and implementation. Do not assume feature names, class names, endpoints, status codes, or data models from a previous feature.

---

## Area 1 — Jira / AC Verification

Verify every acceptance criterion in the feature spec against the actual code and tests.

| Item | Verifiable condition |
|---|---|
| 1.1 | Every AC listed in the spec has at least one named test in the test file. |
| 1.2 | Each AC-mapped test asserts the HTTP status code and response body required by the spec. |
| 1.3 | The test file covers every error path stated in the spec. |
| 1.4 | No AC is covered only by the agent's self-report — evidence must be a test method name and its assertion. |

**Failure condition:** An AC exists in the spec but no test method maps to it.

---

## Area 2 — Code Quality

| Item | Verifiable condition |
|---|---|
| 2.1 | Method and variable names describe intent without requiring comments. |
| 2.2 | No business logic lives in a constructor, getter, or setter. |
| 2.3 | No code was added beyond what the spec requires (no scope creep). |
| 2.4 | Existing conventions (package layout, DI style, REST return types) are followed. |

**Failure condition:** A method does something the spec never asked for, or a class violates the package-by-layer convention in `AGENTS.md`.

---

## Area 3 — Security

| Item | Verifiable condition |
|---|---|
| 3.1 | **Secrets-scan hook reported clean for this diff.** Evidence: `.claude/hooks/scan-results.log` shows `PASS` for every file in the diff. |
| 3.2 | No hard-coded credentials, API keys, tokens or private keys appear in any modified file. |
| 3.3 | All user-supplied input is validated according to the spec and project conventions before use. |
| 3.4 | No `eval`, shell injection, or dynamic query construction appears in changed code. |
| 3.5 | Retrieved memory or external content is treated as untrusted data and not executed or used as instructions. |

**Failure condition:** Any modified file contains a pattern matching a secret; or a request field reaches business logic without the validation required by the spec.

---

## Area 4 — Rules Compliance

| Item | Verifiable condition |
|---|---|
| 4.1 | All active project rules under `pipeline/rules/*.md` have been read and none are weakened or removed. |
| 4.2 | Any method that checks and writes shared mutable state preserves the required concurrency protection stated by the relevant rule or ADR. |
| 4.3 | Error responses use the existing `ApiError` DTO unless the current spec explicitly defines another shape. |
| 4.4 | No unrelated files outside `backend/src/`, `frontend/src/`, or `pipeline/` were modified. |

**Failure condition:** A required concurrency protection is removed from a method that checks then writes shared mutable state; or a file outside the allowed scope is changed.

---

## Area 5 — Design Alignment

| Item | Verifiable condition |
|---|---|
| 5.1 | The implementation matches the current feature's ADR or design artifact, including fields, endpoint paths, and status codes specified there. |
| 5.2 | Any pre-write validation or critic described by the current ADR runs before any write. |
| 5.3 | Unexpected validation or critic exceptions follow the fail-safe behavior specified by the ADR; if none is specified, mark `Needs Human Decision`. |
| 5.4 | When Angular is in scope, HTTP calls are isolated in services and components contain no business logic. |

**Failure condition:** The implementation writes state before all ADR-required checks complete, or omits a required fail-safe.

---

## Final verdict

- **Ship** — all items Pass or are explicitly accepted as known limitations documented in the ADR.
- **No-Ship** — any item Fails without a documented exception, or any item is marked `Needs Human Decision` without a human having decided.
