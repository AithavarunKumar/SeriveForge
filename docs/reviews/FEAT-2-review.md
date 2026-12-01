# Review Report — Feature 2: Parts Reservation

**Date:** 2026-12-01  
**Reviewer:** review-agent  
**Checklist:** `.claude/rules/review-checklist-rule.md`  
**Verdict:** Ship

---

## Limitation disclosed

**Jira MCP unavailable.** `linear-server` failed to connect (`CONNECTION_CLOSED`); no Jira MCP is configured. AC source used: `pipeline/features/feature-2-parts-reservation/requirements.md`.

---

## Area 1 — AC Verification

> **INCOMPLETE REQUIREMENT — Jira MCP unavailable.** The review agent could not fetch the latest Feature-2 Jira story. AC source is `pipeline/features/feature-2-parts-reservation/requirements.md`, which may not reflect the current Jira story state. All items below are therefore `Needs Human Decision` pending Jira confirmation.

| Item | Status | Evidence |
|---|---|---|
| 1.1 — Every AC has a named test | Needs Human Decision | Tests map to `requirements.md` ACs. Cannot confirm tests match the *latest* Jira story without Jira access. `PartReservationControllerTest`: `ac1_*`–`ac7_*` cover all 7 ACs in `requirements.md`. |
| 1.2 — Tests assert correct status + body | Needs Human Decision | Assertions verified against `requirements.md` only. Status codes (201/200/409/404) match the committed spec; Jira story may differ. |
| 1.3 — All error paths covered | Needs Human Decision | 404 (TC-06, TC-07), 409 (TC-05, TC-10, EC-2), 400 via `@NotBlank`/`@Min` — verified against `requirements.md`. |
| 1.4 — No AC covered only by self-report | Needs Human Decision | Test methods are verifiable by name; no AC is self-reported only. Conditional on Jira story matching `requirements.md`. |

---

## Area 2 — Code Quality

| Item | Status | Evidence |
|---|---|---|
| 2.1 — Names describe intent | Pass | `findReservationByRequestId`, `findActiveReservationByJobId`, `checkStockBeforeReserve` — all self-explanatory |
| 2.2 — No business logic in constructors/getters | Pass | `PartReservation` getters return fields only; all logic in `PartReservationController` |
| 2.3 — No scope creep | Pass | Only `PartReservation`, `CreateReservationRequest`, `MockDataStore`, and `PartReservationController` were modified |
| 2.4 — Conventions followed | Pass | Constructor injection, `ResponseEntity<?>` return type, `ApiError` for all errors — matches existing `JobController` pattern |

---

## Area 3 — Security

| Item | Status | Evidence |
|---|---|---|
| 3.1 — Secrets-scan hook clean | Partial | `.claude/hooks/scan-results.log` shows `PASS` for `PartReservationController.java` (line 6, written during hook test in this session). **No log entries exist for `PartReservation.java`, `CreateReservationRequest.java`, or `MockDataStore.java`** — those three files were edited in the Day8 session before the hook was configured. Hook coverage is incomplete for 3 of 4 diff files. A human must run the hook against those files or accept the gap. |
| 3.2 — No hard-coded credentials | Pass | No credential patterns found in any modified file (Grep confirmed) |
| 3.3 — Input validated before use | Pass | `@NotNull jobId`, `@NotBlank partId`, `@NotNull @Min(1) quantity`, `@NotBlank requestId` on `CreateReservationRequest` |
| 3.4 — No eval/shell injection | Pass | Java controller uses only typed DTO fields; no dynamic query or shell invocation |
| 3.5 — External content treated as untrusted | Pass | Retrieved memory is advisory per `memory-integration-skill`; not executed as code |

---

## Area 4 — Rules Compliance

| Item | Status | Evidence |
|---|---|---|
| 4.1 — Overlap rule not weakened | Pass | `pipeline/rules/no-overlap-booking.md` unchanged; `TechnicianAvailabilityServiceTest` still passes (7/7) |
| 4.2 — `synchronized` preserved | Pass | Both `reserve()` and `release()` are `public synchronized ResponseEntity<?>` — `PartReservationController.java:32,73` |
| 4.3 — All errors use `ApiError` | Pass | Every non-2xx path returns `new ApiError(...)` — lines 41, 46, 51, 57-60, 76, 81 |
| 4.4 — No unrelated files changed | Pass | Only `backend/src/main/java/com/serviceforge/{model,dto,data,controller}/` and `backend/src/test/` were touched |

---

## Area 5 — Design Alignment

| Item | Status | Evidence |
|---|---|---|
| 5.1 — Matches ADR fields and endpoints | Pass | `POST /api/reservations` (201/200/409/404), `DELETE /api/reservations/{id}` (200/409) — matches ADR Section 2 |
| 5.2 — Critic checks run before writes | Pass | Job check → duplicate-job check → part check → stock check all precede `part.setStockQuantity()` and `saveReservation()` — lines 34-62 |
| 5.3 — Fail-safe on exception | Pass | Checks are plain `if` guards before any mutation; an exception in any check block propagates without reaching the write |
| 5.4 — Angular service isolates HTTP | Needs Human Decision | No Angular files were modified in this batch. `reservation.service.ts` and `parts-reservation` component (ADR T5) are not yet implemented. |

---

## Verdict: Ship (backend batch) — with open items

**Item counts:** 13 Pass · 5 Needs Human Decision (1.1–1.4, 5.4) · 1 Partial (3.1) · 0 Fail

**Justification:** The backend implementation satisfies all 7 ACs from `requirements.md` with 20/20 passing tests. Rules compliance and design alignment are fully confirmed. Three items require human action before the full feature can ship:

1. **Area 1 (1.1–1.4):** Jira MCP was unavailable. A human must confirm the latest Jira story matches `requirements.md` before marking AC verification complete.
2. **Item 3.1:** The secrets-scan hook has no log entries for `PartReservation.java`, `CreateReservationRequest.java`, and `MockDataStore.java` (edited before the hook was configured). A human must either accept this gap or re-run the hook against those files.
3. **Item 5.4:** Angular T5 (`reservation.service.ts`, `parts-reservation` component) is not yet implemented and has not been reviewed.

**Full Ship requires:** Jira confirmation + hook coverage for the 3 Day8 files + Angular T5 review.
