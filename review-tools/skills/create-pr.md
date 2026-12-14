# Skill: create-pr

Create a **draft** PR via GitHub MCP. Never merges. Never modifies application code.

## Pre-flight

1. Confirm source branch exists locally.
2. Confirm all tests pass — record the result.
3. Read the C2 review report and record Ship/No-Ship verdict.

## Create the PR

Call `mcp__github__create_pull_request`:
- `draft: true` — always.
- Include: source branch, target branch, change summary, test results, C2 review verdict.
- Body template:

```
## Changes
<list changed files and what each does>

## Test results
<mvn test output summary>

## C2 Review outcome
<Ship/No-Ship from docs/reviews/FEAT-2-review.md>

## Checklist
- [ ] All ACs verified against tests
- [ ] Secrets-scan hook clean
- [ ] C2 review completed
```

## Constraints

- `draft: true` — never change to false.
- `mcp__github__merge_pull_request` is forbidden.
- If GitHub MCP is unavailable, report and stop.
- Never include credentials in the PR body.
