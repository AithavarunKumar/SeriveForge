# VAR-10 E1 Java 17 to Java 21 Compatibility Inventory

**Generated:** 2026-12-15
**Scope:** evidence available in the repository plus the local toolchain.

## Current runtime and build declarations

| Area | Observed state | Evidence | Java 21 status |
|---|---|---|---|
| Maven project Java level | `java.version=17` | `backend/pom.xml:12-18` | Must be changed to 21 after approval |
| Spring Boot | 3.2.5 | `backend/pom.xml:7-11` | Candidate: compatibility must be verified on JDK 21 at build/startup |
| Maven | 3.8.8 | Local `mvn -version` observation | Functional candidate; verify under JDK 21 |
| Compiler plugin | Maven Compiler 3.11.0 inherited from Spring Boot parent | `backend/pom.xml:7-11,12-18` | Candidate; no release-only syntax usage observed |
| Surefire | 3.1.2 inherited from Spring Boot parent | Baseline Maven test observation | Candidate; execute under JDK 21 |
| Spring Boot plugin | configured in parent build | `backend/pom.xml:35-39` | Package/startup must be reverified |
| Local JDK | JDK 17.0.11; JDK 21 absent | `C:\Program Files\Java` observation | JDK 21 installation required before implementation verification |
| Repository documentation | Java 17 references | `README.md:9`, `AGENTS.md:9` | Must be updated only after approved implementation |

## Source/API compatibility review

| Risk | Finding | Evidence | Disposition |
|---|---|---|---|
| Internal APIs | No application `sun.*`, `jdk.*`, `Unsafe`, `SecurityManager`, `finalize`, or `javax.*` usage found | Source-root text review of `backend/src/**` | Low risk; keep-scanning after JDK 21 test execution |
| Reflection/encapsulation | No explicit `--add-opens` or reflection configuration found | Repository configuration review | Low risk for current source; verify Spring startup warnings/logs |
| Removed/deprecated APIs | No deprecated API calls identified in inspected backend source | `backend/src/main/java/**` | Low risk; JDK 21 compile/test is authoritative |
| Concurrency APIs | Existing synchronization uses standard Java APIs | `TechnicianAvailabilityService.java:56-75`, `PartReservationController.java:34-97` | No language-feature rewrite required |
| Persistence | Process-local `MockDataStore`, no JPA/JDBC dependency | `backend/pom.xml:20-32`, `MockDataStore.java:21-28` | No database migration risk in scope |
| Framework alignment | Spring Boot 3.2.5 is already Jakarta-compatible | `backend/pom.xml:7-11,20-28` | Candidate remains in place unless JDK 21 execution exposes incompatibility |

## Dependency inventory

| Artifact | Current | Java 21 support status | Required action |
|---|---:|---|---|
| `spring-boot-starter-parent` | 3.2.5 | NEEDS-RUNTIME-EVIDENCE under JDK 21 | Run Maven package/tests/startup before any upgrade of framework |
| `spring-boot-starter-web` | managed | NEEDS-RUNTIME-EVIDENCE | Preserve unless startup/compile fails |
| `spring-boot-starter-validation` | managed | NEEDS-RUNTIME-EVIDENCE | Preserve unless startup/compile fails |
| `spring-boot-starter-test` | managed, test scope | NEEDS-RUNTIME-EVIDENCE | Preserve unless test runner fails |
| Maven Surefire | 3.1.2 | NEEDS-RUNTIME-EVIDENCE | No change unless JDK 21 execution requires it |
| Angular 17 / TypeScript 5.4 | unchanged | Not a Java runtime dependency | No upgrade approved or required for Java 21 |

## Baseline evidence

- Maven backend: 22 tests, 0 failures, 0 errors, 0 skipped on JDK 17.0.11.
- Pipeline Node tests: 111 tests passed, 0 failures in the combined run.
- Angular: production build succeeded.
- Java 21 runtime: not installed; no Java 21 build/startup result is claimed.

## Java 21 verification update — 2026-12-15

- Toolchain: Eclipse Temurin `21.0.13.1+2` (OpenJDK 21.0.13.1).
- Maven: 3.8.8 using JDK 21.
- Maven compiler: 15 production sources and 2 test sources compiled with `release 21`.
- Regression: 22 backend tests passed, 0 failures/errors/skips.
- Framework/plugin runtime evidence: Spring Boot 3.2.5, Surefire 3.1.2, and Maven Compiler 3.11.0 ran successfully under JDK 21 in this environment.
- Remaining: package/startup/API verification and target-environment evidence.

## NFR/deployment constraints

- NFR latency, throughput, production availability and scale targets remain `NEEDS-EVIDENCE`.
- No container, Kubernetes, CI, or production deployment manifest establishes the target environment.
- Startup target is the local Spring Boot process on port 8080; CORS is `http://localhost:4200`.
- The application is process-local and has no real database; persistence parity is retained.
- Security/authentication remain outside this modernization scope until approved; no authorization redesign is assumed.

## E1 gate

**PENDING HUMAN APPROVAL:** architecture corpus and scope baseline require explicit review. No Java 21 source/build change is authorized yet.
