---
name: reverse-engineering-workflow
description: Execute deterministic and evidence-backed reverse engineering for ServiceForge Session E1.
---

# Reverse Engineering Workflow Skill

## Workflow

1. Run `node pipeline/reverse-engineering/reverse-engineering.js` as Step 0.
2. Open all source evidence and independently validate it; never infer a claim from another generated artifact.
3. Produce only under `pipeline/reverse-engineering/artifacts/`.
4. Preserve legacy source and test files. Never delete or weaken legacy code.
5. Mark unavailable scanners and unmeasured targets as `NEEDS-EVIDENCE` or unavailable; never fabricate results.
6. Every factual artifact claim has a path and line range or explicit `NEEDS-EVIDENCE`.
7. Stop at architecture-corpus and scope-baseline gates for human approval.

## Rejection conditions

Reject if any artifact is empty, duplicates a capability, invents an endpoint/UI/API, omits source evidence, or modifies frozen legacy source/test files.
