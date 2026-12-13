# Feature 3 — Reservation List Refresh

| Field | Value |
|---|---|
| **Status** | Candidate-built / in progress |
| **Linear story** | VAR-7 |
| **One-line intent** | Keep the existing-reservations list accurate and visibly resilient after a successful part reservation and during later refreshes |
| **Depends on** | Feature 2 UI contract (`pipeline/features/feature-2-parts-reservation/ui-spec.md`) and backend `GET /api/reservations?jobId={jobId}` contract; in particular, successful reservation creation must refresh the selected job's reservation view |
| **In scope** | Frontend reservation retrieval state; filtering returned reservations to the selected job; separate loading and error feedback for reservation retrieval; preventing retrieval failures from being rendered as an empty-result state |
| **Out of scope** | Backend reservation creation, stock, idempotency, release behavior, data-model changes, or the creation of additional HTTP endpoints |
| **Definition of Done** | After a successful reservation, the existing reservations view reloads for the selected job; retrieved records from other jobs are excluded; while retrieval is pending, `Loading reservations…` is shown; retrieval failure is surfaced through `reservationErrorMessage` and is not rendered as `No reservations for this job` |

## Artifacts this feature touches

- `frontend/src/app/parts-reservation/parts-reservation.component.ts`
- `frontend/src/app/parts-reservation/parts-reservation.component.html`
- `frontend/src/app/parts-reservation/parts-reservation.component.spec.ts`
