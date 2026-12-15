# Feature 2 — Parts Reservation UI

| Field | Value |
|---|---|
| **Status** | Approved |
| **Linear story** | VAR-6 |
| **One-line intent** | Let a service coordinator view available parts for a job, create a part reservation, and release an existing reservation through the Angular UI |
| **Depends on** | Feature 2 ADR decision: `PartReservationController` at `POST /api/reservations` with `requestId`-based idempotency and `synchronized` stock checking, and `DELETE /api/reservations/{id}` for the `ACTIVE → RELEASED` transition — `pipeline/features/feature-2-parts-reservation/architecture-adr.md` |
| **In scope** | Angular `reservation.service.ts` and `parts-reservation` component; UI for browsing parts and their stock quantities; reservation creation form with client-side quantity validation; reservation list with `ACTIVE`/`RELEASED` status badges; confirmation-gated release action; error display for 400, 404, 409, and unexpected server errors; loading and success feedback; accessible labels, keyboard navigation, and ARIA live regions; adding a backend `GET /api/reservations` read-only endpoint (no business logic, no data-model change) so the UI can list existing reservations per job |
| **Out of scope** | Backend business logic changes (stock decrement, idempotency guards, concurrency locks, `ReservationCritic`); any modification to Feature 1 scheduling or booking; backorder or procurement workflows; authentication or user-identity validation; partial-reservation workflows; changing existing backend error-response shapes or status codes; adding any HTTP endpoint beyond the one `GET /api/reservations` read endpoint described in scope |
| **Definition of Done** | All five UI ACs (AC-UI-1 through AC-UI-5) implemented; `reservation.service.ts` isolates all HTTP calls with no business logic; `parts-reservation` component contains no business logic; component and service tests cover the main success path, client-side quantity-validation failure, HTTP 409 insufficient-stock error, HTTP 404 unknown-entity error, and the release flow; existing backend tests continue to pass; every form control has an accessible label; keyboard-only walkthrough of create-and-release flow completes without a mouse |

---

## User Stories

**US-UI-1** — As a service coordinator, I can select a job and browse the parts available for it with current stock quantities, so I know what is on hand before I reserve.

**US-UI-2** — As a service coordinator, I can submit a reservation for a chosen job, part, and quantity, see confirmation with `ACTIVE` status, and know that retrying the same submission will not double-reserve because the UI reuses the same `requestId`.

**US-UI-3** — As a service coordinator, I can view existing reservations for a job, see each one's status, and release an `ACTIVE` reservation after confirming — so parts return to available stock when no longer needed.

---

## Acceptance Criteria

**AC-UI-1 — View parts for a job**
- User selects a job from a list populated by `GET /api/jobs`; each job is identified by its ID and customer name.
- After a job is selected the component calls `GET /api/parts` and displays each part's name, `partId`, and current `stockQuantity`.
- An explicit empty-state message is shown when the parts list is empty.
- User can select a part from the displayed list and enter a quantity.
- The quantity field is validated as a positive integer (value ≥ 1) on the client before the submit button is enabled; a validation error message is surfaced inline, adjacent to the field.

**AC-UI-2 — Create a reservation**
- Submitting the reservation form calls `POST /api/reservations` with the body `{ jobId, partId, quantity, requestId }`.
- A unique `requestId` (UUID) is generated once when the user first edits the form for a reservation attempt, and reused on every retry of that same attempt; it is reset to a new UUID only after a successful reservation completes.
- The submit button is disabled while the HTTP request is in flight (prevents duplicate in-flight requests).
- On HTTP 201: display the returned `reservationId` and `ACTIVE` status badge; call `GET /api/parts` again to refresh displayed stock quantities.
- On HTTP 200 (idempotent repeat): render the returned reservation record identically to a first-time creation response.
- On any error: preserve the user's entered `partId` and `quantity` values in the form so they do not have to re-enter them.

**AC-UI-3 — View and release reservations**
- When a job is selected, the component calls `GET /api/reservations?jobId={jobId}` and displays each reservation's `reservationId`, `jobId`, `partId`, `quantity`, and status badge (`ACTIVE` or `RELEASED`).
- A "Release" action is shown only for reservations with status `ACTIVE`; it is absent for `RELEASED` reservations.
- Clicking "Release" triggers a confirmation step (browser `confirm()` dialog or equivalent inline confirmation) before the HTTP call is made.
- A confirmed release calls `DELETE /api/reservations/{reservationId}`; on HTTP 200 the reservation's status badge updates to `RELEASED` and `GET /api/parts` is called again to refresh stock quantities.

**AC-UI-4 — Error handling**
- HTTP 409 from `POST /api/reservations`: display the `ApiError.message` returned by the backend (covers both "insufficient stock" and "active reservation already exists" cases).
- HTTP 409 from `DELETE /api/reservations/{id}`: display the `ApiError.message` (covers "already RELEASED" case).
- HTTP 404 (unknown job or part): display "Job or part not found — please refresh and try again."
- HTTP 400 (request validation failure): display the `ApiError.message` from the backend.
- Unexpected server error (5xx) or network failure: display "An unexpected error occurred — please try again."
- All error messages are rendered in a visible element in the page; none are written only to the browser console.

**AC-UI-5 — Accessibility and responsive behaviour**
- Every form control (`<select>` for job selection, `<select>` or similar for part selection, `<input>` for quantity) has an associated `<label>` element or an `aria-label` attribute.
- The complete create-reservation and release-reservation flow is operable using keyboard only (Tab, Enter, Space); no action requires a mouse.
- Validation messages and API result messages are placed in an `aria-live="polite"` region so screen readers announce them without requiring focus movement.
- After any confirmation dialog closes, focus returns to a logical element in the main page content.
- The layout renders without horizontal scroll on viewports 320 px wide and above.

