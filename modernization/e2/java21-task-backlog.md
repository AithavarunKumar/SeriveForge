# VAR-10 Java 21 Task Backlog

| Task | Story | Scope | Prerequisite | Validation |
|---|---|---|---|---|
| J21-01 Provision JDK 21 | VAR-10 | Local/target build runtime | E2 approval | Record vendor/build and `java -version` |
| J21-02 Upgrade Maven Java level | VAR-10 | `backend/pom.xml` | J21-01 | `mvn clean test` under JDK 21 |
| J21-03 Resolve build compatibility | VAR-10 | POM/plugins only if failures prove need | J21-02 | Clean package succeeds or issue is documented |
| J21-04 Update runtime docs | VAR-10 | README/AGENTS | J21-02 or J21-03 passes | Java 21 declaration evidence |
| J21-05 Backend regression | VAR-10 | Existing Maven suite | J21-03 passes | 22 tests pass; compare baseline |
| J21-06 Pipeline regression | VAR-10 | Pipeline Node suites | J21-03 passes | Existing suite passes |
| J21-07 Angular regression | VAR-10 | Frontend build | J21-03 passes | Production build passes |
| J21-08 Startup/API verification | VAR-10 | Spring Boot process and HTTP flows | J21-03 passes | Startup log/package/API evidence |
| J21-09 Release/rollback evidence | VAR-10 | Human-readable release notes | J21-08 passes | Rollback procedure and readiness review |

## Definition of ready

Every implementation task is traceable to an E1 artifact or Java 21 acceptance criterion, has an executable validation command, and does not authorize production rollout.
