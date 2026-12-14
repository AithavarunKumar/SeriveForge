# FR-3 — Book Job

## AC reference
Legacy overlap rule plus TARGET-AC-013; no named E1 booking AC exists.

## Given
A technician has an existing job and 45-minute travel buffer.

## When
A new booking overlaps start/end or effective travel buffer.

## Then
Conflict returns 409; unknown technician returns 404; valid fields return 201. Required validation fields fail 400.

## E1 parity anchor
Locked Maven baseline plus `TechnicianAvailabilityServiceTest.java` overlap cases. `no-overlap-booking.md`, `TechnicianAvailabilityService.java:56-75`.

## Legacy probe
Direct service tests and future Spring MockMvc HTTP probe.
