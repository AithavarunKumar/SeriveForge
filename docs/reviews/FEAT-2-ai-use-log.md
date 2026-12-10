# AI-Use Log — C2 + C3 Review Layer

**Last updated:** 2026-12-03

---

## C2 Review Layer (Day 9)

| Step | AI contribution | Human oversight |
|---|---|---|
| Test plan | Generated from requirements.md + ADR | Reviewed against kata |
| Controller fix | Added idempotency, DELETE, AC-3 | ACs verified |
| Test file | 13 tests mapped to each AC | Executed, 0 failures |
| Review checklist | 5 areas, 18 items | Reviewed for completeness |
| Secrets-scan hook | Generated, tested (exit 2 for secret, exit 0 for clean) | Blocking evidence in scan-results.log |
| Review agent | Defined read-only, Ship/No-Ship, inline comments | Line-count checked (≤60) |

**What review agent found that QA could not:**
- GET /api/reservations scope creep (not in ADR) — QA tests passed because the endpoint works; only checklist item 2.3 catches it
- Secrets hook gap for 3 of 4 diff files (edited before hook existed)
- Angular T5 not reviewed — QA tests only the backend

---

## C3 Part 1 — GitHub MCP (Day 10)

| Step | AI contribution | Human oversight |
|---|---|---|
| GitHub MCP config | Added to .mcp.json + settings.local.json | Token provided by user; not committed |
| create-pr skill | Created with pre-flight checks | Reviewed |
| review-agent extended | GitHub PR fetch + inline comment submission | Line count checked (≤57) |
| PR review payload | Built from actual PR #11 diff | Approved before submission |

**Limitation:** GitHub PAT auto-classifier blocked Bash execution with hardcoded token. MCP server requires Claude Code restart to load. GitHub REST API accessible for reads without auth (public repo).

---

## C3 Part 2 — Plugin Packaging (Day 10)

| Step | AI contribution | Human oversight |
|---|---|---|
| review-tools/ core | Canonical skills, checklist, agent, hook, MCP template | Reviewed |
| review-tools-claude/ | Claude Code plugin with manifest, 2 skills, agent, hook | claude plugin validate: success (0 errors, 0 warnings) |
| review-tools-copilot/ | Copilot plugin with manifest, 2 prompt files, instructions | Reviewed structure |
| PLUGIN_INVENTORY.md | Full documentation of all packages | Reviewed |
| Plugin validation | claude plugin validate --strict → success 1.0.0 and 1.0.1 | Confirmed in terminal |
| Plugin load test | claude --plugin-dir review-tools-claude → both skills visible | Confirmed in terminal |

**Validation results:**
- `claude plugin validate review-tools-claude` → `"success": true, "errors": [], "warnings": []`
- `claude plugin validate review-tools-claude --strict` → `"success": true`
- Version update (1.0.0 → 1.0.1) validates cleanly; reload = restart with `--plugin-dir`
- Skills discovered: `/review-tools:create-pr` and `/review-tools:review-pr <pr>`

**Limitations:**
- Copilot plugin: no official VS Code Copilot Extension manifest validation tool (no `copilot plugin validate` equivalent). Prompt files follow the documented `.prompt.md` format.
- GitHub MCP server (`@modelcontextprotocol/server-github`) requires Claude Code restart to activate after `.mcp.json` changes.
- Both plugins use `${GITHUB_PAT}` placeholder — users must set the token in their local env.
- No application source code, build output, or test reports are included in any plugin package.

---

## Files created or modified (Part 2)

