# VAR-10 Java 21 Target Architecture

## Decision summary

The target runtime is JDK 21 (LTS) for the Spring Boot backend. The application stays on Spring Boot 3.2.5 initially unless Java 21 runtime verification proves a framework/plugin alignment is required. Angular 17, TypeScript 5.4, RxJS 7.8, REST contracts, in-memory persistence, and package boundaries remain unchanged.

## Target views

- **Build:** Maven 3.8.8 compiles and tests `serviceforge-backend` with `java.version=21` under JDK 21.
- **Runtime:** Spring Boot 3.2.5 runs on JDK 21 on port 8080.
- **Process:** Angular SPA → Spring MVC REST → process-local `MockDataStore`; no database or external integration is introduced.
- **Packaging:** The Spring Boot executable JAR remains the backend artifact.
- **Deployment:** Existing local/runtime configuration remains; no container or cloud topology is invented.

## Compatibility boundaries

- No rewrite for records, virtual threads, sealed types, pattern matching, or other Java 21 features is required.
- External HTTP contracts, DTO validation, status codes, and error bodies remain unchanged.
- Existing synchronization and in-memory state remain unchanged.
- `--add-opens`, reflection flags, and internal JDK APIs are not added unless JDK 21 startup evidence requires them.
- Frontend build/toolchain is not upgraded as part of this story.

## Evidence

- `backend/pom.xml:7-39`
- `pipeline/reverse-engineering/artifacts/as-is-architecture.md`
- `modernization/e1-java21-compatibility.md`
- `pipeline/reverse-engineering/artifacts/functional-requirements.md`
