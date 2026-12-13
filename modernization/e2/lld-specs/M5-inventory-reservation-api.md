# LLD M5 — Inventory Reservation API

## Responsibility
Part reads and active/reservation lifecycle; atomic stock decrement/release and idempotency.

## APIs and integrations
GET `/api/parts`, GET `/api/reservations`, POST `/api/reservations`, DELETE `/api/reservations/{id}`.

## Data ownership
Owns Part/Reservation semantic state and stock mutation; Job is referenced by identifier only.

## Internal components
PartController and PartReservationController; reservation validation and synchronization boundary.

## Dependencies
M6, M7. Evidence: `PartReservationController.java:34-97`, AC-1–AC-7.

## Routed module trace
Rewrite with compliance review; tasks T-MOD-004/T-MOD-008; stories ST-005–ST-009.
