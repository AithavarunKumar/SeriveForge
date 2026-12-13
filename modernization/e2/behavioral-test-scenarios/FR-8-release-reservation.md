# FR-8 — Release Reservation

## AC reference
AC-5 and AC-6.

## Given
An ACTIVE reservation and, separately, an already RELEASED/non-existent reservation.

## When
DELETE each reservation ID.

## Then
ACTIVE becomes RELEASED and stock restores once with 200; re-release returns 409; unknown ID returns 404.

## E1 parity anchor
Locked Maven tests TC-08–TC-10 and TC-18. `pipeline/feature2/test-plan.md`.

## Legacy probe
`PartReservationControllerTest.java` direct release tests.
