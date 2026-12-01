# Implementation Plan — Feature 2: Parts Reservation

Human approval of `architecture-adr.md` and `design-review.md` is required before any
task below is started.

| Task ID / Task | Owner | Depends on | Output | Estimate | Done check |
|---|---|---|---|---|---|
| **T1** — `Part` + `Reservation` models; MockDataStore seed | developer-agent | ADR approved | `Part.java`, `Reservation.java` (all ADR fields), MockDataStore seeded with 3+ parts | 1 h | Fields match ADR data model; MockDataStore seeds without error; `getAllParts()` returns seeded list |
| **T2** — `ReservationCritic` + `ReservationService.createReservation()` ⚠️ _highest risk_ | developer-agent | T1, `userId` open question resolved | `ReservationCritic.java`, `synchronized createReservation()` with idempotency + stock decrement | 2 h | S1 (last part — one 201, one 409), S2 (zero stock — 409, stock unchanged), S3 (same requestId — second call returns 200, stock decremented once), S5 (critic rejects — no write; critic throws — no write) |
| **T3** — `ReservationService.releaseReservation()` | developer-agent | T2 | `releaseReservation()` with ACTIVE→RELEASED transition guard | 1 h | S4 (first release 200, stock restored; second release 409, stock not changed again); ACTIVE reservation stock is restored exactly once |
| **T4** — `ReservationController` + DTOs | developer-agent | T2, T3 | `POST /api/reservations` (201/200/409/404/400), `DELETE /api/reservations/{id}` (200/409), `ApiError` on all error paths | 1 h | AC-1 through AC-7 from `requirements.md` produce correct HTTP status and body; `requestId` absent → 400 |
| **T5** — Angular `reservation.service.ts` + `parts-reservation` component | developer-agent | T4 | Service isolates HTTP calls; component shows stock status, reservation result, ACTIVE/RELEASED badge, and surfaces API errors to user | 2 h | UI reflects reservation status without business logic in component; booking failure shown to user; no console errors on happy path |
| **T6** — Tester-agent verification | tester-agent | T5, human approval of T4 output | Test report covering all 7 ACs and all 5 design-review scenarios | 1 h | Each AC has a named test; S1–S5 each mapped to a passing test; no test claims an untested path as passing |

**Total estimate:** 8 h

**Highest-risk task:** T2 — atomic stock check + idempotency + critic interaction is the
most complex step and the one most likely to introduce a subtle concurrency bug. The
done check for T2 must be verified by the tester-agent before T3 begins.
