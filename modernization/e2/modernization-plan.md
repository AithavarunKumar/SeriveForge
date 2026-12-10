# Modernization Plan

**Status:** APPROVED target architecture; executable planning. No application implementation authorized.

## In-scope modules

M1–M7 are in scope exactly once. M6 is a parity adapter, not a production database migration. M4/M5 keep bounded-context ownership. No legacy code is deleted.

## Dependency order

1. M7 API Contracts — establish stable DTO/error/HTTP contract probes.
2. M6 In-memory Adapter — isolate data ownership and reset behavior.
3. M4 Scheduling API — reuse M6/M7 and preserve booking rules.
4. M5 Inventory Reservation API — reuse M6/M7 and preserve stock/idempotency rules.
5. M2/M3 frontends — consume M7/M4/M5 contracts.
6. M1 shell — compose approved screens last.

This is a sequential critical path with parallel work only for M2/M3 after API contracts pass. Hierarchical orchestration is selected: the modernization planner dispatches route agents, while test validation is a separate gate after implementation tasks in any future build phase.

## Sprint-level plan

| Sprint | EPIC | Tasks | Focus | Exit gate |
|---|---|---|---|---|
| Sprint 1 | EPIC-01 Contract and data foundation | T-MOD-001, T-MOD-002 | M7/M6 design, parity probes | contracts and data ownership approved |
| Sprint 2 | EPIC-02 Scheduling | T-MOD-003, T-MOD-007 | M4, M2 | scheduling regression passes |
| Sprint 3 | EPIC-03 Inventory | T-MOD-004, T-MOD-008 | M5, M3 | AC-1–AC-7 parity passes |
| Sprint 4 | EPIC-04 Shell and traceability | T-MOD-005, T-MOD-009 | M1, traceability | UI build/probes pass |
| Sprint 5 | EPIC-05 Validation and compliance | T-MOD-006, T-MOD-010 | NFR/compliance evidence, final regression | locked baseline unchanged; unresolved gaps recorded |

## EPICs

- **EPIC-01** — Contract and Data Foundation
- **EPIC-02** — Scheduling Modernization
- **EPIC-03** — Inventory Reservation Modernization
- **EPIC-04** — Angular Shell and UX Parity
- **EPIC-05** — Target Validation and Evidence Lock

## Assumptions and stops

- No numeric performance/SLA target is approved.
- No auth identity provider or PII classification is available.
- No database migration is authorized.
- A future implementation phase must stop at explicit build and test gates rather than treating planning completion as implementation.
