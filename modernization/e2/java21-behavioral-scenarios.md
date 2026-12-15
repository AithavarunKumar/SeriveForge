# VAR-10 Java 21 Behavioral Scenarios

| Scenario | Legacy rule | Java 21 verification | Evidence |
|---|---|---|---|
| J21-FR-1 | List technicians | Java 21 startup returns technician list | `TechnicianController.java`; baseline |
| J21-FR-2 | List technician jobs | Java 21 process returns jobs and 404 for unknown technician | `TechnicianController.java`; service tests |
| J21-FR-3 | Book non-conflicting job | Java 21 process returns 201 and preserves 45-minute conflict buffer | `TechnicianAvailabilityService.java:56-75` |
| J21-FR-4 | Reject conflicting booking | Java 21 process returns 409 | Service/controller tests |
| J21-FR-5 | Create reservation idempotently | Repeated requestId returns existing reservation and does not duplicate | `PartReservationControllerTest.java` |
| J21-FR-6 | Reject insufficient stock | Java 21 process returns 409 and stock stays unchanged | Reservation tests |
| J21-FR-7 | Release reservation once | Java 21 process restores stock and status RELEASED once; repeat returns 409 | Reservation tests |
| J21-FR-8 | Angular build/UX | Existing Angular build passes; UI reservation flows remain unchanged | `frontend/package.json`; `npm run build` |
