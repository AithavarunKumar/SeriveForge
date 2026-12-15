# Feature 5 — VAR-10 Java 21 Modernization

| Field | Value |
|---|---|
| **Status** | Modernization spec |
| **Linear issue** | VAR-10 |
| **One-line intent** | Modernize ServiceForge from Java 17 to Java 21 using evidence-based E1 and E2 gates while preserving existing behaviour |
| **Depends on** | Approved E1 scope/baseline and approved E2 target architecture |
| **In scope** | Backend build/runtime declarations, Java 21 compatibility decisions, dependency alignment if required, tests, packaging/startup verification, rollback/release evidence |
| **Out of scope** | Rewriting modules for new Java language features, unrelated feature development, database/persistence redesign, production rollout without approval |
| **Definition of Done** | E1/E2 evidence exists and is approved; Java 21 build/test evidence passes; existing business behaviour is preserved; packaging/startup/integration evidence is documented; rollback and release readiness are reviewed |

## Acceptance Criteria

- **VAR10-AC-1 — Evidence:** Repository evidence identifies the current Java version and every relevant build/runtime declaration.
- **VAR10-AC-2 — Compatibility:** Dependencies/frameworks/plugins have Java 21 support status and unresolved risks documented.
- **VAR10-AC-3 — E1 baseline:** Module structure, key behaviour, dependency relationships, NFR/security constraints, and tests are captured evidence-linkedly.
- **VAR10-AC-4 — Target architecture:** Java 21 runtime/toolchain decisions are documented and material choices have ADRs.
- **VAR10-AC-5 — Modernization plan:** Each in-scope module/dependency maps to an action, rationale, dependencies, risk, and implementation order.
- **VAR10-AC-6 — Traceability:** Developer stories, acceptance criteria, LLDs where needed, and behavioural scenarios trace to E1/E2 artifacts.
- **VAR10-AC-7 — Build/test:** The project builds and tests successfully on Java 21, or failures are documented with evidence and a human-approved resolution/defer decision.
- **VAR10-AC-8 — Regression:** Required existing behaviour remains passing; intentional behaviour changes require explicit approval.
- **VAR10-AC-9 — Runtime:** Packaging, startup, integrations, and target runtime/deployment configuration are validated.
- **VAR10-AC-10 — Release:** A rollback/recovery approach and release-readiness evidence are documented; no production rollout occurs without approval.

## E1 Scope Baseline

- Existing backend is Java 17.0.11 and Maven 3.8.8 with Spring Boot 3.2.5.
- `backend/pom.xml` declares `java.version=17` and only Spring web, validation, and test starters.
- Java 21 is not currently installed in `C:\Program Files\Java`.
- Baseline backend suite: 22 tests, 0 failures/errors/skips.
- Pipeline suite observed 111 passing tests/0 failures in the combined run, plus Angular production build success.
- Legacy source/test roots remain frozen; no source or test implementation change is authorized before approvals.

## Artifacts this feature touches

- `backend/pom.xml`
- `modernization/e2/**`
- `pipeline/reverse-engineering/artifacts/**`
- `pipeline/features/feature-5-var10-java21.md`
- Java 21 build/test evidence and release notes to be added only after approval
