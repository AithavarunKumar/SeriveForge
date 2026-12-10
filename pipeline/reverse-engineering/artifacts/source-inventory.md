# Source Inventory

**Method:** deterministic file census + line counts from the repository working tree. Generated 2026-12-10.

- Files scanned under legacy/application roots: **80**
- Total counted lines: **6963**
- File counts by extension: `css`=4, `html`=4, `java`=17, `js`=25, `md`=12, `properties`=1, `ts`=17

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
| `backend/src/main/java/com/serviceforge/controller/PartReservationController.java` | 110 | java |
| `backend/src/main/java/com/serviceforge/controller/TechnicianController.java` | 46 | java |
| `backend/src/main/java/com/serviceforge/data/MockDataStore.java` | 125 | java |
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
| `backend/src/test/java/com/serviceforge/controller/PartReservationControllerTest.java` | 208 | java |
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
| `frontend/src/app/parts-reservation/parts-reservation.component.html` | 109 | html |
| `frontend/src/app/parts-reservation/parts-reservation.component.spec.ts` | 543 | ts |
| `frontend/src/app/parts-reservation/parts-reservation.component.ts` | 178 | ts |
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
| `pipeline/decisions/feature-1-decisions.md` | 18 | md |
| `pipeline/feature2/test-plan.md` | 93 | md |
| `pipeline/features/feature-1-technician-availability.md` | 29 | md |
| `pipeline/features/feature-2-parts-reservation/agent-blueprint.md` | 48 | md |
| `pipeline/features/feature-2-parts-reservation/architecture-adr.md` | 91 | md |
| `pipeline/features/feature-2-parts-reservation/design-review.md` | 62 | md |
| `pipeline/features/feature-2-parts-reservation/implementation-plan.md` | 20 | md |
| `pipeline/features/feature-2-parts-reservation/memory-architecture.md` | 60 | md |
| `pipeline/features/feature-2-parts-reservation/requirements.md` | 85 | md |
| `pipeline/features/feature-2-parts-reservation/ui-spec.md` | 143 | md |
| `pipeline/guardrails/guardrails.js` | 55 | js |
| `pipeline/guardrails/guardrails.test.js` | 37 | js |
| `pipeline/guardrails/reserve-part-guard.js` | 47 | js |
| `pipeline/guardrails/reserve-part-guard.test.js` | 54 | js |
| `pipeline/guardrails/retry-guard.js` | 248 | js |
| `pipeline/guardrails/retry-guard.test.js` | 254 | js |
| `pipeline/orchestration.md` | 150 | md |
| `pipeline/orchestrator.js` | 334 | js |
| `pipeline/orchestrator.test.js` | 311 | js |
| `pipeline/reverse-engineering/reverse-engineering.js` | 409 | js |
| `pipeline/rules/no-overlap-booking.md` | 30 | md |
| `pipeline/run-command.js` | 73 | js |
| `pipeline/run-command.test.js` | 127 | js |
| `pipeline/token-tracker.js` | 61 | js |
| `pipeline/token-tracker.test.js` | 65 | js |
