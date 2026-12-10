# Regression Baseline

**LOCKED — IMMUTABLE:** This file records the observed 2026-12-10 baseline and must not be weakened or changed to make a legacy test pass. Human approval is still required for scope and architecture gates.

| Suite | Snapshot | Status |
|---|---|---|
| Backend Maven | 20 tests: 20 passed, 0 failed, 0 skipped | **PASS** |
| Frontend Angular/Jasmine | 23 tests: 23 executed successfully, 0 failures | **PASS** |
| Frontend Angular build | production build completed successfully | **PASS** |
| Pipeline Node tests | 6 tests passed, 0 failed in the captured run | **PASS** |

## Testing pyramid

- Unit/service: `TechnicianAvailabilityServiceTest.java` and Angular reservation service/component specs. Evidence: `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java`, `frontend/src/app/**/*.spec.ts`.
- Integration/controller: `PartReservationControllerTest.java` directly exercises the controller/store with a real in-memory store, not a Spring HTTP context. Evidence: `backend/src/test/java/com/serviceforge/controller/PartReservationControllerTest.java`.
- End-to-end: NEEDS-EVIDENCE; no browser/e2e configuration or Playwright/Cypress suite found.

## Missing scenarios/gap scenarios

1. Add an HTTP-level Spring MockMvc scenario for @Valid DTO field failures, because controller unit tests do not exercise framework validation.
2. Add a technician UI component spec for initial loading, successful booking, and 404/409 error display.
3. Add an end-to-end browser scenario for technician booking and reservation/release across both Angular screens.
4. Add an in-process concurrent booking test because booking uses `synchronized` service logic.
5. Add startup/restart data-reset verification for the process-local store.

**Human approval of scope and architecture gates is required; no agent may approve itself.**
