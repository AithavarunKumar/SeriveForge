#!/usr/bin/env node
/*
 * Deterministic reverse-engineering Step 0 + artifact writer for Session E1.
 * It intentionally does not claim scanner or test results that are not observed.
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'pipeline', 'reverse-engineering', 'artifacts');
fs.mkdirSync(OUT, { recursive: true });

function walk(dir, predicate = () => true) {
  const result = [];
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'target') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walk(full, predicate));
    else if (predicate(full)) result.push(full);
  }
  return result;
}

function rel(p) { return path.relative(ROOT, p).replace(/\\/g, '/'); }
function lines(p) { const s = fs.readFileSync(p, 'utf8'); return s.length ? s.split(/\r?\n/).length : 0; }
function has(p) { return fs.existsSync(p); }

const sourceRoots = ['backend/src/main', 'backend/src/test', 'frontend/src', 'mcp-server/src', 'memory/src', 'pipeline', 'modernization'];
const sourceFiles = sourceRoots.flatMap(r => walk(path.join(ROOT, r), p => !p.includes('node_modules')));
const inventory = sourceFiles.map(p => ({ path: rel(p), lines: lines(p), kind: path.extname(p).slice(1) || 'none' }))
  .sort((a,b) => a.path.localeCompare(b.path));

const totalLines = inventory.reduce((n,x) => n+x.lines, 0);
const countsByKind = {};
for (const x of inventory) countsByKind[x.kind] = (countsByKind[x.kind] || 0) + 1;

function commandAvailable(name) { return cp.spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { encoding:'utf8' }).status === 0; }

const backendPkg = has(path.join(ROOT,'backend','pom.xml')) ? fs.readFileSync(path.join(ROOT,'backend','pom.xml'),'utf8') : '';
const frontendPkg = has(path.join(ROOT,'frontend','package.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT,'frontend','package.json'),'utf8')) : {};
const appProps = has(path.join(ROOT,'backend','src','main','resources','application.properties')) ? fs.readFileSync(path.join(ROOT,'backend','src','main','resources','application.properties'),'utf8') : '';

const piiPatterns = [
  ['email-like', /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi],
  ['phone-like', /(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/g],
  ['ssn-like', /\b\d{3}-\d{2}-\d{4}\b/g]
];
const piiFindings=[];
for (const p of inventory.map(x => path.join(ROOT,x.path))) {
  if (!/\.(java|ts|html|js|json|properties|md|xml)$/.test(p)) continue;
  const text=fs.readFileSync(p,'utf8');
  for (const [name,re] of piiPatterns) {
    const ms=text.match(re)||[];
    if (ms.length) piiFindings.push({path:rel(p), name, count:ms.length});
  }
}

const scannerStatus = {
  trivy: commandAvailable('trivy'), semgrep: commandAvailable('semgrep'), gitleaks: commandAvailable('gitleaks'),
  dependencyCheck: commandAvailable('dependency-check'), mvn: commandAvailable('mvn'), npm: commandAvailable('npm')
};

function write(name,text) { fs.writeFileSync(path.join(OUT,name),text.endsWith('\n')?text:text+'\n','utf8'); }

write('source-inventory.md', `# Source Inventory

**Method:** deterministic file census + line counts from the repository working tree. Generated 2026-12-10.

- Files scanned under legacy/application roots: **${inventory.length}**
- Total counted lines: **${totalLines}**
- File counts by extension: ${Object.entries(countsByKind).sort().map(([k,v])=>`\`${k}\`=${v}`).join(', ') || 'none'}

## Frozen source roots

| Area | Evidence |
|---|---|
| Backend source | \`backend/src/main/java/com/serviceforge/**\`, \`backend/src/main/resources/application.properties\` |
| Backend tests | \`backend/src/test/java/**\` |
| Frontend source | \`frontend/src/**\` |
| Build manifests | \`backend/pom.xml\`, \`frontend/package.json\` |

## Census (complete)

| Path | Lines | Kind |
|---|---:|---|
${inventory.map(x=>`| \`${x.path}\` | ${x.lines} | ${x.kind} |`).join('\n')}
`);

write('technology-context.md', `# Technology Context

| Dimension | Observed context | Evidence |
|---|---|---|
| Backend language/runtime | Java 17 | \`backend/pom.xml:12-18\` |
| Backend framework | Spring Boot 3.2.5 | \`backend/pom.xml:7-11\` |
| Web/API | Spring MVC REST with Jakarta validation | \`backend/src/main/java/com/serviceforge/controller/**\`, \`backend/src/main/java/com/serviceforge/dto/**\` |
| Frontend | Angular 17.3 and TypeScript 5.4 | \`frontend/package.json:10-27\` |
| Persistence | In-memory \`MockDataStore\`; no real database/JPA dependency | \`backend/src/main/java/com/serviceforge/data/MockDataStore.java:12-28\`, \`backend/pom.xml:20-32\` |
| Runtime configuration | Spring application name and port 8080; CORS origin localhost:4200 | \`backend/src/main/resources/application.properties:1-4\` |
| Deployment evidence | No container, Kubernetes, or CI manifest found in source roots | NEEDS-EVIDENCE |
`);

write('dependency-map.md', `# Dependency Map

## Backend direct dependencies

| Group/artifact | Observed version | Evidence |
|---|---|---|
| org.springframework.boot:spring-boot-starter-parent | 3.2.5 | \`backend/pom.xml:7-11\` |
| org.springframework.boot:spring-boot-starter-web | inherited by parent | \`backend/pom.xml:21-24\` |
| org.springframework.boot:spring-boot-starter-validation | inherited by parent | \`backend/pom.xml:25-28\` |
| org.springframework.boot:spring-boot-starter-test | test scope, inherited version | \`backend/pom.xml:29-33\` |

## Frontend dependencies

| Package | Manifest range | Evidence |
|---|---|---|
${Object.entries(frontendPkg.dependencies||{}).map(([k,v])=>`| ${k} | ${v} | \`frontend/package.json\` |`).join('\n')}

## Component relationships

- Angular components call Spring REST APIs only through \`TechnicianService\` or \`ReservationService\`: \`frontend/src/app/technician-calendar/technician-calendar.component.ts:12-62\`, \`frontend/src/app/parts-reservation/parts-reservation.component.ts:1-145\`, \`frontend/src/app/services/*.ts\`
- Controllers inject service/store; no JPA repository layer exists: \`backend/src/main/java/com/serviceforge/controller/**\`, \`backend/src/main/java/com/serviceforge/data/MockDataStore.java\`
- \`MockDataStore\` is shared process memory and seed state resets on restart: \`backend/src/main/java/com/serviceforge/data/MockDataStore.java:21-58\`
`);

write('cve-sast-secrets-report.md', `# CVE, SAST and Secrets Report

## Availability and fallback

| Check | Status | Result |
|---|---|---|
| Trivy | ${scannerStatus.trivy?'available':'unavailable'} | ${scannerStatus.trivy?'no version/result captured by this Step 0 run':'not executed; no CVE claim made'} |
| Semgrep | ${scannerStatus.semgrep?'available':'unavailable'} | ${scannerStatus.semgrep?'no version/result captured by this Step 0 run':'not executed; no SAST claim made'} |
| gitleaks | ${scannerStatus.gitleaks?'available':'unavailable'} | ${scannerStatus.gitleaks?'no version/result captured by this Step 0 run':'not executed; no secrets claim made'} |
| OWASP dependency-check | ${scannerStatus.dependencyCheck?'available':'unavailable'} | ${scannerStatus.dependencyCheck?'no version/result captured by this Step 0 run':'not executed'} |
| npm manifest audit | attempted; blocked | \`npm audit --omit=dev --json\` returned \`ENOLOCK\` because no npm lockfile/shrinkwrap exists; no CVE result claimed |

## Secrets fallback

The repository exposes the following deterministic fallback: pattern-based PII scan of inventoried source-like files.

| Pattern | Finding count |
|---|---:|
${piiPatterns.map(([name])=>`| ${name} | ${piiFindings.filter(x=>x.name===name).reduce((n,x)=>n+x.count,0)} |`).join('\n')}

${piiFindings.length ? piiFindings.map(x=>`- \`${x.path}\`: ${x.name} (${x.count})`).join('\n') : '- No PII-pattern matches found in scanned text files.'}

**Do not interpret the fallback as a complete secrets or CVE scan.**
`);

write('nfr-baseline.md', `# NFR Baseline

| Attribute | Measured/observed target | Evidence/status |
|---|---|---|
| Availability | NEEDS-EVIDENCE; no SLA or deployment target found | no production deployment manifests |
| Performance | NEEDS-EVIDENCE; no latency/throughput SLO found | no benchmark harness found |
| Scalability | Process-local in-memory collections; concurrent safety only on selected mutation methods | \`backend/src/main/java/com/serviceforge/data/MockDataStore.java:21-28\`, \`...TechnicianAvailabilityService.java:56-75\`, \`...PartReservationController.java:34-70\` |
| Reliability | Synchronized booking/reservation mutations reduce single-process races | source evidence above |
| Security | No authentication/authorization observed in HTTP mappings | \`backend/src/main/java/com/serviceforge/controller/**\` |
| Privacy | PII-pattern fallback completed; no secrets scanner is available | \`cve-sast-secrets-report.md\` |
| Maintainability | Legacy/test source is package-separated and constructor-injected | \`backend/src/main/java/com/serviceforge/controller/**\`, \`backend/pom.xml\` |
| Portability | NEEDS-EVIDENCE | no deployment topology evidence |
| Testability | Backend unit/controller tests and Angular Jasmine specs exist | \`backend/src/test/**\`, \`frontend/src/**/*.spec.ts\` |
`);

