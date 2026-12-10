# LLD M3 — Reservation UX

## Responsibility
Render jobs/parts/reservations, submit and release reservations, retain requestId on retry.

## APIs and integrations
GET jobs/parts/reservations; POST reservations; DELETE reservations/{id} through ReservationService.

## Data ownership
UI state only: selected IDs, quantity, requestId, loading/error/success state.

## Internal components
PartsReservationComponent and ReservationService.

## Dependencies
M5, M7. Evidence: `parts-reservation.component.ts:20-145`, `reservation.service.ts:10-39`.

## Routed module trace
Rewrite; tasks T-MOD-008; stories ST-005–ST-009.
