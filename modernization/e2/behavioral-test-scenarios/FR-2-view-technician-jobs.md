# FR-2 — View Technician Jobs

## AC reference
TARGET-AC-005.

## Given
A known technician has seeded jobs and an unknown technician ID is available.

## When
GET jobs for known and unknown technician IDs.

## Then
Known ID returns 200 with jobs sorted by startTime in UI; unknown ID returns 404.

## E1 parity anchor
Existing backend suite has no HTTP 404 technician probe; baseline gap. `TechnicianController.java:28-40`, `TechnicianAvailabilityService.java:44-46`.

## Legacy probe
`TechnicianAvailabilityServiceTest.java`; add HTTP-level or direct service probe without weakening baseline.
