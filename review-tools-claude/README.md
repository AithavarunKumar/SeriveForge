# review-tools — Claude Code Plugin

PR review workflow packaged as a Claude Code plugin.

## Skills

| Skill | Invocation | Purpose |
|---|---|---|
| create-pr | `/review-tools:create-pr` | Create a draft PR with test results and C2 review outcome |
| review-pr | `/review-tools:review-pr <pr-number>` | Fetch PR, run 5-area checklist, submit inline comments |

## Setup

### 1. Install GitHub MCP dependency
```bash
npx -y @modelcontextprotocol/server-github --version
```

### 2. Set your GitHub PAT (never committed)
Add to your project's `.claude/settings.local.json`:
```json
{ "env": { "GITHUB_PAT": "<your-personal-access-token>" } }
```
Token needs: `repo` + `pull_requests` scope.

### 3. Load the plugin for a session
```bash
claude --plugin-dir review-tools-claude
```

### 4. Configure the secrets-scan hook
Add to your project's `.claude/settings.json`:
```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": "Edit|Write",
      "hooks": [{"type": "command", "command": "node review-tools-claude/hooks/secrets-scan.js"}]
    }]
  }
}
```

## Validate
```bash
claude plugin validate review-tools-claude
```

## Reload after changes
Exit and restart the Claude Code session with `--plugin-dir review-tools-claude`.

## Version history

| Version | Change |
|---|---|
| 1.0.0 | Initial release — create-pr, review-pr skills; review-agent; secrets-scan hook |
