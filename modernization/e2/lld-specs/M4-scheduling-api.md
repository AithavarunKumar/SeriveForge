# LLD M4 — Scheduling API

## Responsibility
Technician/job reads and booking conflict enforcement with the 45-minute travel buffer.

## APIs and integrations
GET `/api/technicians`, GET `/api/technicians/{id}/jobs`, GET `/api/jobs`, POST `/api/jobs`.

## Data ownership
Owns Technician/Job semantics; reads/writes through M6 technical adapter only.

## Internal components
TechnicianController, JobController, TechnicianAvailabilityService.

## Dependencies
M6, M7. Evidence: `TechnicianAvailabilityService.java:54-75`, `no-overlap-booking.md`.

## Routed module trace
Rewrite with compliance review; tasks T-MOD-003/T-MOD-007; stories ST-002–ST-004.
