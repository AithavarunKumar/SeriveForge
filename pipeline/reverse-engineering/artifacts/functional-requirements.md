# Functional Requirements

**Scope decision:** **PARTIAL**. The existing legacy contains two implemented capability sets (scheduling and parts reservation) plus shared jobs/parts read APIs and two Angular screens. The scope is partial because no evidence establishes production deployment, authentication, messaging, external integrations, or SLA behavior. This document catalogs only implemented capabilities.

## FR-1: View technicians

- The UI and API can list technicians and show technician id/name/region. Acceptance: GET returns 200; UI renders one button per technician and selects the first. Evidence: `TechnicianController.java:17-22`, `MockDataStore.java:31-35`, `technician-calendar.component.ts:24-31`, `technician-calendar.component.html:1-11`

## FR-2: View technician jobs

- The UI/API list jobs for a selected technician. Acceptance: unknown technician returns 404; known technician returns 200; UI sorts by startTime. Evidence: `TechnicianController.java:28-40`, `TechnicianAvailabilityService.java:44-46`, `technician-calendar.component.ts:34-43`

## FR-3: Book a job

- Validate required fields and book only in a non-conflicting slot including 45-minute buffer. Acceptance: required fields 400 via Jakarta validation; unknown technician 404; conflict 409; success 201. Evidence: `BookJobRequest.java:5-43`, `TechnicianAvailabilityService.java:56-75`, `JobController.java:29-41`

## FR-4: View jobs and a job

- List all jobs and retrieve by id. Acceptance: missing id 404, existing id 200. Evidence: `JobController.java:20-27`

## FR-5: View inventory parts

- List parts and retrieve a part. Acceptance: existing 200; missing part 404. Evidence: `PartController.java:15-30`

## FR-6: Create reservation

- Same requestId is idempotent; job and part exist; one active reservation per job; sufficient stock; quantity >=1. Acceptance: success 201 ACTIVE and stock decremented; repeat 200 same object; unknown 404; duplicate/stock 409. Evidence: `CreateReservationRequest.java:5-31`, `PartReservationController.java:34-70`

## FR-7: List/filter reservations

- List all reservations or filter by jobId. Acceptance: optional parameter correctly filters. Evidence: `PartReservationController.java:23-32`

## FR-8: Release reservation

- Release active reservation, restore stock once, set status RELEASED. Acceptance: missing 404; released again 409; success 200. Evidence: `PartReservationController.java:81-97`

## FR-9: Parts reservation UI

- Select job, display parts/reservations, reserve/release and show loading/error/success states. Acceptance: invalid quantity disables reserve; success resets form; retry reuses requestId; 404 maps to refresh message. Evidence: `parts-reservation.component.ts:34-145`, `parts-reservation.component.html:1-83`