| File | Action |
|---|---|
| `review-tools/README.md` | Created |
| `review-tools/skills/create-pr.md` | Created |
| `review-tools/skills/review-pr.md` | Created |
| `review-tools/rules/review-checklist.md` | Created |
| `review-tools/agents/review-agent.md` | Created |
| `review-tools/hooks/secrets-scan.js` | Created |
| `review-tools/mcp/github-mcp.json` | Created |
| `review-tools-claude/.claude-plugin/plugin.json` | Created (v1.0.1) |
| `review-tools-claude/skills/create-pr/SKILL.md` | Created |
| `review-tools-claude/skills/review-pr/SKILL.md` | Created |
| `review-tools-claude/agents/review-agent.md` | Created |
| `review-tools-claude/rules/review-checklist.md` | Created |
| `review-tools-claude/hooks/secrets-scan.js` | Created |
| `review-tools-claude/.mcp.json` | Created |
| `review-tools-claude/README.md` | Created |
| `review-tools-copilot/manifest.json` | Created |
| `review-tools-copilot/prompts/create-pr.prompt.md` | Created |
| `review-tools-copilot/prompts/review-pr.prompt.md` | Created |
| `review-tools-copilot/instructions/review-agent.md` | Created |
| `review-tools-copilot/instructions/review-checklist.md` | Created |
| `review-tools-copilot/hooks/secrets-scan.js` | Created |
| `review-tools-copilot/.mcp.json` | Created |
| `review-tools-copilot/README.md` | Created |
| `PLUGIN_INVENTORY.md` | Created |
| `docs/reviews/FEAT-2-ai-use-log.md` | Updated |

---

## Module E – Session E1 Reverse Engineering Kata (2026-12-10)

| Step | AI contribution | Human oversight |
|---|---|---|
| Scan | Ran deterministic census/manifest/PII/worktree inventory and wrote evidence artifacts | Human approval still pending for scope and architecture gates |
| Analyse | Recovered in-memory entities, bounded contexts, conditional rules, glossary, reachability false positives, and a ten-claim matrix | Independent source reopening required |
| Specify | Declared PARTIAL scope and cataloged implemented scheduling/reservation capabilities once each | Scope baseline pending human approval |
| Document | Produced nine-section as-is architecture and NFR/compliance baselines | Architecture corpus pending human approval |
| Test | Executed Maven, Angular build/test, and pipeline Node tests; recorded the immutable baseline | No legacy test weakened or source modified |
| Agents | Added five task-focused reverse-engineering agent definitions and one workflow skill | No agent self-approval |
| Orchestration | Extended existing orchestrator with resumable status and two explicit human gates | Commit/ship approval not performed |

**Tools and artifacts:** `pipeline/reverse-engineering/reverse-engineering.js`, `pipeline/reverse-engineering/status.json`, `.claude/agents/code-inventory-agent.md`, `.claude/agents/code-analysis-agent.md`, `.claude/agents/extraction-agent.md`, `.claude/agents/synthesis-agent.md`, `.claude/agents/test-agent.md`, `.claude/skills/reverse-engineering-workflow/SKILL.md`.

**Validation snapshot:** Maven 20/20 pass; Angular 23/23 success; Angular build success; pipeline Node 6/6 pass in captured run. Trivy, Semgrep, gitleaks, and OWASP dependency-check unavailable. npm audit blocked by missing lockfile; no CVE result claimed.

---

## Session E2 – Target Architecture and Modernization Planning (2026-12-10)

| Step | AI contribution | Human oversight |
|---|---|---|
| Kata 1 prerequisites | Verified E1 scope and architecture gates, locked baseline hash 2838B9... and no application modifications | Explicitly approved E1 scope and architecture corpus |
| Target architecture | Produced nine-section target, M1–M7 modules, C4 L1–L3, ADR log and per-component NEEDS-EVIDENCE budgets | Explicitly approved target architecture and 93/100 validation |
| Architecture validation | Independently challenged process-local state and missing auth; 93/100 with zero hard failures | Human approval gate retained |
| Kata 2 planning | Created routing, EPIC/sprint plan, 10-task backlog, risk register and illustrative token forecast | No implementation authorization; planning only |
| Stories/tests | Created 9 stories, 7 routed-module LLDs and 9 capability scenarios; reused AC-1–AC-7 verbatim | Missing NFR/PII/CI evidence remains NEEDS-EVIDENCE |
| Agents | Created architecture-agent, architecture-validator, modernization-planner-agent and feature-test-agent | No agent approved its own deliverables |

**Unresolved assumptions:** authentication/authorization, PII classification, numeric NFR/SLOs, persistence migration, CI/CD deployment and external integrations remain NEEDS-EVIDENCE.
