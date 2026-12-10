# As-Is Architecture — Nine Sections

## 1. Business architecture
Scheduling and parts allocation are two domain capabilities: technician/job scheduling and inventory reservation/release. Evidence: `frontend/src/app/app.component.html:1-6`, `MockDataStore.java:31-57`

## 2. System context
The Angular browser UI calls a Spring Boot REST backend over HTTP. There are no external systems established as source dependencies. Evidence: `frontend/src/app/services/**`, `backend/src/main/java/com/serviceforge/controller/**`

## 3. Container architecture
Containers are logical: Angular SPA, Spring Boot application, process-local mock store. No physical deployment container evidence. Evidence: `app.module.ts:1-26`, `ServiceForgeApplication.java`, `MockDataStore.java:21-28`

## 4. Component architecture
Frontend components and HTTP services; backend controllers, availability service, and store. Evidence: `app.module.ts:1-26`, `TechnicianController.java`, `TechnicianAvailabilityService.java`, `MockDataStore.java`

## 5. Technology stack
Java 17, Spring Boot 3.2.5, Jakarta validation, Angular 17.3, TypeScript 5.4, RxJS 7.8. Evidence: `backend/pom.xml:7-18`, `frontend/package.json:10-27`

## 6. Security architecture
No authentication/authorization found. CORS permits localhost:4200. Secrets/NFR evidence is NEEDS-EVIDENCE pending external scanners. Evidence: `backend/src/main/resources/application.properties:1-4`

## 7. Data architecture
In-memory lists and atomic sequences in `MockDataStore`; no database. Reservation and stock are mutated together within synchronized methods. Evidence: `MockDataStore.java:21-28,72-101`, `PartReservationController.java:34-97`

## 8. CI/CD architecture
NEEDS-EVIDENCE: repository source has build/test files, but no CI pipeline artifacts establishing deployment or approval stages were identified.

## 9. Cross-cutting concerns
Validation, CORS, error bodies, synchronized mutation, RxJS UI subscription cleanup, loading/error state. Evidence: `dto/*.java`, `application.properties`, `ApiError.java`, `parts-reservation.component.ts:20-145`

## Architecture gate

**PENDING HUMAN APPROVAL:** The architecture corpus is not approved until a human reviews this document and the linked evidence.
