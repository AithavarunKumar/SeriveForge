# Feature 4 — VAR-8 Reservation Unexpected Error

| Field | Value |
|---|---|
| **Status** | Bug spec |
| **Linear issue** | VAR-8 |
| **One-line intent** | Prevent the parts reservation UI from reporting an unexpected error when a reservation attempt is invalid or conflicts with backend reservation rules |
| **Depends on** | Feature 2 UI contract (`pipeline/features/feature-2-parts-reservation/ui-spec.md`) — 400/404/409 and network error handling |
| **In scope** | Frontend reservation quantity validation and API error-message mapping for create/reservation flows |
| **Out of scope** | Backend stock, idempotency, reservation or release business logic; new endpoints; unrelated list refresh behavior |
| **Definition of Done** | Quantity must be a positive integer before reservation submission; known HTTP 400/404/409 responses show the applicable visible message; network/5xx responses show the generic unexpected-error message; form values remain unchanged after an error |

## Acceptance Criteria

- **VAR8-AC-1 — Positive-integer quantity:** The Reserve Part action is disabled for quantity values below 1 or that are not whole numbers. An inline validation message explains that quantity must be a positive integer.
- **VAR8-AC-2 — Backend 400:** HTTP 400 displays `ApiError.message` when present.
- **VAR8-AC-3 — Backend 404:** HTTP 404 displays "Job or part not found — please refresh and try again.".
- **VAR8-AC-4 — Backend 409:** HTTP 409 displays `ApiError.message` for insufficient stock or duplicate active reservation.
- **VAR8-AC-5 — Unexpected/network:** HTTP 5xx or status 0/network failures display "An unexpected error occurred — please try again.".
- **VAR8-AC-6 — Error state:** All messages remain in a visible `aria-live="polite"` region and submitted form values are preserved after errors.

## Diagnosed Root Cause

The live unexpected-error state was not caused by the Angular error mapper alone. The running backend process was serving an outdated controller mapping that did not include `GET /api/reservations`; the browser consequently received a CORS/Cross-Origin failure while loading an existing reservation list. The backend source already contains the GET mapping and CORS configuration, but the running process had to be stopped and restarted from rebuilt source.

## Runtime Verification

- `GET /api/reservations?jobId=4` returns `200` with CORS `Access-Control-Allow-Origin: http://localhost:4200`.
- Selecting a job in Angular loads available parts and existing reservations without the unexpected-error message.

## Artifacts this feature touches

- `frontend/src/app/parts-reservation/parts-reservation.component.ts`
- `frontend/src/app/parts-reservation/parts-reservation.component.html`
- `frontend/src/app/parts-reservation/parts-reservation.component.spec.ts`
