# VAR-10 Java 21 ADR Log

## ADR-J21-001: Select JDK 21 as the target runtime

**Status:** Proposed — pending human approval.

**Decision:** Upgrade the backend build/runtime from Java 17 to JDK 21 without introducing another runtime or language platform.

**Rationale:** VAR-10 explicitly requires Java 21; JDK 21 is the target LTS level.

**Alternatives:** (1) remain Java 17 — rejected because it does not meet the story; (2) jump beyond Java 21 — out of scope.

**Evidence:** `modernization/e1-java21-compatibility.md`; `backend/pom.xml:12-18`.

## ADR-J21-002: Preserve Spring Boot 3.2.5 for first implementation pass

**Status:** Proposed — pending runtime evidence.

**Decision:** Change only `java.version` and documentation initially; run Java 21 build, tests, package, and startup before changing framework/plugins.

**Rationale:** E1 found no Java internal API/reflection usage and the dependencies are directly inventoried. A framework-first upgrade would be less controlled than evidence-driven runtime verification.

**Alternatives:** Upgrade Spring Boot simultaneously — rejected as higher risk and not demonstrated necessary.

**Evidence:** `backend/pom.xml:7-39`; E1 baseline 22 backend tests passed.

## ADR-J21-003: Preserve application architecture and external contracts

**Status:** Proposed — pending human approval.

**Decision:** No database, module split, REST contract, DTO, UI, or concurrency rewrite is included.

**Rationale:** VAR-10 does not demonstrate a need to change these boundaries, and E1 mandates preserving existing behavior.

**Evidence:** `pipeline/reverse-engineering/artifacts/code-analysis.md`; `functional-requirements.md`.

## ADR-J21-004: No JDK flag or internal API workaround is pre-approved

**Status:** Proposed — pending runtime evidence.

**Decision:** Do not add `--add-opens`, reflection configuration, or internal JDK APIs preemptively. If required, document the exact warning/failure and obtain approval.

**Evidence:** E1 source review found no application reflection/internal API usage.
