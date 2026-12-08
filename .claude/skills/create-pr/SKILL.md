---
name: create-pr
description: Create a draft PR for Feature 2 via GitHub MCP. Invoke explicitly with /create-pr. Requires GitHub MCP server configured in .mcp.json and GITHUB_PAT set in settings.local.json.
---

# Create PR Skill

Creates a **draft** PR for Feature 2: Parts Reservation using the GitHub MCP server.
Never merges. Never pushes application code. Read the instructions below before invoking.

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
1. Confirm source branch exists: `git branch --list feature-2-parts-reservation`
2. Confirm target branch matches `$GITHUB_DEFAULT_BASE_BRANCH`
3. Run backend tests: `mvn test -f backend/pom.xml` — record pass/fail
4. Check C2 review outcome: read `docs/reviews/FEAT-2-review.md` — record Ship/No-Ship verdict

## Create the draft PR

Call `mcp__github__create_pull_request` with:

```json
{
  "owner":  "$GITHUB_OWNER",
  "repo":   "$GITHUB_REPO",
  "title":  "Feature 2: Parts Reservation — backend + UI",
  "body":   "## Feature 2: Parts Reservation\n\n### Source → Target\n`feature-2-parts-reservation` → `$GITHUB_DEFAULT_BASE_BRANCH`\n\n### Changes\n- `PartReservationController`: POST /api/reservations (201/200/409/404), DELETE /api/reservations/{id}\n- `PartReservation` model: added `requestId` field\n- `CreateReservationRequest` DTO: `@NotBlank requestId` validation\n- `MockDataStore`: `findReservationById`, `findReservationByRequestId`, `findActiveReservationByJobId`\n- Angular: `reservation.service.ts`, `parts-reservation` component\n\n### Test results\n<!-- fill in from pre-flight -->\n\n### C2 Review outcome\n<!-- fill in from docs/reviews/FEAT-2-review.md -->\n\n### Checklist\n- [ ] All 7 ACs verified against tests\n- [ ] 20/20 backend tests pass\n- [ ] C2 review: Ship (backend batch, 3 open items)\n- [ ] Secrets-scan hook clean",
  "head":   "feature-2-parts-reservation",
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