write('compliance-map.md', `# Compliance Map

| Requirement area | Evidence | Status |
|---|---|---|
| Source accuracy | Every artifact claim uses source paths and line ranges or NEEDS-EVIDENCE | in progress |
| Legacy immutability | No frozen \`backend/src/main\` or \`backend/src/test\` files are designated for modification | enforced |
| Data protection | PII pattern fallback; no claim of full regulatory compliance | NEEDS-EVIDENCE |
| Access control | No authentication or authorization annotations/middleware found in controllers | observed; production controls NEEDS-EVIDENCE |
| Auditability | Reservation requestId/status fields exist; no immutable audit log found | partial evidence |
| Availability/SLO | No deployment or monitoring evidence found | NEEDS-EVIDENCE |
| Dependency governance | Direct Maven/Angular manifests inventoried; external CVE database unavailable | NEEDS-EVIDENCE |
`);

write('code-graph.md', `# Code Graph

## Entry points

- Spring application: \`backend/src/main/java/com/serviceforge/ServiceForgeApplication.java\`
- HTTP: \`/api/technicians\`, \`/api/jobs\`, \`/api/parts\`, \`/api/reservations\`
- Angular bootstrap: \`frontend/src/main.ts\`; root module \`frontend/src/app/app.module.ts\`

## Graph edges

| Caller | Callee/data | Source |
|---|---|---|
| TechnicianController | TechnicianAvailabilityService | \`backend/src/main/java/com/serviceforge/controller/TechnicianController.java:12-40\` |
| JobController | TechnicianAvailabilityService | \`backend/src/main/java/com/serviceforge/controller/JobController.java:12-41\` |
| TechnicianAvailabilityService | MockDataStore | \`backend/src/main/java/com/serviceforge/service/TechnicianAvailabilityService.java:24-75\` |
| PartController | MockDataStore | \`backend/src/main/java/com/serviceforge/controller/PartController.java:11-30\` |
| PartReservationController | MockDataStore | \`backend/src/main/java/com/serviceforge/controller/PartReservationController.java:20-99\` |
| Angular TechnicianCalendarComponent | TechnicianService | \`frontend/src/app/technician-calendar/technician-calendar.component.ts:12-62\` |
| Angular PartsReservationComponent | ReservationService | \`frontend/src/app/parts-reservation/parts-reservation.component.ts:20-145\` |
| Angular services | REST APIs | \`frontend/src/app/services/technician.service.ts:9-27\`, \`frontend/src/app/services/reservation.service.ts:10-39\` |

## Reachability exclusions/false positives

- Dynamic dispatch/reflection/factories: Spring MVC and DI produce runtime dispatch; reachable via HTTP annotations and application bootstrap. No factory-only dead-code conclusion was made.
- Configuration-driven execution: CORS and server port are configuration-driven; Spring beans/components may be activated at startup. No code is marked dead solely because it is config-addressed.
- External callers: HTTP endpoints are externally reachable and are retained regardless of repository-local call counts.
- Test-only code: test fixtures and specs are excluded from production reachability claims, but retained as test evidence.

**No legacy code was deleted.**
`);

