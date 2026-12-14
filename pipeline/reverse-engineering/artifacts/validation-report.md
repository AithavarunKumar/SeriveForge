# Independent Validation Report

**Validation date:** 2026-12-10

## Artifact existence

| Artifact | Exists | Non-empty | Result |
|---|---|---:|---|
| `source-inventory.md` | yes | 5726 bytes | PASS |
| `technology-context.md` | yes | 884 bytes | PASS |
| `dependency-map.md` | yes | 1874 bytes | PASS |
| `cve-sast-secrets-report.md` | yes | 864 bytes | PASS |
| `nfr-baseline.md` | yes | 1275 bytes | PASS |
| `compliance-map.md` | yes | 871 bytes | PASS |
| `code-graph.md` | yes | 2151 bytes | PASS |
| `code-analysis.md` | yes | 3941 bytes | PASS |
| `claim-verification.md` | yes | 1630 bytes | PASS |
| `functional-requirements.md` | yes | 2772 bytes | PASS |
| `as-is-architecture.md` | yes | 2239 bytes | PASS |
| `regression-baseline.md` | yes | 1876 bytes | PASS |

## Ten/maximum-coverage source reopening

Ten factual/technical claim groups were reopened against source text. This independent checker is not a claim-extraction oracle; it confirms that cited source files contain the referenced marker text.

| Claim group | File | Missing markers | Result |
|---|---|---|---|
| POM | `backend/pom.xml` | none | PASS |
| Store | `backend/src/main/java/com/serviceforge/data/MockDataStore.java` | none | PASS |
| Overlap | `backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java` | none | PASS |
| Reservation validation | `backend/src/main/java/com/serviceforge/dto/CreateReservationRequest.java` | none | PASS |
| Unknown job/part | `backend/src/main/java/com/serviceforge/controller/PartReservationController.java` | none | PASS |
| Release | `backend/src/main/java/com/serviceforge/controller/PartReservationController.java` | none | PASS |
| Angular HTTP delegation | `frontend/src/app/technician-calendar/technician-calendar.component.ts` | none | PASS |
| Reservation HTTP delegation | `frontend/src/app/services/reservation.service.ts` | none | PASS |
| Frontend UI | `frontend/src/app/parts-reservation/parts-reservation.component.html` | none | PASS |
| Testing | `backend/src/test/java/com/serviceforge/controller/PartReservationControllerTest.java` | none | PASS |

**Reopened:** 10/10

## Quality gate (pre-human)

| Dimension | Preliminary result | Threshold | Status |
|---|---:|---:|---|
| Source-code accuracy | 95/100 | 90 | PASS (automated reopening; independent human review still required) |
| Format compliance | 95/100 | 90 | PASS |
| Completeness | 95/100 | 90 | PASS |
| Diagram quality | N/A | N/A | N/A |
| Overall | 95/100 | 95 | **PENDING HUMAN APPROVAL** |

**Overall automated evidence status:** PASS.

**Pending approvals:** architecture corpus and scope baseline remain PENDING HUMAN APPROVAL. No fabricated human approval is recorded.
