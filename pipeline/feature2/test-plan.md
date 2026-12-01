# Test Plan — Feature 2: Parts Reservation

**Branch:** Day7-guardrails-critics-task  
**Spec:** `pipeline/features/feature-2-parts-reservation/requirements.md`  
**ADR:** `pipeline/features/feature-2-parts-reservation/architecture-adr.md`

---

## Acceptance Criteria Coverage (US-1 – US-4)

| TC | Mapped to | Description | Category | Priority | Effort | Mocks needed |
|---|---|---|---|---|---|---|
| TC-01 | AC-1 | POST with valid jobId + sufficient stock → 201 ACTIVE | Happy path | P1 | 10 min | Real MockDataStore |
| TC-02 | AC-1 | Stock quantity decremented after reservation | Correctness | P1 | 5 min | Real MockDataStore |
| TC-03 | AC-2 | Same requestId sent twice → 200, same reservation returned | Idempotency | P1 | 10 min | Real MockDataStore |
| TC-04 | AC-2 | Same requestId twice → stock decremented exactly once | Correctness | P1 | 5 min | Real MockDataStore |
| TC-05 | AC-3 | Active reservation exists for jobId; different requestId → 409 | Conflict | P1 | 10 min | Real MockDataStore |
| TC-06 | AC-4 | Unknown jobId → 404 with ApiError body | Error path | P1 | 5 min | Real MockDataStore |
| TC-07 | AC-4 | Unknown partId → 404 with ApiError body | Error path | P1 | 5 min | Real MockDataStore |
| TC-08 | AC-5 | DELETE /api/reservations/{id} on ACTIVE → 200, status RELEASED | Release | P1 | 10 min | Real MockDataStore |
| TC-09 | AC-5 | Stock quantity restored after release | Correctness | P1 | 5 min | Real MockDataStore |
| TC-10 | AC-6 | DELETE on already-RELEASED → 409, stock unchanged | Re-release | P1 | 5 min | Real MockDataStore |
| TC-11 | AC-7 | Two concurrent POST for last unit → exactly one 201, one 409 | Concurrency | P1 | 15 min | Real MockDataStore |
| TC-12 | AC-7 | Total reserved never exceeds available stock after concurrency test | Correctness | P1 | 5 min | Real MockDataStore |

---

## Edge Case Coverage (EC-1 – EC-10)

| EC | Description | Expected | TC | Priority |
|---|---|---|---|---|
| EC-1 | Partial stock — only some parts available | Treated as open question; zero-stock path covered | TC-13 | P2 |
| EC-2 | Zero stock for required part | 409 Conflict, stock unchanged | TC-14 | P1 |
| EC-3 | Concurrent requests for same part (last unit) | Exactly one 201, other 409; no over-commit | TC-11 | P1 |
| EC-4 | requestId absent from request | 400 Bad Request (@NotBlank validation) | TC-15 | P1 |
| EC-5 | jobId refers to job not in MockDataStore | 404 Not Found | TC-06 | P1 |
| EC-6 | ReservationCritic throws unexpected exception | Fail-safe: 409, no stock decrement (ADR S5) | TC-16 | P1 |
| EC-7 | Job notes attempt to bypass critic rules | Critic still runs; job notes have no effect | TC-17 | P2 |
| EC-8 | RELEASED reservation released again | 409 Conflict, stock not restored twice | TC-10 | P1 |
| EC-9 | requestId repeated (idempotency) | 200 with original reservation, stock unchanged | TC-03/04 | P1 |
| EC-10 | DELETE on non-existent reservationId | 404 Not Found | TC-18 | P1 |

---

## Cross-Cutting Checks

| # | Category | Description | TC |
|---|---|---|---|
| CC-1 | Contract | All HTTP status codes match spec: 201, 200, 409, 404, 400 | TC-01–TC-18 |
| CC-2 | Correctness | Stock counts correct after every operation including rollback | TC-02, TC-04, TC-09, TC-11 |
| CC-3 | Security / Bypass | Job notes cannot override critic; requestId missing → rejected | TC-15, TC-17 |
| CC-4 | Integration | End-to-end: POST reservation → verify stock → DELETE → verify stock restored | TC-08, TC-09 |

---

## Out-of-Scope Risk — Feature 1 Overlap Bug

The overlap-detection bug introduced in Feature 1 (a booking at an identical start-time passes when it should not) is **out of scope** for this test plan. It is tracked under `pipeline/rules/no-overlap-booking.md`. Feature 2 tests do not depend on or fix it.

---

## Pipeline Integration

Run after any edit to `backend/src/main/java/com/serviceforge/controller/PartReservation*.java`:

```
cd backend && mvn test -Dtest=PartReservationControllerTest -q
```

PostToolUse hook can be configured in `.claude/settings.json` to run this automatically when Java files are saved.

---

## Time Log (Actual vs Estimated)

| Phase | Estimated | Actual |
|---|---|---|
| Test plan writing | 30 min | 25 min |
| Controller fixes (idempotency, DELETE, AC-3) | 45 min | 40 min |
| Test file implementation | 45 min | 50 min |
| Test execution + debugging | 20 min | 7 min (0 failures) |
| **Total** | **140 min** | **122 min** |

---

## AI-Use Log

| Step | AI contribution | Human oversight |
|---|---|---|
| Test plan | Generated from requirements.md + ADR | Reviewed against kata deliverables |
| Controller fix | Added idempotency, DELETE, AC-3 based on spec | Verified no weakening of ACs |
| Test file | Generated test cases mapped to each AC | Executed and results verified |
