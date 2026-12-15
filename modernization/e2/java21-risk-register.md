# VAR-10 Java 21 Risk Register

| ID | Risk | Likelihood | Impact | Evidence | Mitigation/decision |
|---|---|---|---|---|---|
| J21-R1 | JDK 21 unavailable in target environment | Medium | High | Local JDK inventory shows JDK 17 only | Provision JDK 21 before implementation verification |
| J21-R2 | Spring Boot 3.2.5/plugin incompatibility | Low/Unknown | Medium | No JDK21 runtime evidence yet | Preserve first; run clean build/startup; upgrade only if proven |
| J21-R3 | Maven compiler/test plugin incompatibility | Low/Unknown | Medium | POM inherits managed plugins | Use smallest POM increment; record exact failures |
| J21-R4 | Legacy behavior changes during modernization | Low | High | E1 22-test baseline | No source rewrite unless required; rerun all regressions |
| J21-R5 | Reflection/strong-encapsulation failure | Low/Unknown | Medium | No reflection usage found | No preemptive flags; diagnose exact module/access failure |
| J21-R6 | Process-local state is lost on restart | Existing | Medium | E1 architecture evidence | Preserve as-is; document rollback/no data migration |
| J21-R7 | Deployment target differs from local runtime | High | High | No container/CI evidence | Validate target-equivalent environment or mark NEEDS-EVIDENCE |
| J21-R8 | Scope creeps into Java feature rewrites | Medium | Medium | VAR-10 out-of-scope clause | Reject unnecessary source rewrites |
