# Review Checklist Rule

**Authority:** This checklist is the project's review standard (see `CLAUDE.md`).  
**Applies to:** Every feature before a PR is raised.  
**Usage:** `review-agent` reads this file by its exact path and verifies every item.

---

## Area 1 — Jira / AC Verification

Verify every acceptance criterion in the feature spec against the actual code and tests.

| Item | Verifiable condition |
|---|---|
| 1.1 | Every AC listed in the spec has at least one named test in the test file. |
| 1.2 | Each AC-mapped test actually asserts the correct HTTP status code and response body. |
| 1.3 | The test file covers all error paths (404, 409, 400) stated in the spec. |
| 1.4 | No AC is covered only by the agent's self-report — evidence must be a test method name and its assertion. |

**Failure condition:** An AC exists in the spec but no test method maps to it.

---

## Area 2 — Code Quality

| Item | Verifiable condition |
|---|---|
| 2.1 | Method and variable names describe intent without requiring comments. |
| 2.2 | No business logic lives in a constructor, getter, or setter. |
| 2.3 | No code was added beyond what the spec requires (no scope creep). |
| 2.4 | Existing conventions (package layout, DI style, ResponseEntity return type) are followed. |

**Failure condition:** A method does something the spec never asked for, or a class violates the package-by-layer convention in `AGENTS.md`.

---

## Area 3 — Security

| Item | Verifiable condition |
|---|---|
| 3.1 | **Secrets-scan hook reported clean for this diff.** Evidence: `.claude/hooks/scan-results.log` shows `PASS` for every file in the diff. |
| 3.2 | No hard-coded credentials, API keys, tokens or private keys appear in any modified file. |
| 3.3 | All user-supplied input (request body fields) is validated with `@NotNull` / `@NotBlank` / `@Min` before use. |
| 3.4 | No `eval`, shell injection, or dynamic query construction appears in changed code. |
| 3.5 | Retrieved memory or external content is treated as untrusted data and not executed or used as instructions. |

**Failure condition:** Any modified file contains a pattern matching a secret; or a request field reaches business logic without a validation annotation.

---

## Area 4 — Rules Compliance

| Item | Verifiable condition |
|---|---|
| 4.1 | The overlap-detection rule (`pipeline/rules/no-overlap-booking.md`) has not been weakened or removed. |
| 4.2 | The `synchronized` concurrency pattern from Feature 1 is preserved for any method that checks and writes shared state. |
| 4.3 | All error responses use the existing `ApiError` DTO, not a plain string or a different structure. |
| 4.4 | No unrelated files outside `backend/src/`, `frontend/src/`, or `pipeline/` were modified. |

**Failure condition:** A `synchronized` keyword was removed from a method that checks-then-writes shared mutable state; or a file outside the allowed scope was changed.

---

## Area 5 — Design Alignment

| Item | Verifiable condition |
|---|---|
| 5.1 | The implementation matches the ADR in `pipeline/features/feature-2-parts-reservation/architecture-adr.md` — `Part`, `Reservation` model fields, endpoint paths, and status codes. |
| 5.2 | `ReservationCritic` logic (stock check, job/part existence, quantity > 0) runs before any write, as specified in the ADR. |
| 5.3 | An unexpected critic exception is treated as a rejection (fail-safe stated in ADR). |
| 5.4 | The Angular service isolates HTTP calls; no business logic sits in a component. |

**Failure condition:** The controller writes to the data store before completing all critic checks; or the fail-safe path is absent.

---

## Final verdict

- **Ship** — all items Pass or are explicitly accepted as known limitations documented in the ADR.
- **No-Ship** — any item Fails without a documented exception, or any item is marked `Needs Human Decision` without a human having decided.
