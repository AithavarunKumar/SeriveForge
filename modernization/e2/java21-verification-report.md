# VAR-10 Java 21 Verification Report

**Verification date:** 2026-12-15

## Toolchain

- JDK: Eclipse Temurin 21.0.13.1+2
- Maven: 3.8.8
- Spring Boot: 3.2.5
- Maven Compiler: 3.11.0, `release 21`
- Maven Surefire: 3.1.2

## Build and tests

| Check | Java 17 baseline | Java 21 result |
|---|---|---|
| Backend Maven clean test/package | 22/22 passed | 22/22 passed, 0 failures/errors/skipped |
| Pipeline Node tests | Observed passing | All pipeline suites passed |
| Angular production build | Passed | Passed |
| Executable JAR | Existing Java 17 artifact | `backend/target/serviceforge-backend-0.1.0.jar` repackaged successfully |
| Startup | Java 17.0.11 observed | Java 21.0.13.1 started successfully on port 8080 |

## Runtime HTTP smoke checks

- `GET /api/technicians` — 200, 3 technicians.
- `GET /api/parts` — 200, 5 parts.
- `GET /api/reservations` — 200, empty seeded list.

## Compatibility findings

- No framework upgrade was required for the verified environment.
- No source rewrite or Java 21 language feature adoption was required.
- No `--add-opens` or internal/JDK reflection workaround was required.
- Angular remains Angular 17 / TypeScript 5.4 and is unchanged.

## Remaining release constraints

- No production/deployment topology was evidenced in the repository.
- Local startup/API verification is complete for the current environment but is not evidence of a production target.
- Production rollout remains explicitly out of scope pending human approval.
