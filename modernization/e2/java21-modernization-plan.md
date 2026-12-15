# VAR-10 Java 21 Modernization Plan

## Implementation order

1. Install or provision JDK 21 and record the exact vendor/version.
2. Change `backend/pom.xml` only to `java.version=21`.
3. Run clean Maven compile/package and backend tests under JDK 21.
4. If failures occur, resolve dependency/plugin/runtime incompatibilities in the smallest dependency-aware increments.
5. Update repository runtime/build documentation only after executable evidence passes.
6. Start and package the application, exercise HTTP/API flows, and capture evidence.
7. Run pipeline tests and Angular build; record regression deltas against the E1 baseline.
8. Document rollback, release readiness, and deferred issues.

## Scope map

| Area | Action | Rationale | Risk | Rollback |
|---|---|---|---|---|
| Maven Java level | Set 21 | Direct target declaration | Low | Restore 17 in POM |
| JDK/toolchain | Provision JDK 21 | Required build/runtime verification | Medium | Revert to JDK 17 environment |
| Spring Boot | Keep 3.2.5 initially | Least disruptive candidate | Medium | Restore POM/runtime baseline |
| Maven plugins | Preserve managed versions initially | No need found in E1 | Medium | Restore original POM/inherited versions |
| Backend source/tests | No rewrite unless failure proves needed | Preserve behavior | Low | Revert source/test changes |
| Angular/UI | No upgrade | Java only | Low | No change |
| Deployment | Document local/runtime evidence | No topology evidence exists | Medium | No deployment action |

## Deliverables

- Developer-ready VAR-10 story with AC mapping.
- Java 21 target architecture and ADR log.
- Build/test/startup evidence under JDK 21.
- Regression comparison against Java 17 baseline.
- Rollback/release-readiness note.
