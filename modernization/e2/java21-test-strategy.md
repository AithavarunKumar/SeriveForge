# VAR-10 Java 21 Test Strategy

## Baseline

- Java 17 backend: 22 Maven tests, 0 failures/errors/skips.
- Pipeline Node tests: all observed suites passed, 0 failures.
- Angular: production build passed.

## Java 21 gates

1. **Toolchain:** `java -version`, `mvn -version`, and JDK 21 vendor/build are captured.
2. **Build:** `mvn clean package` succeeds under JDK 21.
3. **Backend regression:** `mvn test` returns 22/22 pass with no skipped/failed tests unless an approved gap is documented.
4. **Pipeline:** `node --test pipeline/*.test.js` passes.
5. **Frontend:** `npm run build` passes and is not expected to change due to Java upgrade.
6. **Startup:** Spring Boot starts on port 8080; no unresolved reflection/encapsulation warning blocks startup.
7. **API:** Verify technician list/jobs, job booking, parts, reservation create/list/release through HTTP where runtime is available.

## Behavioral parity scenarios

- Technician list and technician filtering.
- Job booking success, conflict, and unknown technician.
- Reservation idempotency and stock decrement.
- Reservation 404/409 and release parity.
- Angular reserve/release UX if browser verification is available.

## Failure handling

No failure may be silently downgraded. The reviewer must record the exact exception/test, classify compatibility versus pre-existing defect, and obtain an approved resolution or deferral before release.
