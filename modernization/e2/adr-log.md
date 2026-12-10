# Architecture Decision Record Log

## ADR-001 — Modular bounded-context boundaries

**Context:** E1 recovers scheduling and inventory reservation bounded contexts sharing only Job identifiers. Evidence: `pipeline/reverse-engineering/artifacts/code-analysis.md`.

**Decision:** Preserve separate M4 Scheduling and M5 Inventory components behind M7 contracts, even inside one Spring application.

**Rejected alternative:** One unconstrained controller/service package mix; rejected because it loses data ownership and makes routing unsafe.

**Consequences:** Clear module ownership and test boundaries; no new deployment split is introduced.

## ADR-002 — Preserve process-local data adapter

**Context:** `MockDataStore` has seeded in-memory collections and no JPA dependency. Evidence: `backend/src/main/java/com/serviceforge/data/MockDataStore.java:21-28`.

**Decision:** Keep M6 as an adapter during modernization; no database or external framework is introduced.

**Rejected alternatives:** Immediate database migration or distributed cache. Rejected until target NFR and deployment evidence exist.

**Consequences:** Restart reset remains a documented constraint; route module is Strangler or Rewrite with parity only, not Lift-and-shift of missing production behavior.

## ADR-003 — Preserve atomic mutation semantics

**Context:** Booking and reservation mutations use JVM synchronization. Evidence: `TechnicianAvailabilityService.java:56-75`, `PartReservationController.java:34-97`.

**Decision:** Preserve one-process atomic stock and booking mutations while introducing service-owned boundaries. Reconcile but do not weaken legacy semantics.

**Rejected alternative:** Database transactions in the current mock-only architecture. Rejected because it requires unavailable infrastructure and invented persistence behavior.

**Consequences:** Parallel JVM scaling remains unsupported; this is the riskiest architectural decision and requires explicit future NFR approval.

## ADR-004 — REST and Angular parity

**Context:** Angular services call Spring REST endpoints and components do not make HTTP calls directly.

**Decision:** Preserve HTTP contracts and service isolation. Evidence: `frontend/src/app/services/*.ts`, `backend/src/main/java/com/serviceforge/controller/*.java`.

**Rejected alternative:** Directly coupling Angular components to backend services. Rejected as inconsistent with existing conventions and harder to test.

**Consequences:** Legacy parity is measurable through HTTP and Jasmine probes.

## ADR-005 — Parity before modernization features

**Context:** The locked regression baseline is 20 Maven + 23 Angular tests; target modernization has no approved NFR thresholds.

**Decision:** Route modules only after parity evidence and existing regression reuse are defined.

**Rejected alternative:** Feature-led rewrite. Rejected because it may silently alter E1 behavior.

**Consequences:** Legacy AC-1 through AC-7 and FR-1 through FR-9 remain traceability anchors.

## Riskiest decision

**ADR-003** is riskiest: JVM synchronization prevents stock races in one process but does not provide durable or distributed consistency. It must not be described as production transaction support.
