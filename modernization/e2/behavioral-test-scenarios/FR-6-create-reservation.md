# FR-6 — Create Reservation

## AC reference
AC-1, AC-2, AC-3, AC-4, AC-7.

## Given
A valid job, existing part and sufficient stock; idempotency and conflict cases are available.

## When
POST valid, repeated requestId, duplicate active job, unknown IDs or last-unit concurrent requests.

## Then
201 ACTIVE/decrement; 200 original; 409 duplicate/stock; 404 unknown IDs; exactly one concurrent success and one 409.

## E1 parity anchor
Locked Maven `PartReservationControllerTest` cases TC-01–TC-07 and TC-11/12. `pipeline/feature2/test-plan.md`.

## Legacy probe
`backend/src/test/java/com/serviceforge/controller/PartReservationControllerTest.java`.
