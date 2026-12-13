# NFR Baseline

| Attribute | Measured/observed target | Evidence/status |
|---|---|---|
| Availability | NEEDS-EVIDENCE; no SLA or deployment target found | no production deployment manifests |
| Performance | NEEDS-EVIDENCE; no latency/throughput SLO found | no benchmark harness found |
| Scalability | Process-local in-memory collections; concurrent safety only on selected mutation methods | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:21-28`, `...TechnicianAvailabilityService.java:56-75`, `...PartReservationController.java:34-70` |
| Reliability | Synchronized booking/reservation mutations reduce single-process races | source evidence above |
| Security | No authentication/authorization observed in HTTP mappings | `backend/src/main/java/com/serviceforge/controller/**` |
| Privacy | PII-pattern fallback completed; no secrets scanner is available | `cve-sast-secrets-report.md` |
| Maintainability | Legacy/test source is package-separated and constructor-injected | `backend/src/main/java/com/serviceforge/controller/**`, `backend/pom.xml` |
| Portability | NEEDS-EVIDENCE | no deployment topology evidence |
| Testability | Backend unit/controller tests and Angular Jasmine specs exist | `backend/src/test/**`, `frontend/src/**/*.spec.ts` |
