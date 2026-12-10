# Ten-Claim Verification Matrix

| # | Claim | Source evidence | Independent check |
|---|---|---|---|
| 1 | Spring Boot backend is Java 17/Spring Boot 3.2.5 | `backend/pom.xml:7-18` | reopen POM |
| 2 | State is in-memory and resets on restart | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:12-28` | reopen class/store comment |
| 3 | The booking overlap rule adds 45 minutes to existing end time | `...TechnicianAvailabilityService.java:54-70` | reopen overlap branch |
| 4 | Job booking is synchronized | `...TechnicianAvailabilityService.java:56` | reopen method declaration |
| 5 | Reservation stock/idempotency mutation is synchronized | `...PartReservationController.java:34,60-69` | reopen reserve method |
| 6 | Reservation quantity must be at least 1 | `...dto/CreateReservationRequest.java:10-16` | reopen Min validation |
| 7 | Unknown job and part use 404 | `...PartReservationController.java:43-58` | reopen branches |
| 8 | Insufficient stock uses 409 | `...PartReservationController.java:60-69` | reopen stock branch |
| 9 | Release restores stock and status becomes RELEASED | `...PartReservationController.java:81-97` | reopen release branch |
| 10 | Angular components delegate HTTP calls to services | `...technician-calendar.component.ts:12-62`; `...reservation.service.ts:10-39` | reopen component/service |

Entity coverage: only 4 in-memory domain entities (Technician, Job, Part, PartReservation) exist; all four are sampled/recorded above. This satisfies or exceeds 30% and is the maximum population of persistence entities in the source. DTO and enum types are separately documented.
