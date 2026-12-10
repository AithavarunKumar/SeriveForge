# review-tools — Shared Review Workflow Core

Reusable review workflow extracted from the ServiceForge C2/C3 sessions.
Consumed by `review-tools-claude/` and `review-tools-copilot/`.

## Contents

| Path | Purpose |
|---|---|
| `skills/create-pr.md` | Workflow: create a draft PR via GitHub MCP |
| `skills/review-pr.md` | Workflow: fetch a PR and submit an inline review |
| `rules/review-checklist.md` | 5-area review checklist (18 items) |
| `agents/review-agent.md` | Read-only reviewer agent definition |
| `hooks/secrets-scan.js` | PreToolUse hook — blocks writes containing secrets |
| `mcp/github-mcp.json` | GitHub MCP server config template (no credentials) |

## Credentials

**Never** include a GitHub PAT here. Set `GITHUB_PAT` as an environment variable
in your project's `settings.local.json` (never committed) and reference it
via `${GITHUB_PAT}` in `mcp/github-mcp.json`.

## Version

1.0.0
