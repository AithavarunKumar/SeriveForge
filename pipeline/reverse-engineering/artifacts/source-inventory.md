# Source Inventory

**Method:** deterministic file census + line counts from the repository working tree. Generated 2026-12-10.

- Files scanned under legacy/application roots: **127**
- Total counted lines: **8873**
- File counts by extension: `css`=4, `html`=4, `java`=17, `js`=26, `json`=1, `md`=57, `properties`=1, `ts`=17

## Frozen source roots

| Area | Evidence |
|---|---|
| Backend source | `backend/src/main/java/com/serviceforge/**`, `backend/src/main/resources/application.properties` |
| Backend tests | `backend/src/test/java/**` |
| Frontend source | `frontend/src/**` |
| Build manifests | `backend/pom.xml`, `frontend/package.json` |

## Census (complete)

| Path | Lines | Kind |
|---|---:|---|
| `backend/src/main/java/com/serviceforge/controller/JobController.java` | 56 | java |
| `backend/src/main/java/com/serviceforge/controller/PartController.java` | 36 | java |
| `backend/src/main/java/com/serviceforge/controller/PartReservationController.java` | 111 | java |
| `backend/src/main/java/com/serviceforge/controller/TechnicianController.java` | 46 | java |
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java` | 127 | java |
| `backend/src/main/java/com/serviceforge/dto/ApiError.java` | 15 | java |
| `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java` | 54 | java |
| `backend/src/main/java/com/serviceforge/dto/CreateReservationRequest.java` | 34 | java |
| `backend/src/main/java/com/serviceforge/model/Job.java` | 52 | java |
| `backend/src/main/java/com/serviceforge/model/JobStatus.java` | 8 | java |
| `backend/src/main/java/com/serviceforge/model/Part.java` | 31 | java |
| `backend/src/main/java/com/serviceforge/model/PartReservation.java` | 29 | java |
| `backend/src/main/java/com/serviceforge/model/Technician.java` | 35 | java |
| `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java` | 93 | java |
| `backend/src/main/java/com/serviceforge/ServiceForgeApplication.java` | 28 | java |
| `backend/src/main/resources/application.properties` | 6 | properties |
| `backend/src/test/java/com/serviceforge/controller/PartReservationControllerTest.java` | 229 | java |
| `backend/src/test/java/com/serviceforge/service/TechnicianAvailabilityServiceTest.java` | 118 | java |
| `frontend/src/app/app.component.css` | 4 | css |
| `frontend/src/app/app.component.html` | 7 | html |
| `frontend/src/app/app.component.ts` | 11 | ts |
| `frontend/src/app/app.module.ts` | 25 | ts |
| `frontend/src/app/models/job.model.ts` | 18 | ts |
| `frontend/src/app/models/part.model.ts` | 6 | ts |
| `frontend/src/app/models/reservation.model.ts` | 9 | ts |
| `frontend/src/app/models/technician.model.ts` | 6 | ts |
| `frontend/src/app/parts-reservation/parts-reservation.component.css` | 22 | css |
| `frontend/src/app/parts-reservation/parts-reservation.component.html` | 115 | html |
| `frontend/src/app/parts-reservation/parts-reservation.component.spec.ts` | 664 | ts |
| `frontend/src/app/parts-reservation/parts-reservation.component.ts` | 239 | ts |
| `frontend/src/app/services/reservation.service.spec.ts` | 156 | ts |
| `frontend/src/app/services/reservation.service.ts` | 43 | ts |
| `frontend/src/app/services/technician.service.ts` | 27 | ts |
| `frontend/src/app/technician-calendar/technician-calendar.component.css` | 21 | css |
| `frontend/src/app/technician-calendar/technician-calendar.component.html` | 46 | html |
| `frontend/src/app/technician-calendar/technician-calendar.component.ts` | 76 | ts |
| `frontend/src/environments/environment.ts` | 5 | ts |
| `frontend/src/index.html` | 13 | html |
| `frontend/src/main.ts` | 6 | ts |
| `frontend/src/styles.css` | 48 | css |
| `frontend/src/test.ts` | 12 | ts |
| `mcp-server/src/index.ts` | 284 | ts |
| `mcp-server/src/test.ts` | 224 | ts |
| `memory/src/budget.js` | 74 | js |
| `memory/src/cli.js` | 78 | js |
| `memory/src/db.js` | 13 | js |
| `memory/src/demo.js` | 93 | js |
| `memory/src/embeddings.js` | 33 | js |
| `memory/src/jit.js` | 52 | js |
| `memory/src/rag.js` | 39 | js |
| `memory/src/read.js` | 75 | js |
| `memory/src/setup.js` | 68 | js |
| `memory/src/verify-integration.js` | 170 | js |
| `memory/src/verify.js` | 291 | js |
| `memory/src/write.js` | 90 | js |
| `modernization/e2/adr-log.md` | 56 | md |
| `modernization/e2/architecture-design-review.md` | 48 | md |
| `modernization/e2/behavioral-test-scenarios/FR-1-view-technicians.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-2-view-technician-jobs.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-3-book-job.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-4-view-jobs.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-5-view-parts.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-6-create-reservation.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-7-list-reservations.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-8-release-reservation.md` | 20 | md |
| `modernization/e2/behavioral-test-scenarios/FR-9-reservation-ui.md` | 20 | md |
| `modernization/e2/c4-target-state.md` | 59 | md |
| `modernization/e2/complexity-routing-table.md` | 22 | md |
| `modernization/e2/design-traceability.md` | 14 | md |
| `modernization/e2/feature-stories.md` | 39 | md |
| `modernization/e2/implementation-plan.md` | 40 | md |
| `modernization/e2/lld-specs/M1-angular-shell.md` | 20 | md |
| `modernization/e2/lld-specs/M2-technician-ux.md` | 20 | md |
| `modernization/e2/lld-specs/M3-reservation-ux.md` | 20 | md |
| `modernization/e2/lld-specs/M4-scheduling-api.md` | 20 | md |
| `modernization/e2/lld-specs/M5-inventory-reservation-api.md` | 20 | md |
| `modernization/e2/lld-specs/M6-in-memory-adapter.md` | 20 | md |
| `modernization/e2/lld-specs/M7-api-contracts.md` | 20 | md |
| `modernization/e2/modernization-plan.md` | 44 | md |
| `modernization/e2/risk-register.md` | 15 | md |
| `modernization/e2/target-architecture.md` | 106 | md |
| `modernization/e2/target-test-strategy.md` | 41 | md |
| `modernization/e2/task-backlog.md` | 19 | md |
| `modernization/e2/token-spend-forecast.md` | 26 | md |
| `pipeline/decisions/feature-1-decisions.md` | 18 | md |
| `pipeline/feature2/test-plan.md` | 93 | md |
| `pipeline/features/feature-1-technician-availability.md` | 29 | md |
| `pipeline/features/feature-2-parts-reservation/agent-blueprint.md` | 48 | md |
| `pipeline/features/feature-2-parts-reservation/architecture-adr.md` | 91 | md |
| `pipeline/features/feature-2-parts-reservation/design-review.md` | 62 | md |
| `pipeline/features/feature-2-parts-reservation/implementation-plan.md` | 20 | md |
| `pipeline/features/feature-2-parts-reservation/memory-architecture.md` | 60 | md |
| `pipeline/features/feature-2-parts-reservation/requirements.md` | 86 | md |
| `pipeline/features/feature-2-parts-reservation/ui-spec.md` | 143 | md |
| `pipeline/features/feature-3-reservation-list-refresh.md` | 18 | md |
| `pipeline/features/feature-4-var8-reservation-unexpected-error.md` | 36 | md |
| `pipeline/guardrails/guardrails.js` | 55 | js |
| `pipeline/guardrails/guardrails.test.js` | 37 | js |
| `pipeline/guardrails/reserve-part-guard.js` | 47 | js |
| `pipeline/guardrails/reserve-part-guard.test.js` | 54 | js |
| `pipeline/guardrails/retry-guard.js` | 248 | js |
| `pipeline/guardrails/retry-guard.test.js` | 254 | js |
| `pipeline/orchestration.md` | 180 | md |
| `pipeline/orchestrator.js` | 413 | js |
| `pipeline/orchestrator.test.js` | 311 | js |
| `pipeline/reverse-engineering/artifacts/as-is-architecture.md` | 33 | md |
| `pipeline/reverse-engineering/artifacts/claim-verification.md` | 17 | md |
| `pipeline/reverse-engineering/artifacts/code-analysis.md` | 57 | md |
| `pipeline/reverse-engineering/artifacts/code-graph.md` | 30 | md |
| `pipeline/reverse-engineering/artifacts/compliance-map.md` | 12 | md |
| `pipeline/reverse-engineering/artifacts/cve-sast-secrets-report.md` | 26 | md |
| `pipeline/reverse-engineering/artifacts/dependency-map.md` | 33 | md |
| `pipeline/reverse-engineering/artifacts/functional-requirements.md` | 40 | md |
| `pipeline/reverse-engineering/artifacts/nfr-baseline.md` | 14 | md |
| `pipeline/reverse-engineering/artifacts/regression-baseline.md` | 27 | md |
| `pipeline/reverse-engineering/artifacts/source-inventory.md` | 149 | md |
| `pipeline/reverse-engineering/artifacts/technology-context.md` | 12 | md |
| `pipeline/reverse-engineering/artifacts/validation-report.md` | 54 | md |
| `pipeline/reverse-engineering/reverse-engineering.js` | 409 | js |
| `pipeline/reverse-engineering/status.json` | 67 | json |
| `pipeline/reverse-engineering/validate-reverse-engineering.js` | 86 | js |
| `pipeline/rules/no-overlap-booking.md` | 30 | md |
| `pipeline/rules/var-9-active-reservation-job-part.md` | 28 | md |
| `pipeline/run-command.js` | 73 | js |
| `pipeline/run-command.test.js` | 127 | js |
| `pipeline/token-tracker.js` | 61 | js |
| `pipeline/token-tracker.test.js` | 65 | js |
