# Modernization Task Backlog

| ID | EPIC | Affected modules | Dependencies | Milestone | Estimate | Acceptance criterion | Evidence |
|---|---|---|---|---|---|---|---|
| T-MOD-001 | EPIC-01 | M7 | Target architecture approved | Sprint 1 | 2 person-days | TARGET-AC-001: DTO, validation and ApiError contracts match legacy HTTP bodies and status semantics | `target-architecture.md`, `dto/*.java`, `ApiError.java` |
| T-MOD-002 | EPIC-01 | M6 | T-MOD-001 | Sprint 1 | 2 person-days | TARGET-AC-002: adapter ownership and seed/reset behavior preserve legacy data boundaries | `MockDataStore.java:21-101`, ADR-002 |
| T-MOD-003 | EPIC-02 | M4 | T-MOD-001, T-MOD-002 | Sprint 2 | 3 person-days | TARGET-AC-013: preserve the 45-minute overlap/travel-buffer rule and 404/409/201 booking outcomes | `TechnicianAvailabilityService.java:56-75`, `no-overlap-booking.md`, FR-3 |
| T-MOD-004 | EPIC-03 | M5 | T-MOD-001, T-MOD-002 | Sprint 3 | 4 person-days | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7 retained verbatim | `PartReservationController.java:34-97`, `requirements.md` |
| T-MOD-005 | EPIC-04 | M2 | T-MOD-003, T-MOD-001 | Sprint 4 | 3 person-days | TARGET-AC-003: technician UI retains 200/404/409 display behavior and no HTTP call in component | `technician-calendar.component.ts:12-62`, FR-1/FR-2/FR-3 |
| T-MOD-006 | EPIC-05 | M1-M7 | T-MOD-003 through T-MOD-009 | Sprint 5 | 3 person-days | TARGET-AC-004: architecture trace and locked baseline validation pass; no baseline file change | `architecture-design-review.md`, locked `regression-baseline.md` |
| T-MOD-007 | EPIC-02 | M2 | T-MOD-003 | Sprint 2 | 2 person-days | TARGET-AC-005: technician jobs sorted and unknown technician surfaces 404 | `TechnicianController.java:28-40`, FR-2 |
| T-MOD-008 | EPIC-03 | M3 | T-MOD-004, T-MOD-001 | Sprint 3 | 4 person-days | TARGET-AC-006: requestId retry reuse/reset, 404/409/validation and loading/error states preserved | `parts-reservation.component.ts:20-145`, AC-2/AC-4/AC-6 |
| T-MOD-009 | EPIC-04 | M1 | T-MOD-005, T-MOD-007, T-MOD-008 | Sprint 4 | 1 person-day | TARGET-AC-007: shell composes technician and reservation components; build passes | `app.module.ts:1-26`, `app.component.html:1-6` |
| T-MOD-010 | EPIC-05 | M4-M7 | T-MOD-003, T-MOD-004, T-MOD-006 | Sprint 5 | 3 person-days | TARGET-AC-008: target test strategy and NFR/compliance probes identify NEEDS-EVIDENCE rather than inventing thresholds | `nfr-baseline.md`, `compliance-map.md`, `target-test-strategy.md` |

## EPIC summary

EPIC-01: 2 tasks; EPIC-02: 2; EPIC-03: 2; EPIC-04: 2; EPIC-05: 2.
