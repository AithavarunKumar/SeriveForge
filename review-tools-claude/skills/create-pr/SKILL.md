---
name: create-pr
description: Create a draft PR via GitHub MCP. Runs pre-flight checks (tests + C2 review), builds the PR body, and submits with draft=true. Never merges. Invoke with /review-tools:create-pr.
user-invocable: true
allowed-tools:
  - Read
  - Glob
  - Grep
---

# /review-tools:create-pr

Creates a **draft** pull request using GitHub MCP. Never merges. Never modifies application code.

## Pre-flight

1. Confirm source branch: `git branch --list <branch-name>`.
2. Read test results from the most recent test run.
3. Read `docs/reviews/FEAT-2-review.md` — record Ship/No-Ship verdict.

## Create the draft PR

Call `mcp__github__create_pull_request` with `draft: true` and body including:
- Source → target branch
- Summary of changed files
- Test results (pass/fail counts)
- C2 review outcome (Ship/No-Ship)
- Checklist: ACs verified, secrets clean, review completed

## Constraints

- `draft: true` — always. Never set it to false.
- `mcp__github__merge_pull_request` is forbidden.
- If GitHub MCP is unavailable (`mcp__github__*` tools missing), report and stop.
- Never include credentials in the PR body.