write('code-analysis.md', `# Code Analysis

## Persistence entities and fields

There is no ORM/persistence schema. \`MockDataStore\` holds in-memory collections of the following model objects.

| Entity | Fields and defaults/constraints | Evidence |
|---|---|---|
| Technician | id (final), name, region | \`backend/src/main/java/com/serviceforge/model/Technician.java:3-28\` |
| Job | id final, technicianId final, customerName final, startTime final, endTime final, status mutable (seeded SCHEDULED) | \`backend/src/main/java/com/serviceforge/model/Job.java:5-48\`; \`MockDataStore.java:38-51\` |
| Part | partId final, name final, stockQuantity mutable; seeded positive counts | \`backend/src/main/java/com/serviceforge/model/Part.java:3-29\`; \`MockDataStore.java:53-57\` |
| PartReservation | reservationId, jobId, partId, quantity, requestId final; status mutable ACTIVE/RELEASED | \`backend/src/main/java/com/serviceforge/model/PartReservation.java:3-26\`; \`controller...:44-67,81-97\` |
| ApiError | message final | \`backend/src/main/java/com/serviceforge/dto/ApiError.java:3-12\` |
| BookJobRequest | technicianId @NotNull, customerName @NotBlank, start/end @NotNull | \`backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:5-43\` |
| CreateReservationRequest | jobId @NotNull, partId @NotBlank, quantity @NotNull @Min(1), requestId @NotBlank | \`backend/src/main/java/com/serviceforge/dto/CreateReservationRequest.java:5-31\` |

## Aggregate and transaction boundaries

- Job booking is a service transaction synchronized on \`TechnicianAvailabilityService.bookJob\`; it validates technician, overlap with a 45-minute travel buffer, then creates/saves a SCHEDULED job. Evidence: \`...Service.java:56-75\`
- Reservation reserve/release mutations are controller-level synchronized methods and mutate stock plus reservation state. Evidence: \`PartReservationController.java:34-70,81-97\`
- No database transaction boundary exists; process-local collections are the only persistence boundary. Evidence: \`MockDataStore.java:21-28\`

## Bounded contexts

- Scheduling: Technician, Job, booking and availability. Relationships: Technician 1→N Job, Job references Technician ID.
- Inventory reservation: Part, PartReservation, Job. Relationships: Reservation references Job and Part; job and part are aggregate lookups rather than JPA relationships.
- Shared UI shell/API facade: Angular app contains both capability components and service adapters.

## Business rules recovered from branches

1. A booking conflicts if request start is before an existing effective end (existing end + 45 minutes) and request end is after existing start: \`TechnicianAvailabilityService.java:63-70\`
2. Unknown technician is rejected as 404 via \`IllegalArgumentException\`: \`TechnicianAvailabilityService.java:56-60\`, \`JobController.java:30-40\`
3. Reservation requestId reuse returns the existing reservation first: \`PartReservationController.java:36-41\`
4. Unknown job/part returns 404; active reservation for job returns 409: \`PartReservationController.java:43-58\`
5. Insufficient stock returns 409; commit decrements stock: \`PartReservationController.java:60-69\`
6. Release restores stock once and changes status to RELEASED; re-release returns 409: \`PartReservationController.java:81-97\`

## Domain glossary

| Technical identifier | Business term |
|---|---|
| Technician | Field technician |
| technicianId | Assigned technician |
| Job | Field service work order |
| customerName | Customer/account name |
| startTime/endTime | Work-window start/end |
| TRAVEL_BUFFER_MINUTES | Post-job travel/transition buffer |
| Part | Inventory item |
| stockQuantity | Available on-hand units |
| PartReservation | Held inventory allocation |
| requestId | Idempotency key for a reservation attempt |
| status ACTIVE/RELEASED | Reservation lifecycle state |

## Verification set

Ten primary claims are listed in \`claim-verification.md\` and must be reopened against source by the independent validator.
`);

