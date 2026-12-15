# Agent Blueprint — Feature 2: Parts Reservation

## Agent Workflow Table

| Agent | Assigned work | Input needed | Output produced | Handoff to |
|---|---|---|---|---|
| **Requirements Agent** (ba-agent) | Turn feature intent into unambiguous spec; document open questions | Feature intent, Feature 1 decisions | `requirements.md` committed to `pipeline/features/feature-2-parts-reservation/` | Design Agent — after human confirms spec is complete |
| **Design Agent** (this A3 deliverable) | Produce ADR, design review, implementation plan, agent blueprint; flag open questions | `requirements.md`, Feature 1 codebase | `architecture-adr.md`, `design-review.md`, `implementation-plan.md`, `agent-blueprint.md` | **Human approval gate** — human must approve design before any build starts |
| **Build Agent** (developer-agent) | Implement T1–T5 in order per `implementation-plan.md`; load `build-code-skill` | Approved ADR, `implementation-plan.md`, resolved open questions | Working backend + frontend code; no tests executed | Test Agent — after human confirms T4 output looks correct |
| **Test Agent** (tester-agent) | Write and run tests for all 7 ACs and all 5 design-review scenarios | Implemented code, `requirements.md`, `design-review.md` | Test report; pass/fail per AC and scenario | **Human approval gate** — human reviews test results before delivery is accepted |

## Execution Order

```
Requirements Agent → [human confirms spec] → Design Agent → [human approves design]
  → Build Agent (T1 → T2 → T3 → T4 → T5) → [human reviews T4 output]
  → Test Agent → [human approves results] → Delivery
```

## Handoff and Stop Rules

| Situation | Who handles it |
|---|---|
| Open question found in requirements | Requirements Agent stops; flags to human before Design Agent starts |
| `userId` open question unresolved before T2 | Build Agent stops and requests human decision |
| Critic behaviour ambiguous during build | Build Agent stops; human clarifies before proceeding |
| Any test in T6 fails | Test Agent documents failure, stops, hands to human — does not auto-fix |
| Human approval not received before next phase | All agents wait; no phase starts without explicit approval |

Human approvals are process gates (spec sign-off, design sign-off, test sign-off).
They are separate from the per-reservation `ReservationCritic` validation, which is a
runtime system rule enforced on every request.

---

## Journal

Directing agents to build a feature changes the architect's role from writing code to
writing precise contracts — requirements, ADRs, and done checks — that an agent can
verify without ambiguity. The most valuable shift is replacing vague acceptance criteria
("tests pass") with scenario-mapped done checks that name exactly which case each test
must cover. One AI suggestion accepted: treating an unexpected critic exception as a
fail-safe rejection rather than a pass-through — this was surfaced during the design
review and tightens a gap the initial ADR left open. What still needs clarification
before build starts: whether `userId` is required, optional, or deferred, and whether
partial stock (some parts available, others not) should block the entire reservation or
succeed for available parts only.
