# Target Feature Stories

## Acceptance-code policy

- Reuse existing E1 IDs: `AC-1` through `AC-7` from `pipeline/features/feature-2-parts-reservation/requirements.md`.
- Use `TARGET-AC-*` only for target-architecture requirements not already covered by E1.
- E1 FR-1 through FR-9 are feature requirements but not independently numbered legacy ACs; they remain anchors and are explicitly linked below.

| Story | EPIC | E1 feature/evidence | Acceptance criteria | Target module(s) | Task(s) | Behavioral scenario |
|---|---|---|---|---|---|---|
| ST-001 Technician catalog | EPIC-04 | FR-1; `TechnicianController.java:17-22` | TARGET-AC-003, legacy GET 200 | M1,M2,M4,M7 | T-MOD-005,T-MOD-007 | `FR-1-view-technicians.md` |
| ST-002 Technician jobs | EPIC-02 | FR-2; `TechnicianController.java:28-40` | TARGET-AC-005, legacy 200/404 | M2,M4,M6,M7 | T-MOD-003,T-MOD-007 | `FR-2-view-technician-jobs.md` |
| ST-003 Job booking | EPIC-02 | FR-3; `TechnicianAvailabilityService.java:56-75` | TARGET-AC-013; no separately named E1 AC exists | M2,M4,M6,M7 | T-MOD-003,T-MOD-005 | `FR-3-book-job.md` |
| ST-004 Job query | EPIC-02 | FR-4; `JobController.java:20-27` | legacy 200/404; TARGET-AC-009 | M4,M6,M7 | T-MOD-003 | `FR-4-view-jobs.md` |
| ST-005 Inventory view | EPIC-03 | FR-5; `PartController.java:15-30` | legacy 200/404; TARGET-AC-010 | M3,M5,M6,M7 | T-MOD-004,T-MOD-008 | `FR-5-view-parts.md` |
| ST-006 Reservation creation | EPIC-03 | FR-6; AC-1–AC-4, AC-7 | AC-1, AC-2, AC-3, AC-4, AC-7 | M3,M5,M6,M7 | T-MOD-004,T-MOD-008 | `FR-6-create-reservation.md` |
| ST-007 Reservation query | EPIC-03 | FR-7; `PartReservationController.java:23-32` | TARGET-AC-011, legacy filter behavior | M3,M5,M6,M7 | T-MOD-004,T-MOD-008 | `FR-7-list-reservations.md` |
| ST-008 Reservation release | EPIC-03 | FR-8; AC-5, AC-6 | AC-5, AC-6 | M3,M5,M6,M7 | T-MOD-004,T-MOD-008 | `FR-8-release-reservation.md` |
| ST-009 Reservation UI | EPIC-04 | FR-9; `parts-reservation.component.html:1-83` | TARGET-AC-006, TARGET-AC-012 | M1,M3,M7 | T-MOD-008,T-MOD-009 | `FR-9-reservation-ui.md` |

## New target-only acceptance criteria

- **TARGET-AC-001**: preserve DTO and ApiError contract shapes.
- **TARGET-AC-002**: data adapter preserves seed/reset ownership.
- **TARGET-AC-003**: technician UI display and 404/409 state behavior.
- **TARGET-AC-005**: technician jobs are sorted and unknown technicians return 404.
- **TARGET-AC-006**: reservation UI retries reuse requestId and reset after success.
- **TARGET-AC-007**: shell composition builds with both screens.
- **TARGET-AC-008**: target test/NFR/compliance work records NEEDS-EVIDENCE without invented thresholds.
- **TARGET-AC-009**: job list/detail preserve 200/404 behavior.
- **TARGET-AC-010**: part list/detail preserve 200/404 behavior.
- **TARGET-AC-011**: reservation filter by jobId preserves actual filtering behavior.
- **TARGET-AC-012**: UI loading/error/success states preserve the legacy user flow.
- **TARGET-AC-013**: job booking preserves the 45-minute effective travel buffer and 404/409/201 outcomes.

## Explicit uncovered legacy acceptance criteria

No FR-3 overlap criterion ID exists in the E1 artifacts. The legacy source rule is anchored by `pipeline/rules/no-overlap-booking.md` and the regression baseline gap list. Target work must add a target-only probe instead of silently claiming an existing AC ID.
