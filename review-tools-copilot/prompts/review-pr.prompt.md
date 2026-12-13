---
name: review-pr
description: Fetch a GitHub PR, run the 5-area review checklist, and submit inline comments in one call.
mode: agent
tools:
  - github
  - codebase
---

Review GitHub PR number `${{ inputs.pr_number }}` against the 5-area checklist.

## Steps

1. Read `instructions/review-checklist.md` before anything else.
2. Fetch PR details, changed files, and diff using GitHub MCP tools.
3. Read `hooks/scan-results.log` for secrets-scan evidence. Do not run your own scan.
4. Work through every checklist item. Record Fail findings with file and line.
5. Submit all findings in **one** `create_pull_request_review` call:
   - `event: "COMMENT"`
   - `body`: overall verdict (Ship / No-Ship)
   - `comments`: one entry per finding, each anchored to a `+` line in the diff

## Constraints

- Read-only: no code edits, no pushes, no merges.
- All comments in one API call.
- Missing evidence = Fail, not Pass.

## Output

```
Verdict: Ship | No-Ship
Review URL: https://github.com/.../pull/<n>/reviews/<id>
```
