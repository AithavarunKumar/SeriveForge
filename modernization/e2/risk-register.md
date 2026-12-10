# Risk Register

| Risk ID | Category | Severity | Affected module | Concrete mitigation action | Owner role |
|---|---|---|---|---|---|
| R-001 | Concurrency | Critical | M5, M6 | Preserve atomic reserve/release methods; run last-unit concurrency probe and reject zero/negative stock before merge | Test Architect |
| R-002 | Behaviour | High | M4 | Preserve overlap and 45-minute travel-buffer logic; use rule-backed booking probes and no test weakening | Technical Lead |
| R-003 | Persistence | High | M6 | Keep process-local adapter out of production claims; defer migration until persistence/NFR approval | Solution Architect |
| R-004 | Security | High | M4-M7 | Do not claim auth is implemented; isolate PII candidate fields and obtain identity/compliance requirements | Security Architect |
| R-005 | Compliance | High | M2-M6 | Maintain NEEDS-EVIDENCE for PII classification and retention; add compliance test only after requirements are provided | Compliance Owner |
| R-006 | Testing | High | M1-M7 | Re-run Maven, Angular and Node baselines; lock baseline hash and reject test weakening | Test Architect |
| R-007 | Traceability | Medium | M1-M7 | Reject work without FR/AC/evidence links; rerun mechanical coverage checks after planning changes | Modernization Lead |
| R-008 | NFR | High | M1-M7 | Use qualitative budgets only; stop before inventing latency, throughput or availability targets | Solution Architect |
| R-009 | Data ownership | Medium | M4-M5-M6 | Keep Job/Technician and Part/Reservation ownership separate; review cross-module writes | Technical Lead |
| R-010 | External integration | Medium | M1-M7 | No external system assumptions; document any future integration as a separate approved ADR | Solution Architect |
