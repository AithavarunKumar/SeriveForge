# PR Review — Feature 2: Parts Reservation

**PR:** #11 — "Day10 feature2 UI implementation"  
**URL:** https://github.com/AithavarunKumar/SeriveForge/pull/11  
**Branch:** `Day10-Feature2-UI-implementation` → `main`  
**Reviewer:** review-agent  
**Checklist:** `.claude/rules/review-checklist-rule.md`  
**Review method:** GitHub MCP (`mcp__github__get_pull_request_files` + `mcp__github__create_pull_request_review`)

---

## Limitation disclosed

**Jira MCP unavailable** (linear-server CONNECTION_CLOSED). AC source: `pipeline/features/feature-2-parts-reservation/requirements.md`.

---

## Area 1 — AC Verification

| Item | Status | Evidence |
|---|---|---|
| 1.1 — Every AC has a named test | Needs Human Decision | Tests map to `requirements.md` ACs (`ac1_*`–`ac7_*`). Cannot verify against latest Jira story. |
| 1.2 — Tests assert correct HTTP status + body | Needs Human Decision | Assertions verified against `requirements.md`; Jira story not fetched. |
| 1.3 — All error paths covered | Needs Human Decision | 404 (TC-06, TC-07), 409 (TC-05, TC-10, EC-2), 400 via validation covered. |
| 1.4 — No AC covered only by self-report | Needs Human Decision | All ACs have named test methods. Conditional on Jira matching `requirements.md`. |

---

## Area 2 — Code Quality

| Item | Status | Evidence |
|---|---|---|
| 2.1 — Names describe intent | Pass | `findReservationByRequestId`, `findActiveReservationByJobId` — self-explanatory |
| 2.2 — No business logic in constructors/getters | Pass | All logic in controller methods only |
| 2.3 — No scope creep | **Fail** | `GET /api/reservations` (`getReservations` method, `PartReservationController.java` line 37) is not in the Feature 2 spec or ADR. The ADR defines only POST + DELETE. This is undocumented scope addition. |
| 2.4 — Conventions followed | Pass | Constructor injection, `ResponseEntity<?>`, `ApiError` on errors — consistent with `JobController` |

**Fail finding:** `PartReservationController.java` line 37 — `GET /api/reservations` endpoint not in spec.

---

## Area 3 — Security

| Item | Status | Evidence |
|---|---|---|
| 3.1 — Secrets-scan hook clean | Partial | `scan-results.log` shows PASS for `PartReservationController.java` (hook test run). No log entries for `PartReservation.java`, `CreateReservationRequest.java`, `MockDataStore.java` — edited before hook was configured. |
| 3.2 — No hard-coded credentials | Pass | No credential patterns in any modified file |
| 3.3 — Input validated before use | Pass | `@NotNull jobId`, `@NotBlank partId`, `@NotNull @Min(1) quantity`, `@NotBlank requestId` |
| 3.4 — No eval/shell injection | Pass | No dynamic queries or shell calls |
| 3.5 — External content treated as untrusted | Pass | Memory is advisory only |

---

## Area 4 — Rules Compliance

| Item | Status | Evidence |
|---|---|---|
| 4.1 — Overlap rule not weakened | Pass | `no-overlap-booking.md` unchanged; Feature 1 tests still pass (7/7) |
| 4.2 — `synchronized` preserved | Pass | `reserve()` and `release()` both have `public synchronized ResponseEntity<?>` — lines 54, 73 |
| 4.3 — All errors use `ApiError` | Pass | Every non-2xx path returns `new ApiError(...)` |
| 4.4 — No unrelated files changed | Pass | Only `backend/src/`, `frontend/src/`, `pipeline/`, `.claude/` modified |

---

## Area 5 — Design Alignment

| Item | Status | Evidence |
|---|---|---|
| 5.1 — Matches ADR fields and endpoints | **Fail** | ADR Section 2 specifies POST `/api/reservations` and DELETE `/api/reservations/{id}` only. The implemented `GET /api/reservations` is not in the ADR. |
| 5.2 — Critic checks run before writes | Pass | Job check → duplicate check → part check → stock check all precede `setStockQuantity()` and `saveReservation()` |
| 5.3 — Fail-safe on exception | Pass | All checks are plain `if` guards before mutations |
| 5.4 — Angular service isolates HTTP | Needs Human Decision | `reservation.service.ts` added; component review pending |

---

## Verdict: No-Ship

**Item counts:** 10 Pass · 5 Needs Human Decision · 1 Partial · 2 Fail

**Justification:** Two Fail items block Ship:
1. **2.3 / 5.1** — `GET /api/reservations` was added without spec or ADR coverage. This is undocumented scope creep. The endpoint must either be added to the ADR + spec, or removed before Ship.

**Required before Ship:**
- Document `GET /api/reservations` in the ADR (or remove it)
- Jira AC confirmation (Jira MCP unavailable)
- Hook coverage for 3 Day8 files

---

## Inline comments (pending submission to GitHub)

These would be submitted via `mcp__github__create_pull_request_review`:

**Comment 1** — `PartReservationController.java` line 37:
> `GET /api/reservations` is not defined in the Feature 2 ADR (`architecture-adr.md`) or spec (`requirements.md`). The ADR specifies only `POST /api/reservations` and `DELETE /api/reservations/{id}`. Please either add this endpoint to the ADR with its rationale, or remove it to avoid undocumented scope creep (Checklist item 2.3).

**Comment 2** — `PartReservationController.java` line 54:
> ✅ `public synchronized ResponseEntity<?> reserve(...)` — synchronized keyword correctly preserved per rules compliance item 4.2 and the concurrency requirement in the ADR.

**Review status:** Awaiting human approval to submit to GitHub via `mcp__github__create_pull_request_review`.
