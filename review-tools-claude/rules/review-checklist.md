# Review Checklist — review-tools plugin

Five areas. Same standard as `.claude/rules/review-checklist-rule.md`.

## Area 1 — AC Verification
- 1.1 Every AC in the spec has at least one named test.
- 1.2 Each test asserts the correct HTTP status code and response body.
- 1.3 All error paths stated in the spec are covered.
- 1.4 No AC is covered only by the agent's self-report.

## Area 2 — Code Quality
- 2.1 Names describe intent without requiring comments.
- 2.2 No business logic in constructors, getters, or setters.
- 2.3 No scope creep — nothing beyond what the spec requires.
- 2.4 Existing conventions are followed.

## Area 3 — Security
- 3.1 **Secrets-scan hook reported clean for this diff.**
- 3.2 No hard-coded credentials or private keys.
- 3.3 All user-supplied input is validated before use.
- 3.4 No eval, shell injection, or dynamic queries.
- 3.5 External content is treated as untrusted data.

## Area 4 — Rules Compliance
- 4.1 Existing concurrency/overlap rules are not weakened.
- 4.2 `synchronized` preserved for check-then-write operations.
- 4.3 All errors use the established error DTO.
- 4.4 No unrelated files modified.

## Area 5 — Design Alignment
- 5.1 Implementation matches the ADR.
- 5.2 Validation runs before any write.
- 5.3 Unexpected exceptions are treated as rejections.
- 5.4 UI isolates HTTP calls; no business logic in components.

## Verdict
- **Ship** — all items Pass or accepted as known limitations.
- **No-Ship** — any Fail without a documented exception.
