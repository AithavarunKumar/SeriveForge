# Rule — Active Reservation Scope (VAR-9)

**Active from:** 2026-12-14
**Triggered by:** any change that modifies part reservation duplicate checks or reservation status handling.

## The rule

An ACTIVE reservation is restricted to the same `(jobId, partId)` pair. The restriction must not block different parts being reserved for the same job.

## Enforcement details

1. Duplicate detection must compare both `jobId` and `partId` and require status `ACTIVE`.
2. A second ACTIVE reservation with a different `requestId` for the same job and part returns `409`.
3. A reservation for a different part on the same job returns `201`.
4. A reservation for the same job and part may be created again after the earlier reservation is `RELEASED`.
5. `requestId` idempotency remains global: the same `requestId` returns the original reservation with `200`, without duplicate stock deduction.

## Verification criteria

- A unit test proves two different parts may be reserved for the same job.
- A unit test proves a duplicate ACTIVE `(jobId, partId)` pair is rejected with `409`.
- A unit test proves a released `(jobId, partId)` pair may be reserved again.
- The implementation remains synchronized around stock checks and mutations.

## Origin

Introduced for VAR-9 after a job-wide ACTIVE reservation check incorrectly blocked valid reservations of additional parts for the same job.