---

## Backend API Contracts

The UI calls the endpoints listed below. All requests target the existing backend at `http://localhost:8080` via `environment.apiBaseUrl`.

| Method | Path | Purpose | Success response | Error responses |
|---|---|---|---|---|
| `GET` | `/api/jobs` | List all jobs for job-selection dropdown | `200 Job[]` | — |
| `GET` | `/api/parts` | List all parts with current stock quantities | `200 Part[]` | — |
| `POST` | `/api/reservations` | Create a reservation | `201 PartReservation` (new) or `200 PartReservation` (idempotent repeat) | `400` missing/invalid fields; `404` unknown job or part; `409` duplicate active job reservation or insufficient stock |
| `DELETE` | `/api/reservations/{id}` | Release an ACTIVE reservation | `200 PartReservation` (status = `RELEASED`) | `404` unknown reservation; `409` already RELEASED |
| `GET` | `/api/reservations` | List reservations; supports `?jobId=` query param to filter by job | `200 PartReservation[]` | — |

**Note on `GET /api/reservations`:** this endpoint does not yet exist in `PartReservationController`. The developer must add it as a purely read-only operation: delegate to `MockDataStore.getAllReservations()` with optional `jobId` filter, return `ResponseEntity<List<PartReservation>>`. It must not modify any reservation record, decrement stock, or change any existing endpoint. No new data-model fields are needed.

### Payload shapes (from the already-implemented backend)

**`POST /api/reservations` request body:**
```json
{ "jobId": 1, "partId": "FILTER-OIL-001", "quantity": 2, "requestId": "<uuid>" }
```

**`PartReservation` response object:**
```json
{ "reservationId": 1, "jobId": 1, "partId": "FILTER-OIL-001", "quantity": 2, "requestId": "<uuid>", "status": "ACTIVE" }
```

**`Part` object (item in `GET /api/parts` array):**
```json
{ "partId": "FILTER-OIL-001", "name": "Oil Filter", "stockQuantity": 15 }
```

**`Job` object (item in `GET /api/jobs` array):**
```json
{ "id": 1, "technicianId": 1, "customerName": "Acme Corp", "startTime": "2026-07-10T09:00:00", "endTime": "2026-07-10T11:00:00", "status": "SCHEDULED" }
```

**`ApiError` body (all 400/404/409 responses):**
```json
{ "message": "<human-readable error description>" }
```

---

## Angular Implementation Notes

Follow the conventions established by `TechnicianService` and `TechnicianCalendarComponent`.

| Convention | Required behaviour |
|---|---|
| Service class | `@Injectable({ providedIn: 'root' })`; constructor-injected `HttpClient`; every method returns `Observable<T>`; `environment.apiBaseUrl` for base URL; no subscribe calls inside the service |
| Component data-loading | `ngOnInit` triggers initial load; all HTTP calls delegated to the service; component subscribes and unsubscribes cleanly (use `takeUntilDestroyed` or manual `unsubscribe` in `ngOnDestroy`) |
| Error handling in component | `error` callback in `subscribe()` reads `err?.error?.message ?? 'An unexpected error occurred — please try again.'`; never surface raw HTTP error objects to the template |
| Loading state | Boolean `isLoading` property toggled to `true` before each API call and `false` in both `next` and `error` callbacks; submit and release buttons bound to `[disabled]="isLoading"` |
| `requestId` lifecycle | Generate with `crypto.randomUUID()` when the user first modifies the reservation form; reuse the same value on retry; reset to a new UUID only after HTTP 201 or HTTP 200 is received |
| In-scope backend addition | Add `GET /api/reservations` to `PartReservationController` before or alongside the UI work so integration can be verified end-to-end |
| Module registration | Declare `PartsReservationComponent` in `AppModule.declarations` and add it to the app template so it is reachable |
| Model files | Add TypeScript interfaces to `src/app/models/`: `part.model.ts` for `Part`, `reservation.model.ts` for `PartReservation`; reuse the existing `job.model.ts` `Job` interface |

---

## Artifacts this feature touches

**New files (developer):**
- `frontend/src/app/models/part.model.ts` — `Part` TypeScript interface
- `frontend/src/app/models/reservation.model.ts` — `PartReservation` TypeScript interface
- `frontend/src/app/services/reservation.service.ts` — HTTP service for parts, jobs, and reservations; exports `CreateReservationRequest`
- `frontend/src/app/parts-reservation/parts-reservation.component.ts` — component logic: job/part/reservation state, form submission, release, `requestId` lifecycle
- `frontend/src/app/parts-reservation/parts-reservation.component.html` — template: job selector, parts table, reservation form, reservations table with status badges
- `frontend/src/app/parts-reservation/parts-reservation.component.css` — badge, error, success, and responsive table wrapper styles

**Modified files (developer):**
- `frontend/src/app/app.module.ts` — added `PartsReservationComponent` to declarations
- `frontend/src/app/app.component.html` — added `<app-parts-reservation>` below calendar; updated subtitle
- `backend/src/main/java/com/serviceforge/controller/PartReservationController.java` — added read-only `GET /api/reservations` with optional `?jobId=` filter

**Pending (tester):**
- `frontend/src/app/services/reservation.service.spec.ts`
- `frontend/src/app/parts-reservation/parts-reservation.component.spec.ts`
