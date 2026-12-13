# Code Graph

## Entry points

- Spring application: `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java`
- HTTP: `/api/technicians`, `/api/jobs`, `/api/parts`, `/api/reservations`
- Angular bootstrap: `frontend/src/main.ts`; root module `frontend/src/app/app.module.ts`

## Graph edges

| Caller | Callee/data | Source |
|---|---|---|
| TechnicianController | TechnicianAvailabilityService | `backend/src/main/java/com/serviceforge/controller/TechnicianController.java:12-40` |
| JobController | TechnicianAvailabilityService | `backend/src/main/java/com/serviceforge/controller/JobController.java:12-41` |
| TechnicianAvailabilityService | MockDataStore | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:24-75` |
| PartController | MockDataStore | `backend/src/main/java/com/serviceforge/controller/PartController.java:11-30` |
| PartReservationController | MockDataStore | `backend/src/main/java/com/serviceforge/controller/PartReservationController.java:20-99` |
| Angular TechnicianCalendarComponent | TechnicianService | `frontend/src/app/technician-calendar/technician-calendar.component.ts:12-62` |
| Angular PartsReservationComponent | ReservationService | `frontend/src/app/parts-reservation/parts-reservation.component.ts:20-145` |
| Angular services | REST APIs | `frontend/src/app/services/technician.service.ts:9-27`, `frontend/src/app/services/reservation.service.ts:10-39` |

## Reachability exclusions/false positives

- Dynamic dispatch/reflection/factories: Spring MVC and DI produce runtime dispatch; reachable via HTTP annotations and application bootstrap. No factory-only dead-code conclusion was made.
- Configuration-driven execution: CORS and server port are configuration-driven; Spring beans/components may be activated at startup. No code is marked dead solely because it is config-addressed.
- External callers: HTTP endpoints are externally reachable and are retained regardless of repository-local call counts.
- Test-only code: test fixtures and specs are excluded from production reachability claims, but retained as test evidence.

**No legacy code was deleted.**
