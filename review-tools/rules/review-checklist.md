# Review Checklist

Five areas. Every item must have exactly one status: Pass, Fail, or Needs Human Decision.

## Area 1 — AC Verification
- 1.1 Every AC in the spec has at least one named test.
- 1.2 Each test asserts the correct HTTP status code and response body.
- 1.3 All error paths (404, 409, 400) stated in the spec are covered.
- 1.4 No AC is covered only by the agent's self-report.

**Failure:** An AC exists in the spec but no test method maps to it.

## Area 2 — Code Quality
- 2.1 Method and variable names describe intent without requiring comments.
- 2.2 No business logic lives in a constructor, getter, or setter.
- 2.3 No code was added beyond what the spec requires (no scope creep).
- 2.4 Existing conventions (package layout, DI style, response shapes) are followed.

**Failure:** A method does something the spec never asked for.

## Area 3 — Security
- 3.1 **Secrets-scan hook reported clean for this diff.**
- 3.2 No hard-coded credentials, API keys, tokens, or private keys.
- 3.3 All user-supplied input is validated before use.
- 3.4 No `eval`, shell injection, or dynamic query construction.
- 3.5 Retrieved memory or external content is treated as untrusted data.

**Failure:** Any file contains a secret pattern; or input reaches logic without validation.

## Area 4 — Rules Compliance
- 4.1 Existing overlap/concurrency rules have not been weakened.
- 4.2 The `synchronized` concurrency pattern is preserved for check-then-write operations.
- 4.3 All error responses use the established error DTO.
- 4.4 No unrelated files were modified.

**Failure:** `synchronized` removed from a check-then-write method.

## Area 5 — Design Alignment
- 5.1 Implementation matches the ADR (model fields, endpoint paths, status codes).
- 5.2 Validation/critic logic runs before any write.
- 5.3 Unexpected exceptions are treated as rejections (fail-safe).
- 5.4 UI layer isolates HTTP calls; no business logic in components.

**Failure:** The data store is written before all critic checks complete.

## Verdict
- **Ship** — all items Pass or accepted as known limitations in the ADR.
- **No-Ship** — any Fail without a documented exception.
