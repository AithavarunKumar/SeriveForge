# Skill: review-pr

Review a GitHub PR against the 5-area checklist and submit inline comments.

## Steps

1. Read `rules/review-checklist.md` in full before doing anything else.
2. Call `mcp__github__get_pull_request` — fetch title, description, branches.
3. Call `mcp__github__get_pull_request_files` — get changed file list.
4. Call `mcp__github__get_pull_request_diff` — get the full diff.
5. Read `hooks/scan-results.log` for secrets-hook evidence (do NOT run your own scan).
6. Work through every checklist item. For each Fail, record `{file, line, reason}`.
7. Build inline comment objects — `line` must be a `+` line from the diff.
8. Submit all findings in a single call to `mcp__github__create_pull_request_review`:
   ```json
   {
     "event": "COMMENT",
     "body": "<overall summary and Ship/No-Ship verdict>",
     "comments": [ {"path":"...", "line":<n>, "body":"..."} ]
   }
   ```
9. Record the returned `review_id` and `html_url`.

## Constraints

- Read-only: no Edit, Write, Bash, merge, or push.
- All comments in one API call — no separate comment requests.
- If a checklist item has no evidence, mark it Fail, not Pass.
- Never invent test results or scan evidence.
