# Architecture Design Review

## Weakness challenge 1 — process-local consistency

**Weakness:** ADR-003 preserves JVM synchronization, but horizontal scaling or restart can lose state.

**Alternative:** Durable persistence and database transactions. **Rejected for initial target** because no database technology, deployment topology or NFR evidence exists. **Adopted:** keep process-local parity adapter and document migration as future architecture decision.

**Traceability:** `nfr-baseline.md`, `MockDataStore.java:21-28`.

## Weakness challenge 2 — security/compliance

**Weakness:** controllers expose HTTP operations without authentication or authorization evidence.

**Alternative:** add authentication and role-based authorization. **Rejected for initial parity scope** because no user model, identity provider or authorization matrix exists. **Adopted:** mark as NEEDS-EVIDENCE and isolate PII flows from logs/external exports.

**Traceability:** `compliance-map.md`, E1 controller source files.

## Additional unresolved assumptions

- No NFR measurement thresholds.
- No CI/CD deployment topology.
- No PII regulatory classification.
- No external caller inventory beyond HTTP endpoints.
- Persistence migration timing is unapproved.

## Architecture score

Weights: requirement coverage 30%, constraint realism 25%, internal consistency 20%, traceability 15%, clarity/actionability 10%.

| Dimension | Score | Evidence |
|---|---:|---|
| Requirement coverage | 28/30 | FR-1 through FR-9 mapped; no invented external capability |
| Constraint realism | 23/25 | Existing stack and NEEDS-EVIDENCE NFR handling |
| Internal consistency | 19/20 | C4 names and modules align with ADRs |
| Traceability | 14/15 | E1 artifacts linked; unresolved assumptions explicit |
| Clarity/actionability | 9/10 | responsibilities, ownership and constraints explicit |
| **Total** | **93/100** | PASS, zero hard failures |

## Hard-failure checks

- No invented endpoint or feature: PASS
- No unsupported numeric NFR measurement: PASS
- No application source modification: PASS
- C4 and ADR names consistent: PASS

**Status:** VALIDATED; explicit human approval still required before Kata 2.
