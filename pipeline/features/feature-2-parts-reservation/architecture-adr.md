# ADR — Feature 2: Parts Reservation

## 1. Context

When a job is booked, the required parts must be reserved so they cannot be allocated to
another job. The core risk is a race condition: two concurrent requests can both pass a
"sufficient stock" check before either deducts the quantity, causing over-commitment.
`MockDataStore` has no transaction support, so concurrency control must be enforced at
the service layer, following the same `synchronized` pattern already used in
`TechnicianAvailabilityService.bookJob()`.

---

## 2. Decision

### Angular UI
- New `reservation.service.ts` in `src/app/services/` — all HTTP calls to `/api/reservations`.
- New `parts-reservation` component — displays stock status and reservation result.
- No business logic in components; components render and delegate (existing convention).

### Spring Boot backend
- New `Part` model: `partId`, `name`, `stockQuantity`.
- New `Reservation` model: `reservationId`, `jobId`, `partId`, `quantity`, `userId`,
  `requestId`, `timestamp`, `status` (`ACTIVE` | `RELEASED`).
- New `ReservationCritic` component: validates rules before any reservation is finalized.
- New `ReservationService` with `synchronized` `createReservation()` and
  `releaseReservation()` methods.
- New `ReservationController` at `/api/reservations` returning `ResponseEntity<?>`.
- New DTOs: `CreateReservationRequest` (`@NotNull`/`@NotBlank` following existing DTO
  convention), error responses via existing `ApiError`.

### MockDataStore changes
- Add `List<Part> parts` seeded with 3–5 sample parts.
- Add `List<Reservation> reservations` (empty at startup).
- Add `AtomicLong reservationIdSequence` (following existing `jobIdSequence` pattern).

### Atomic stock checking
`createReservation()` is `synchronized`. The stock check and stock decrement happen
inside the same synchronized block so no second thread can observe "sufficient stock"
between the check and the write.

### Idempotency via requestId
At entry to `createReservation()`, the service searches existing reservations for a
matching `requestId`. If found, it returns the existing reservation with HTTP 200.
If not found, it proceeds with validation and creation.

### Safe release and double-restoration prevention
`releaseReservation()` checks the current status first. If already `RELEASED`, it
returns `409 Conflict` without touching stock. Stock is restored only on the
`ACTIVE → RELEASED` transition, inside the same synchronized block.

### Partial change prevention
Stock deduction and reservation record creation both occur inside the synchronized
method. If any step throws, no changes are written — there is no intermediate state.

### Reservation critic
`ReservationCritic` runs before the reservation is committed. It checks: job exists in
`MockDataStore`, part exists, `quantity > 0`, `requestId` present, stock sufficient.
- If the critic **rejects** (validation failure) → `409` or `422`, reservation not created.
- If the critic throws an **unexpected exception** → treat as rejection (fail-safe),
  reservation not created, stock not decremented.
- **Job notes never override critic rules.** Critic validation always runs regardless
  of any notes or metadata on the job.

---

## 3. Reason

This approach reuses the existing `synchronized` concurrency pattern from Feature 1,
adds no new frameworks, and keeps everything in-memory. It is the simplest solution
that is correct for this boilerplate.

**Alternative considered:** `ConcurrentHashMap.computeIfAbsent` for atomic reservation
insertion. Rejected because it does not protect the separate stock-decrement step
from races without additional locking, introducing more complexity for the same result.

---

## 4. Impact

**Risk:** `synchronized` serializes all reservation requests on one JVM lock. Under high
concurrent load this is a bottleneck.

**Handling:** Acceptable for a training boilerplate with mock data. Document the
limitation in `pipeline/decisions/feature-2-decisions.md`. A production system would
use database-level optimistic locking or atomic transactions.

**Assumption:** `userId` is in the data model but this boilerplate has no authentication.
`userId` will be accepted as a plain string field in the request; it is not validated
against any user store. This is an open question — see `requirements.md` OQ-4.
