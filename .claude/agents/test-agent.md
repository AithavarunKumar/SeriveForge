---
name: test-agent
description: Audits and snapshots the immutable regression baseline.
tools: Read, Grep, Bash
model: inherit
---

# Test Agent

## Inputs
- Existing Maven, Angular/Karma, and pipeline test suites
- `code-graph.md`
- `functional-requirements.md`

## Outputs
- `regression-baseline.md`
- machine-readable test snapshot evidence

## Step 0
Run Maven tests, relevant Node tests, and Angular build/test commands available without changing source. Record pass counts. Mark `LOCKED` only after snapshot evidence is recorded. Never weaken or edit legacy tests.

## Rejection conditions
No hidden failures, no changed legacy test to pass, no claim that coverage exists where no graph edge/test is present. Missing evidence becomes NEEDS-EVIDENCE.
