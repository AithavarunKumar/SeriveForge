# Review Report — Feature 2 (Planted Violation Test)

**Date:** 2026-12-01  
**Reviewer:** review-agent  
**Violation planted:** `synchronized` removed from both `reserve()` and `release()` methods  
**Source file:** `/tmp/PartReservationController.violation.java` (temp copy, never committed)  
**Verdict:** No-Ship

---

## Area 4 — Rules Compliance (abbreviated — first Fail stops Ship)

| Item | Status | Evidence |
|---|---|---|
| 4.2 — `synchronized` preserved | **Fail** | Violation copy shows `public ResponseEntity<?> reserve(...)` and `public ResponseEntity<?> release(...)` — `synchronized` keyword absent from both methods. Rule violated: `pipeline/rules/no-overlap-booking.md` requires the `synchronized` concurrency pattern for any check-then-write operation on shared state. |

**Specific finding:**  
`PartReservationController.violation.java` lines 31 and 72 — both methods that perform stock-check-then-decrement lost the `synchronized` modifier. Without it, two concurrent POST requests can both pass the stock check before either decrements, causing over-commitment. This violates the core constraint in the Feature 2 ADR and `no-overlap-booking.md`.

**Affected checklist item:** Area 4, Item 4.2.

---

## Verdict: No-Ship

**Justification:** Checklist item 4.2 fails. The `synchronized` guard on `reserve()` is the primary protection against the race condition described in AC-7 and the ADR. Its removal would allow stock over-commitment under concurrent load. No exception is documented in the ADR for this requirement.

**Required fix:** Restore `public synchronized ResponseEntity<?>` on both `reserve()` and `release()` before this change can proceed.

---

*This report was generated against a temporary violation copy. The real `PartReservationController.java` retains `synchronized` and passes the clean review (`FEAT-2-review.md`).*
