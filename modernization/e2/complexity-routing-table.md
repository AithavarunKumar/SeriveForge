# Complexity Routing Table

## Scoring scale

Each dimension is scored 1 (low) to 5 (high). Scores explain modernization pressure, not a measured benchmark.

| Module | Coupling | Test coverage | Behavioural complexity | Compliance sensitivity | Framework gap | NFR criticality | Route | Rationale | Evidence |
|---|---:|---:|---:|---:|---:|---:|---|---|---|
| M1 Angular Shell | 2 | 3 | 2 | 2 | 2 | 2 | Automated transform | Thin bootstrap and composition; preserve Angular module and existing build. | `frontend/src/app/app.module.ts:1-26`, `app.component.html:1-6` |
| M2 Technician UX | 3 | 4 | 3 | 3 | 2 | 3 | Strangler | UI can be isolated while REST parity is established; no technician component spec exists. | `technician-calendar.component.ts:12-62`, `code-graph.md` |
| M3 Reservation UX | 3 | 2 | 4 | 3 | 2 | 4 | Rewrite | Behavioral complexity, idempotency/error state and stronger existing specs justify bounded rewrite. | `parts-reservation.component.ts:20-145`, `spec`/baseline |
| M4 Scheduling API | 4 | 2 | 5 | 3 | 2 | 5 | Rewrite with compliance review | Overlap/travel buffer rule and security gaps are complex; preserve bug-fix rule and review auth assumptions. | `TechnicianAvailabilityService.java:56-75`, `no-overlap-booking.md` |
| M5 Inventory Reservation API | 4 | 2 | 5 | 4 | 2 | 5 | Rewrite with compliance review | Atomic stock, idempotency and re-release are highest-risk and compliance-sensitive. | `PartReservationController.java:34-97`, AC-1–AC-7 |
| M6 In-memory Data Adapter | 5 | 3 | 4 | 3 | 4 | 5 | Strangler | Central shared mutable state; isolate behind adapter before any persistence decision. | `MockDataStore.java:21-101`, ADR-002 |
| M7 API Contracts | 4 | 3 | 3 | 4 | 2 | 4 | Automated transform | DTO/status/error conventions are mechanical, but HTTP validation and PII handling require review. | `dto/*.java`, `ApiError.java:3-12` |

**Coverage:** every routed target module appears exactly once.

## Exclusion

No legacy code is excluded or deleted. The E1 dead-code list reserves test-only code and externally reachable endpoints; test-only code remains in the regression baseline rather than modernization scope.