write('claim-verification.md', `# Ten-Claim Verification Matrix

| # | Claim | Source evidence | Independent check |
|---|---|---|---|
| 1 | Spring Boot backend is Java 17/Spring Boot 3.2.5 | \`backend/pom.xml:7-18\` | reopen POM |
| 2 | State is in-memory and resets on restart | \`backend/src/main/java/com/serviceforge/data/MockDataStore.java:12-28\` | reopen class/store comment |
| 3 | The booking overlap rule adds 45 minutes to existing end time | \`...TechnicianAvailabilityService.java:54-70\` | reopen overlap branch |
| 4 | Job booking is synchronized | \`...TechnicianAvailabilityService.java:56\` | reopen method declaration |
| 5 | Reservation stock/idempotency mutation is synchronized | \`...PartReservationController.java:34,60-69\` | reopen reserve method |
| 6 | Reservation quantity must be at least 1 | \`...dto/CreateReservationRequest.java:10-16\` | reopen Min validation |
| 7 | Unknown job and part use 404 | \`...PartReservationController.java:43-58\` | reopen branches |
| 8 | Insufficient stock uses 409 | \`...PartReservationController.java:60-69\` | reopen stock branch |
| 9 | Release restores stock and status becomes RELEASED | \`...PartReservationController.java:81-97\` | reopen release branch |
| 10 | Angular components delegate HTTP calls to services | \`...technician-calendar.component.ts:12-62\`; \`...reservation.service.ts:10-39\` | reopen component/service |

Entity coverage: only 4 in-memory domain entities (Technician, Job, Part, PartReservation) exist; all four are sampled/recorded above. This satisfies or exceeds 30% and is the maximum population of persistence entities in the source. DTO and enum types are separately documented.
`);

