# VAR-10 Java 21 Release and Rollback Evidence

## Release readiness

Production rollout is not authorized by this implementation work. Release readiness requires:

- Approved E1 and E2 artifacts.
- JDK 21 vendor/version evidence.
- Clean Java 21 Maven package.
- Backend, pipeline, and frontend verification evidence.
- Startup/API verification in the intended runtime-equivalent environment.
- No unresolved Java 21 compatibility failure.
- Explicit human approval of any intentional behavior change or accepted defect.

## Rollback approach

1. Stop the Java 21 application process.
2. Restore the Java 17 build POM and runtime declaration.
3. Redeploy the previously verified Java 17 artifact/process.
4. Run the existing backend/pipeline/frontend smoke checks.
5. Confirm the process-local mock store is restarted and seeded to the prior baseline.

## Recovery constraints

- Because application state is process-local and resets on restart, restore only application code/artifact; do not claim durable data rollback.
- Do not delete or rewrite legacy source/test files.
- Any deployment or production rollback is manually reviewed and never auto-executed.
