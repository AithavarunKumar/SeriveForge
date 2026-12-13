# Target Architecture

## Approval status

**NEEDS-HUMAN-APPROVAL** — architecture validation has not replaced explicit human approval.

## Evidence basis

- E1 scope: `pipeline/reverse-engineering/artifacts/functional-requirements.md`
- E1 code graph: `pipeline/reverse-engineering/artifacts/code-graph.md`
- Dependencies: `pipeline/reverse-engineering/artifacts/dependency-map.md`
- NFR baseline: `pipeline/reverse-engineering/artifacts/nfr-baseline.md`
- Compliance: `pipeline/reverse-engineering/artifacts/compliance-map.md`
- Regression baseline: `pipeline/reverse-engineering/artifacts/regression-baseline.md`
- As-is architecture: `pipeline/reverse-engineering/artifacts/as-is-architecture.md`

## 1. Business architecture

Preserve two bounded capabilities: technician scheduling and inventory reservation. Technician scheduling owns Technician, Job and overlap policy. Inventory reservation owns Part, reservation lifecycle and stock mutations; it references the scheduling Job identifier without owning Job data.

## 2. System context

The browser SPA remains the primary user interface and calls REST APIs over HTTP. External systems are NEEDS-EVIDENCE; no external integration is introduced.

## 3. Container architecture

- **Frontend SPA**: Angular 17 shell with technician and reservation screens.
- **Backend API**: Spring Boot 3.2.5 modular monolith.
- **Process data adapter**: in-memory MockDataStore only during modernization parity; no database dependency added.
- **Legacy facade**: REST contract preserved for routing and parity.

## 4. Component architecture

| Component | Responsibility | Data ownership | Dependencies |
|---|---|---|---|
| M1 Angular Shell | Bootstrap, route/screen composition | UI state only | M2, M3 |
| M2 Technician UX | Technician/job display and booking UI | View state only | HTTP API, M7 |
| M3 Reservation UX | Job/part/reservation UI and idempotency retry state | View state; requestId | HTTP API, M7 |
| M4 Scheduling API | Technician/job REST, booking overlap policy | Technician and Job read/write | M6, M7 |
| M5 Inventory Reservation API | Parts/reservation REST, stock mutation rules | Part and reservation read/write | M6, M7 |
| M6 In-memory Data Adapter | Seeded collections and identifiers | Technical process state | none |
| M7 API Contracts | DTO/validation/error contracts | Transfer shapes only | M4/M5 consumers |

## 5. Technology stack

Retain Java 17, Spring Boot 3.2.5, Angular 17.3, TypeScript 5.4 and RxJS 7.8. No new framework or database is selected. Target choices require only boundaries around existing components.

## 6. Security architecture

Authentication and authorization remain NEEDS-EVIDENCE. Preserve CORS localhost origin for the legacy environment. Customer and job identifiers must not be logged; external integration, secret handling and authorization controls are not claimed.

## 7. Data architecture

Scheduling and inventory remain process-local collections behind M6. M4 owns Job/Technician semantics; M5 owns Part/Reservation semantics. `requestId` is an idempotency key. Stock decrement/release operations remain atomic within the process boundary. Production persistence migration is explicitly deferred.

## 8. CI/CD architecture

Reuse existing Maven, Angular and Node test commands. No CI deployment pipeline is evidenced; pipeline/deployment topology remains NEEDS-EVIDENCE. Changes must pass locked parity baseline before merge.

## 9. Cross-cutting concerns

Validation, ApiError responses, CORS, synchronized mutation, RxJS cleanup and loading/error state are preserved. Telemetry, auth and real persistence are unresolved assumptions.

## Per-component NFR budgets

No numeric latency, throughput or availability target is invented.

| Component | Availability | Performance | Scalability | Security/privacy | Testability |
|---|---|---|---|---|---|
| M1 | NEEDS-EVIDENCE | NEEDS-EVIDENCE | no new target beyond SPA | no privilege claim | Angular build/specs |
| M2 | NEEDS-EVIDENCE | NEEDS-EVIDENCE | no target beyond existing calls | customerName handling not logged | unit gap currently; legacy probe needed |
| M3 | NEEDS-EVIDENCE | NEEDS-EVIDENCE | no target beyond existing calls | requestId and job/part IDs isolated | existing Jasmine specs |
| M4 | NEEDS-EVIDENCE | NEEDS-EVIDENCE | process-local; no scale target | no auth claim | backend service tests |
| M5 | NEEDS-EVIDENCE | NEEDS-EVIDENCE | synchronized process mutation | stock/requestId data only process-local | controller tests + concurrency probe |
| M6 | NEEDS-EVIDENCE | NEEDS-EVIDENCE | process restart reset | no external PII flow | seed and reset probes |
| M7 | NEEDS-EVIDENCE | NEEDS-EVIDENCE | stateless DTO shape | validation before mutation | HTTP contract probes |

## E1 NFR crosswalk

| E1 NFR | Target treatment | Evidence/status |
|---|---|---|
| Availability | No module claims a numeric target; deployment/SLA probe is required | NEEDS-EVIDENCE |
| Performance | No latency/throughput target invented | NEEDS-EVIDENCE |
| Scalability | Process-local adapter remains a constraint; no horizontal scaling claim | source evidence |
| Reliability | Preserve synchronized mutation and existing regression parity; distributed reliability not claimed | source evidence |
| Security | No authentication/authorization implementation is claimed | NEEDS-EVIDENCE |
| Privacy | Candidate customerName flow is kept in memory and excluded from logs/export design | NEEDS-EVIDENCE for classification |
| Maintainability | Bounded M1–M7 responsibilities and constructor/service conventions | source evidence |
| Portability | No deployment topology or platform portability target invented | NEEDS-EVIDENCE |
| Testability | Reuse existing Maven/Angular/Node probes and add listed gaps | source evidence |

## PII and isolation design

The legacy PII fallback found no textual PII-pattern matches, but `customerName` is potential personal/business data and is treated as sensitive for design purposes. Every M2/M4 flow keeps it in request memory, excludes it from logs, and has no external export. Classification scope and retention controls remain NEEDS-EVIDENCE.

## Risks and assumptions

1. **Process-local state** cannot survive restart or scale horizontally. Keep the target adapter but mark persistence migration as a separate approved decision.
2. **No authentication/authorization** is evidenced. Do not claim it is secure; add auth/compliance tasks only after requirements exist.
3. **PII classification** is unresolved beyond pattern fallback.
4. **End-to-end and production NFR measurement** are unavailable.

## Hard-failure rule

Any proposed target capability not traceable to FR-1 through FR-9 or a new explicitly prefixed target-only AC is rejected.