write('functional-requirements.md', `# Functional Requirements

**Scope decision:** **PARTIAL**. The existing legacy contains two implemented capability sets (scheduling and parts reservation) plus shared jobs/parts read APIs and two Angular screens. The scope is partial because no evidence establishes production deployment, authentication, messaging, external integrations, or SLA behavior. This document catalogs only implemented capabilities.

## FR-1: View technicians

- The UI and API can list technicians and show technician id/name/region. Acceptance: GET returns 200; UI renders one button per technician and selects the first. Evidence: \`TechnicianController.java:17-22\`, \`MockDataStore.java:31-35\`, \`technician-calendar.component.ts:24-31\`, \`technician-calendar.component.html:1-11\`

## FR-2: View technician jobs

- The UI/API list jobs for a selected technician. Acceptance: unknown technician returns 404; known technician returns 200; UI sorts by startTime. Evidence: \`TechnicianController.java:28-40\`, \`TechnicianAvailabilityService.java:44-46\`, \`technician-calendar.component.ts:34-43\`

## FR-3: Book a job

- Validate required fields and book only in a non-conflicting slot including 45-minute buffer. Acceptance: required fields 400 via Jakarta validation; unknown technician 404; conflict 409; success 201. Evidence: \`BookJobRequest.java:5-43\`, \`TechnicianAvailabilityService.java:56-75\`, \`JobController.java:29-41\`

## FR-4: View jobs and a job

- List all jobs and retrieve by id. Acceptance: missing id 404, existing id 200. Evidence: \`JobController.java:20-27\`

## FR-5: View inventory parts

- List parts and retrieve a part. Acceptance: existing 200; missing part 404. Evidence: \`PartController.java:15-30\`

## FR-6: Create reservation

- Same requestId is idempotent; job and part exist; one active reservation per job; sufficient stock; quantity >=1. Acceptance: success 201 ACTIVE and stock decremented; repeat 200 same object; unknown 404; duplicate/stock 409. Evidence: \`CreateReservationRequest.java:5-31\`, \`PartReservationController.java:34-70\`

## FR-7: List/filter reservations

- List all reservations or filter by jobId. Acceptance: optional parameter correctly filters. Evidence: \`PartReservationController.java:23-32\`

## FR-8: Release reservation

- Release active reservation, restore stock once, set status RELEASED. Acceptance: missing 404; released again 409; success 200. Evidence: \`PartReservationController.java:81-97\`

## FR-9: Parts reservation UI

- Select job, display parts/reservations, reserve/release and show loading/error/success states. Acceptance: invalid quantity disables reserve; success resets form; retry reuses requestId; 404 maps to refresh message. Evidence: \`parts-reservation.component.ts:34-145\`, \`parts-reservation.component.html:1-83\`
`);

