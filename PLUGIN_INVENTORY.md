# Plugin Inventory

Documents all review-workflow plugin packages in this repository.

---

## review-tools/ — Shared Core

Canonical source for all review workflow assets. Consumed by both plugins.

| File | Purpose |
|---|---|
| `README.md` | Overview, credential policy, version |
| `skills/create-pr.md` | Create-PR workflow (generic, tool-agnostic) |
| `skills/review-pr.md` | Review-PR workflow (generic, tool-agnostic) |
| `rules/review-checklist.md` | 5-area, 18-item review checklist |
| `agents/review-agent.md` | Read-only reviewer agent definition |
| `hooks/secrets-scan.js` | PreToolUse hook — blocks secret writes (exit 2) |
| `mcp/github-mcp.json` | GitHub MCP server config template (no credentials) |

---

## review-tools-claude/ — Claude Code Plugin

Installable via `claude --plugin-dir review-tools-claude`.
Validated with `claude plugin validate review-tools-claude`.

| File | Purpose |
|---|---|
| `.claude-plugin/plugin.json` | Plugin manifest (name, version, author) |
| `skills/create-pr/SKILL.md` | `/review-tools:create-pr` skill |
| `skills/review-pr/SKILL.md` | `/review-tools:review-pr <pr>` skill |
| `agents/review-agent.md` | Read-only reviewer agent |
| `rules/review-checklist.md` | 5-area checklist (plugin-local copy) |
| `hooks/secrets-scan.js` | Secrets-scan hook script |
| `.mcp.json` | GitHub MCP config (`${GITHUB_PAT}` placeholder) |
| `README.md` | Setup steps, hook config, version history |

**Invoke skills:**
```
/review-tools:create-pr
/review-tools:review-pr 11
```

---

## review-tools-copilot/ — GitHub Copilot Plugin

Portable package for Copilot in VS Code. Install by copying prompt files to `.github/prompts/`.

| File | Purpose |
|---|---|
| `manifest.json` | Plugin manifest with installation instructions |
| `prompts/create-pr.prompt.md` | Custom Copilot prompt: create draft PR |
| `prompts/review-pr.prompt.md` | Custom Copilot prompt: review a PR |
| `instructions/review-agent.md` | Copilot custom instructions for the reviewer |
| `instructions/review-checklist.md` | 5-area checklist (Copilot-readable) |
| `hooks/secrets-scan.js` | Secrets-scan script (CI / local use) |
| `.mcp.json` | GitHub MCP config (`${GITHUB_PAT}` placeholder) |
| `README.md` | Discovery, install, invocation, reload steps |

**Invoke (after installation to `.github/prompts/`):**
```
@workspace /create-pr
@workspace /review-pr 11
```

---

## Credential policy

**All three packages use `${GITHUB_PAT}` as a placeholder.** Never commit a real token.

Set the actual PAT:
- **Claude Code:** `settings.local.json` → `"env": { "GITHUB_PAT": "..." }` (not committed)
- **Copilot / VS Code:** VS Code `settings.json` → `github.copilot.chat.mcpServers` env field

---

## Version matrix

| Package | Version | Skills |
|---|---|---|
| review-tools (core) | 1.0.0 | create-pr, review-pr |
| review-tools-claude | 1.0.0 | /review-tools:create-pr, /review-tools:review-pr |
| review-tools-copilot | 1.0.0 | @workspace /create-pr, @workspace /review-pr |
