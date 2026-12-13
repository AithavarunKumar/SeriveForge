---
name: create-pr
description: Create a draft PR for the approved and pushed feature or bugfix branch via GitHub MCP. Can be invoked explicitly with /create-pr or by the orchestration human-approval gate. Requires GitHub MCP server configured in .mcp.json and GITHUB_PAT set in settings.local.json.
---

# Create PR Skill

Creates a **draft** PR for the current feature or bugfix branch using the GitHub MCP server.
When invoked by `pipeline/orchestration.md`, the orchestration must have already received human approval and pushed the newly created branch. Never merges. Never pushes application code. Read the instructions below before invoking.

## Config (read before any GitHub MCP call)

Read from `.env` at the repository root (see `.env.example`):

| Variable | Purpose |
|---|---|
| `GITHUB_OWNER` | GitHub account or organisation that owns the repository |
| `GITHUB_REPO` | Repository name |
| `GITHUB_DEFAULT_BASE_BRANCH` | Target branch for PRs (usually `main`) |

If any variable is missing, stop and report:
> Configuration error: `<VARIABLE_NAME>` is not set. Add it to `.env` (see `.env.example`).

## Pre-flight checks

Before calling any GitHub MCP tool:
1. Detect the current branch: run `git rev-parse --abbrev-ref HEAD` and store the result as `CURRENT_BRANCH`.
2. Confirm `CURRENT_BRANCH` exists on the remote: run `git ls-remote --heads origin <CURRENT_BRANCH>`. If the output is empty, the branch has not been pushed — stop and tell the user to push first (`git push -u origin <CURRENT_BRANCH>`).
3. Confirm target branch matches `$GITHUB_DEFAULT_BASE_BRANCH`.
4. Run backend tests: `mvn test -f backend/pom.xml` — record pass/fail.
5. Read the most recent review report in `docs/reviews/` — record Ship/No-Ship verdict.

## Create the draft PR

Call `mcp__github__create_pull_request` with:

```json
{
  "owner":  "$GITHUB_OWNER",
  "repo":   "$GITHUB_REPO",
  "title":  "<feature title> — <short description of what was built>",
  "body":   "## <feature title>\n\n### Source → Target\n`<CURRENT_BRANCH>` → `$GITHUB_DEFAULT_BASE_BRANCH`\n\n### Changes\n<list each changed file and what it does>\n\n### Test results\n<!-- fill in from pre-flight -->\n\n### C2 Review outcome\n<!-- Ship/No-Ship from docs/reviews/ -->\n\n### Checklist\n- [ ] All ACs verified against tests\n- [ ] Backend tests pass\n- [ ] C2 review: Ship\n- [ ] Secrets-scan hook clean",
  "head":   "<CURRENT_BRANCH>",
  "base":   "$GITHUB_DEFAULT_BASE_BRANCH",
  "draft":  true
}
```

## After creating

Record the PR URL and number. Pass both to the reviewer:
```
PR created: https://github.com/$GITHUB_OWNER/$GITHUB_REPO/pull/<number>
```

## Constraints

- `draft: true` always. Never set it to false.
- Never merge (`mcp__github__merge_pull_request` is forbidden in this skill).
- Never push branches or modify application code.
- If GitHub MCP is unavailable, report the limitation and stop.
