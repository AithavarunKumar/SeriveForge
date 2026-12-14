# review-tools — Copilot Plugin

PR review workflow for GitHub Copilot in VS Code.

## Skills (custom prompts)

| Prompt file | Invocation in VS Code | Purpose |
|---|---|---|
| `prompts/create-pr.prompt.md` | `@workspace /create-pr` | Create a draft PR |
| `prompts/review-pr.prompt.md` | `@workspace /review-pr` | Review a PR and submit inline comments |

## Discovery and installation

### 1. Copy prompt files to your project
```bash
cp review-tools-copilot/prompts/*.prompt.md .github/prompts/
```

### 2. Add review instructions to Copilot
Append `instructions/review-agent.md` to `.github/copilot-instructions.md`:
```bash
cat review-tools-copilot/instructions/review-agent.md >> .github/copilot-instructions.md
```

### 3. Configure GitHub MCP in VS Code
Add to VS Code `settings.json`:
```json
{
  "github.copilot.chat.mcpServers": {
    "github-api": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "<your-pat>" }
    }
  }
}
```

### 4. Invoke in Copilot Chat
Open Copilot Chat, then:
- Type `@workspace /create-pr` to create a draft PR
- Type `@workspace /review-pr 11` to review PR #11

## Secrets hook (CI / local)

```bash
node hooks/secrets-scan.js < <(echo '{"tool_input":{"file_path":"test.js","content":"..."}}')
```
Exit 0 = clean. Exit 2 = secret detected, write blocked.

## Credentials

Never commit a PAT. Set `GITHUB_PAT` as an env var or in VS Code's local settings.

## Reload after changes

Restart VS Code or reload the Copilot extension after editing prompt files.

## Version

1.0.0
