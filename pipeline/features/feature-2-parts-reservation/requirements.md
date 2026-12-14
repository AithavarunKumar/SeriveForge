# Feature 2 — Parts Reservation

| Field | Value |
|---|---|
| **Status** | Candidate — draft requirements, not yet implemented |
| **One-line intent** | When a job is successfully scheduled, check part stock and reserve required quantities for that job |
| **Depends on** | Feature 1 decision: "every booked job is confirmed via `POST /api/jobs`" — reservation is triggered only after a booking is accepted |
| **In scope** | Reserve parts for a booked job; query reservation status; release a reservation; idempotent reservation via `requestId` |
| **Out of scope** | Backorder / procurement workflows; partial reservation (open question); modifying Feature 1 scheduling logic |
| **Definition of Done** | See acceptance criteria below |

---

## User Stories

**US-1** — As a dispatcher, I can reserve parts for a booked job so they cannot be allocated to another job. *(Trigger mechanism — automatic vs. explicit API call — is an open question; see OQ-4.)*

**US-2** — As a dispatcher, I can query the reservation status for a job and see which parts are ACTIVE or RELEASED.

**US-3** — As a dispatcher, when a job is cancelled, the system releases the reserved parts back to stock.

**US-4** — As a dispatcher, retrying a reservation request with the same `requestId` returns the original result without double-deducting stock.

---

## Acceptance Criteria

**AC-1 — Happy path**
- Given a valid `jobId` and parts with sufficient stock, `POST /api/reservations` returns `201` with status `ACTIVE` and updated stock counts.

**AC-2 — Idempotency**
- Given the same `requestId` is sent twice, the second call returns `200` with the original reservation; stock is not decremented twice.

**AC-3 — Duplicate job/part reservation**
- Given an ACTIVE reservation already exists for the same `jobId` and `partId`, a new request (different `requestId`) returns `409 Conflict`.
- Different parts may each be reserved actively for the same `jobId`.

**AC-4 — Invalid IDs**
- Given an unknown `jobId` or `partId`, the API returns `404` with an `ApiError` body.

**AC-5 — Release**
- Given an ACTIVE reservation, `DELETE /api/reservations/{id}` sets status to `RELEASED` and restores stock quantities.

**AC-6 — Re-release**
- Calling `DELETE` on an already-RELEASED reservation returns `409`; stock is not double-restored.

**AC-7 — Concurrency atomicity**
- Given two simultaneous `POST /api/reservations` requests for the same part with only enough stock for one, exactly one succeeds with `201` and the other returns `409`; total reserved quantity never exceeds available stock.

---

## Edge Cases

| Scenario | Expected behaviour | Status |
|---|---|---|
| Partial stock (some parts available, others not) | **Open question** — all-or-nothing vs. partial | ❓ |
| Zero stock for any required part | **Open question** — reject reservation or allow with warning | ❓ |
| Concurrent requests for the same part | Must be atomic; no over-commit | Confirmed |
| `requestId` absent from request | Return `400 Bad Request` | Confirmed |
| `jobId` refers to a job not yet booked in Feature 1 | Return `404` | Confirmed |

---

## Dependencies on Feature 1

- Reservation is only valid for a `jobId` that exists in `MockDataStore` (created by `POST /api/jobs`).
- The 45-minute travel buffer (Feature 1 decision) is not re-evaluated here; this feature does not reschedule jobs.
- The overlap-detection bug in Feature 1 is out of scope for this feature to fix.

---

## Success Metrics

- Zero instances of the same part being double-reserved for concurrent requests.
- `requestId`-based idempotency verified by tester agent.
- All `404` / `409` / `400` error paths covered by tests.

---

## Open Questions

1. **Partial stock** — if 3 of 5 required parts are in stock, should the reservation succeed for available parts or fail entirely?
2. **Insufficient stock** — should the API return `409` or a distinct `422 Unprocessable Entity`?
3. **Backorder** — is there any requirement to queue or flag jobs waiting on out-of-stock parts?
4. **Reservation trigger** — should reservation happen automatically on job creation, or as a separate explicit `POST /api/reservations` call? The automatic flow is not confirmed; both paths must be evaluated before implementation begins.
