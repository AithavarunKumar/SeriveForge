---
name: review-pr
description: Fetch a GitHub PR, run the 5-area checklist, and submit inline review comments in a single API call. Read-only. Invoke with /review-tools:review-pr <pr-number>.
user-invocable: true
allowed-tools:
  - Read
  - Glob
  - Grep
---

# /review-tools:review-pr

Reviews a GitHub PR against the 5-area checklist and submits all findings as inline comments.

## Arguments

`$ARGUMENTS` — the PR number to review (e.g. `11`).

## Steps

1. Read `rules/review-checklist.md` — do this every time, by exact path.
2. `mcp__github__get_pull_request` → title, description, branches.
3. `mcp__github__get_pull_request_files` → list of changed files.
4. `mcp__github__get_pull_request_diff` → full diff.
5. Read `hooks/scan-results.log` for secrets-hook evidence. Never run your own scan.
6. Work through every checklist item. Record Fail findings as `{path, line, reason}`.
   `line` must reference a `+` line in the diff — not a context line.
7. Submit all findings in one call:
   ```
   mcp__github__create_pull_request_review
     event: "COMMENT"
     body:  <overall verdict>
     comments: [{path, line, body}, ...]
   ```
8. Report the returned `review_id` and `html_url`.

## Constraints

- No Edit, Write, Bash, push, or merge.
- One `create_pull_request_review` call — no separate comment requests.
- Missing evidence = Fail, not Pass.
- Do not weaken a checklist item to get a Pass.
