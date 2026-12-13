# FR-7 — List Reservations

## AC reference
TARGET-AC-011.

## Given
Reservations exist and requests have optional jobId filtering.

## When
GET `/api/reservations` and GET `/api/reservations?jobId={id}`.

## Then
Unfiltered/all and job-filtered lists are 200; only matching job reservations are returned when filtered.

## E1 parity anchor
No dedicated baseline test currently listed. `PartReservationController.java:23-32`, FR-7.

## Legacy probe
Controller direct call and future HTTP query-parameter probe.
