# Design Traceability Note

| Legacy file | E1 feature | Acceptance criterion | Target module | Task | Story | Behavioral scenario |
|---|---|---|---|---|---|---|
| `TechnicianController.java` | FR-1/FR-2 | TARGET-AC-003/TARGET-AC-005 | M2/M4/M7 | T-MOD-005/T-MOD-007 | ST-001/ST-002 | FR-1/FR-2 |
| `TechnicianAvailabilityService.java` | FR-3 | TARGET-AC-013; no separately named E1 AC | M4/M6/M7 | T-MOD-003 | ST-003 | FR-3 |
| `JobController.java` | FR-4 | TARGET-AC-009 | M4/M6/M7 | T-MOD-003 | ST-004 | FR-4 |
| `PartController.java` | FR-5 | TARGET-AC-010 | M5/M6/M7 | T-MOD-004 | ST-005 | FR-5 |
| `PartReservationController.java` | FR-6–FR-8 | AC-1–AC-7 | M3/M5/M6/M7 | T-MOD-004/T-MOD-008 | ST-006–ST-008 | FR-6–FR-8 |
| `parts-reservation.component.*` | FR-9 | TARGET-AC-006/TARGET-AC-012 | M1/M3/M7 | T-MOD-008/T-MOD-009 | ST-009 | FR-9 |
| `MockDataStore.java` | FR-1–FR-9 shared data | TARGET-AC-002 | M6 | T-MOD-002 | ST-001–ST-009 | FR-1–FR-9 |

This chain is evidence-backed. AC-1 through AC-7 are reused verbatim where the legacy feature requirements provide them; no alternate spelling is used.
