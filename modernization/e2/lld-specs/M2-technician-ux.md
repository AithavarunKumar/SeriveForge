# LLD M2 — Technician UX

## Responsibility
Render technician/job state and collect booking input; all HTTP remains in TechnicianService.

## APIs and integrations
GET `/api/technicians`, GET `/api/technicians/{id}/jobs`, POST `/api/jobs`.

## Data ownership
UI view state only: selected technician, jobs, form fields and error text.

## Internal components
TechnicianCalendarComponent and TechnicianService.

## Dependencies
M7 contracts, M4 scheduling API. Evidence: `technician-calendar.component.ts:12-62`, `technician.service.ts:9-27`.

## Routed module trace
Strangler; tasks T-MOD-005/T-MOD-007; stories ST-001–ST-003.
