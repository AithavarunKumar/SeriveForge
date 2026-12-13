# Session E2 Implementation Plan

## Orchestration selection

Use **hierarchical, dependency-aware orchestration**. Kata 1 is sequential: Architecture Agent → Architecture Validator → human approval. Kata 2 is sequential at gates but supports parallel story/LLD/scenario work after routing approval: Modernization Planner Agent defines tasks, then Feature & Test Agent maps stories, LLDs and scenarios.

The existing orchestrator remains responsible for dispatch/status/gates; it does not perform architecture or planning analysis.

## Tasks and agent ownership

| Task | Agent | Depends on | Output | Human gate |
|---|---|---|---|---|
| T-A1 | architecture-agent | E1 scope/architecture approved | target-architecture.md | no |
| T-A2 | architecture-agent | T-A1 | C4 target-state views | no |
| T-A3 | architecture-agent | T-A1 | adr-log.md | no |
| T-A4 | architecture-agent | T-A1–T-A3 | architecture-design-review.md | no |
| T-A5 | architecture-validator | T-A1–T-A4 | independent score ≤95 iterations; 93/100 | no |
| T-A6 | architecture-validator | T-A5 | validation conflicts/rejections | target architecture approval |
| T-P1 | modernization-planner-agent | T-A6 approved | modernization-plan.md | no |
| T-P2 | modernization-planner-agent | T-P1 | complexity-routing-table.md | no |
| T-P3 | modernization-planner-agent | T-P2 | task-backlog.md | no |
| T-P4 | modernization-planner-agent | T-P2 | risk-register.md | no |
| T-P5 | modernization-planner-agent | T-P3 | token-spend-forecast.md | no |
| T-F1 | feature-test-agent | T-P1–T-P5 | feature-stories.md | no |
| T-F2 | feature-test-agent | T-F1 | lld-specs/ | no |
| T-F3 | feature-test-agent | T-F1 | behavioral-test-scenarios/ | no |
| T-F4 | feature-test-agent | T-F1–T-F3 | target-test-strategy.md | no |
| T-F5 | feature-test-agent | T-F2–T-F4 | traceability/mechanical validation | no |

## Connection to backlog

Every T-MOD-001–010 task is mapped in `task-backlog.md` and is owned by future implementation roles. This plan does not authorize application implementation.

## Agent rejection and resume

- T-A/Architecture agents stop at target human approval.
- Modernization Planner resumes only after architecture status is APPROVED.
- Feature & Test Agent may run after routing and backlog are complete.
- Any failed mechanical check is re-dispatched once; unresolved failures are documented.
