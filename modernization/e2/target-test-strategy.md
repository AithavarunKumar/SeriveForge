# Target Test Strategy

## Equivalence testing

Compare legacy and target for FR-1 through FR-9, HTTP statuses/bodies, stock mutation, idempotency and UI behavior. Reuse the locked baseline where applicable; add only missing probes.

## Existing test reuse assessment

- Reuse 20 Maven tests and 23 Angular tests as baseline evidence.
- Reuse 13 reservation controller tests and 7 scheduling service tests.
- Existing Angular reservation component/service specs are reusable; technician component has no spec and is a gap.
- Existing Spring MockMvc integration coverage is absent.
- Existing end-to-end browser coverage is absent.

## NFR testing

No numeric target is invented. Evidence methods:
- Availability: NEEDS-EVIDENCE; no deployment/SLA probe.
- Performance: NEEDS-EVIDENCE; no latency/throughput harness.
- Scalability: probe single-process concurrency and document that restart/reset is not distributed scaling.
- Reliability: verify synchronized mutations under controller concurrency probes.
- Security/privacy: verify no PII pattern in fallback, no auth claims, and no logging/export probe until requirements exist.
- Portability: NEEDS-EVIDENCE; no deployment topology probe.

## Compliance testing

Use source and data-flow probes for candidate PII `customerName`; verify no logs/external export are introduced. Regulatory compliance remains NEEDS-EVIDENCE until classification and control requirements exist.

## Specific measurement methods and probes

| Probe | Method | Existing evidence |
|---|---|---|
| Backend parity | Maven JUnit/Surefire service/controller tests | 20 tests baseline |
| Angular parity | Karma/ChromeHeadless specs and ng build | 23 tests baseline |
| Concurrency | Two threads, last available unit, same job/part | `PartReservationControllerTest.ac7_concurrentRequests...` |
| HTTP contract | Future Spring MockMvc or in-process HTTP probe | gap in locked baseline |
| UI technician gap | Add Jasmine component probe for load/book/error | missing in current suite |
| Restart | Start/stop process and verify seed reset | gap; no production persistence claim |
| E2E | Playwright/Cypress or equivalent browser path | NEEDS-EVIDENCE; no framework introduced |
| NFR | Define probes only after thresholds are supplied | no invented threshold |
