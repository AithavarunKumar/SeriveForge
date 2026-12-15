---
name: create-pr
description: Create a draft PR via GitHub MCP with test results and review outcome.
mode: agent
tools:
  - github
---

Create a **draft** PR using GitHub MCP. Never merge. Never modify application code.

## Pre-flight checks

1. Confirm source branch exists.
2. Record latest test results (pass/fail counts).
3. Read the C2 review report and record Ship/No-Ship.

## Create the PR

Use the GitHub MCP `create_pull_request` tool with:
- `draft: true` (always)
- Body containing: source → target branch, changed files summary, test results, C2 review verdict, checklist

## Constraints

- `draft: true` — always. Never set to false.
- Merging is forbidden.
- Never include credentials in the PR body.
- If GitHub MCP is unavailable, report and stop.