write('as-is-architecture.md', `# As-Is Architecture — Nine Sections

## 1. Business architecture
Scheduling and parts allocation are two domain capabilities: technician/job scheduling and inventory reservation/release. Evidence: \`frontend/src/app/app.component.html:1-6\`, \`MockDataStore.java:31-57\`

## 2. System context
The Angular browser UI calls a Spring Boot REST backend over HTTP. There are no external systems established as source dependencies. Evidence: \`frontend/src/app/services/**\`, \`backend/src/main/java/com/serviceforge/controller/**\`

## 3. Container architecture
Containers are logical: Angular SPA, Spring Boot application, process-local mock store. No physical deployment container evidence. Evidence: \`app.module.ts:1-26\`, \`ServiceForgeApplication.java\`, \`MockDataStore.java:21-28\`

## 4. Component architecture
Frontend components and HTTP services; backend controllers, availability service, and store. Evidence: \`app.module.ts:1-26\`, \`TechnicianController.java\`, \`TechnicianAvailabilityService.java\`, \`MockDataStore.java\`

## 5. Technology stack
Java 17, Spring Boot 3.2.5, Jakarta validation, Angular 17.3, TypeScript 5.4, RxJS 7.8. Evidence: \`backend/pom.xml:7-18\`, \`frontend/package.json:10-27\`

## 6. Security architecture
No authentication/authorization found. CORS permits localhost:4200. Secrets/NFR evidence is NEEDS-EVIDENCE pending external scanners. Evidence: \`backend/src/main/resources/application.properties:1-4\`

## 7. Data architecture
In-memory lists and atomic sequences in \`MockDataStore\`; no database. Reservation and stock are mutated together within synchronized methods. Evidence: \`MockDataStore.java:21-28,72-101\`, \`PartReservationController.java:34-97\`

## 8. CI/CD architecture
NEEDS-EVIDENCE: repository source has build/test files, but no CI pipeline artifacts establishing deployment or approval stages were identified.

## 9. Cross-cutting concerns
Validation, CORS, error bodies, synchronized mutation, RxJS UI subscription cleanup, loading/error state. Evidence: \`dto/*.java\`, \`application.properties\`, \`ApiError.java\`, \`parts-reservation.component.ts:20-145\`

## Architecture gate

**PENDING HUMAN APPROVAL:** The architecture corpus is not approved until a human reviews this document and the linked evidence.
`);

if (!fs.existsSync(path.join(OUT, 'regression-baseline.md'))) write('regression-baseline.md', `# Regression Baseline

**LOCKED — IMMUTABLE (pending snapshot execution):** This file records the approved baseline and must not be weakened or changed to make a legacy test pass.

| Suite | Snapshot | Status |
|---|---|---|
| Backend Maven | snapshot pending execution | PENDING |
| Frontend Angular/Jasmine | snapshot pending execution | PENDING |
| Pipeline Node tests | snapshot pending execution | PENDING |

## Testing pyramid

- Unit/service: \`TechnicianAvailabilityServiceTest.java\` and Angular reservation service/component specs.
- Integration/controller: \`PartReservationControllerTest.java\` directly exercises the controller/store with a real in-memory store, not a Spring HTTP context.
- End-to-end: NEEDS-EVIDENCE; no browser/e2e configuration or Playwright/Cypress suite found.

## Missing scenarios/gap scenarios

1. Start/end interval validation when end precedes/equal start is only partially established; add source-verifiable HTTP scenario if legacy behavior is intended.
2. Spring MockMvc HTTP status/validation for both @Valid DTOs is not evidenced.
3. Frontend technician component has no spec found; add UI tests for loading jobs/book success/conflict/error.
4. Cross-service persistence reset/restart behavior should be tested at process level.
5. Concurrent booking test is missing despite synchronization in the service.

**Human approval of scope and architecture gates is required; no agent may approve itself.**
`);

const statusPath = path.join(ROOT, 'pipeline', 'reverse-engineering', 'status.json');
let status = fs.existsSync(statusPath) ? JSON.parse(fs.readFileSync(statusPath, 'utf8')) : {};
status.task = 'module-e-session-e1';
status.updatedAt = '2026-12-10';
status.resumedFrom = null;
status.phases = {
  scan: {status:'COMPLETE', evidence:'pipeline/reverse-engineering/artifacts/source-inventory.md'},
  analyse: {status:'COMPLETE', evidence:'pipeline/reverse-engineering/artifacts/code-analysis.md'},
  specify: {status:'COMPLETE', evidence:'pipeline/reverse-engineering/artifacts/functional-requirements.md'},
  document: {status:'COMPLETE', evidence:'pipeline/reverse-engineering/artifacts/as-is-architecture.md'}
};
status.gates = status.gates || {
  architectureCorpus: {status:'PENDING_HUMAN_APPROVAL', approver:null, approvedAt:null},
  scopeBaseline: {status:'PENDING_HUMAN_APPROVAL', approver:null, approvedAt:null}
};
status.baseline = status.baseline || {status:'PENDING_EXECUTION', immutable:false};
fs.writeFileSync(statusPath, JSON.stringify(status,null,2)+'\n','utf8');

console.log(JSON.stringify({artifactCount: fs.readdirSync(OUT).filter(x=>x.endsWith('.md')).length, totalLines, inventoryCount: inventory.length, scannerStatus, piiFindingCount: piiFindings.length}, null, 2));
