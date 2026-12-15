# The "develop this feature" pipeline

This is the single, tool-agnostic description of how any feature in this repo gets built. It exists so the same workflow can be followed whether you're driving it from Claude Code, GitHub Copilot, Codex, or reading it yourself. Every tool-specific file in this repo (`CLAUDE.md`, `.github/copilot-instructions.md`, `AGENTS.md`) points here.

## The trigger

Anyone — human or agent — can kick this off with a single instruction:

> **"Develop this feature: `<intent>`"**

That one line is the only input. Everything else below is how it gets turned into a shipped feature.

## The three steps

### 1 — BA (turns intent into a spec)

- **Role definition:** `.claude/agents/ba-agent.md`
- **Skill it loads:** `.claude/skills/spec-generation-skill/SKILL.md`
- **What it does:** takes the raw intent, asks what it needs to (scope, dependencies on prior features, definition of done), and commits a new file at `pipeline/features/feature-N-<slug>.md` following the same template as `pipeline/features/feature-1-technician-availability.md`.
- **What it must check first:** every existing file under `pipeline/features/` and `pipeline/decisions/`, so the new spec correctly names what it depends on instead of guessing.
- **Output:** one new feature-spec file in the working tree. Nothing gets built or committed at this step.

### 2 — Developer (turns the spec into code)

- **Role definition:** `.claude/agents/developer-agent.md`
- **Skills it loads:** `.claude/skills/build-code-skill/SKILL.md` (stack conventions) and, if the change touches the data model, `.claude/skills/migration-safety-skill/SKILL.md`.
- **Rules it must follow:** everything under `pipeline/rules/*.md` that exists at the time (there are none yet — the first one gets written the first time a shipped bug needs a standing rule against recurring).
- **What it does:** implements the spec from step 1, in the backend and/or frontend as the spec requires, without expanding scope beyond what the spec says.
- **Output:** working code in the working tree, plus the updated spec artifact list.
- **Commit rule:** the orchestrator must NOT commit these changes. All files stay in the working tree until the human explicitly approves in step 5.

### 3 — Tester (checks the code against the spec)

- **Role definition:** `.claude/agents/tester-agent.md`
- **What it does:** writes and runs tests against the Definition of Done in the spec from step 1 — not against what the code happens to do, but against what it was supposed to do.
- **Output:** test results plus test code in the working tree. If tests fail, the loop returns to step 2, not step 1 — the spec doesn't change because the code didn't meet it.
- **Commit rule:** the orchestrator must NOT commit test files. Everything stays in the working tree alongside the developer's output until step 5 approval.

**Retry and escalation guardrail (`pipeline/guardrails/retry-guard.js`):** The loop between Developer and Tester (and between Developer and Review) is bounded. Before invoking the Developer agent for any correction, call `checkBeforeDevAgent(state, stage)` — if it returns `{ allowed: false }`, stop immediately, set status to `NEEDS_HUMAN`, and wait for explicit human approval via `approveResume(state)`. After each Tester result, call `recordTesterResult(state, result)`; after each Review result, call `recordReviewResult(state, result)`. The returned `action` determines the next step: `'proceed'` continues the pipeline, `'retry'` sends the structured `feedback` back to the Developer agent and loops, `'escalate'` stops and waits for human approval. The guardrail enforces three independent limits: (1) maximum 3 Developer attempts per stage — Tester and Review counters are independent and reset only when starting a new task; (2) consecutive identical failures — if the same normalized failure signature appears twice in a row the Developer agent is not making progress and human intervention is required; (3) token/cost/call budgets from `pipeline/token-tracker.js` — any tripped budget blocks the next invocation immediately. When any limit trips, the guardrail sets `status: 'NEEDS_HUMAN'`, records the reason and full attempt history in the audit log, and does not automatically restart, commit, or push.

### 4 — Review (independent gate before PR)

- **Role definition:** `.claude/agents/review-agent.md`
- **Checklist:** `.claude/rules/review-checklist-rule.md` (five areas: AC verification, code quality, security, rules compliance, design alignment).
- **What it does:** independently reads the spec, the actual code, and the test results. Verifies the secrets-scan hook result from `.claude/hooks/scan-results.log`. Returns `Ship` or `No-Ship` with item-level verdicts.
- **Invocation:** the orchestrator must invoke `review-agent` explicitly — do not rely on automatic delegation.
- **Output:** the orchestrator saves the completed report to `docs/reviews/[story-id]-review.md`. A `No-Ship` verdict stops the pipeline immediately — do not proceed to step 5. A `Ship` verdict does not perform Git operations automatically; it triggers the human approval gate for branch creation, commit, push, and draft PR.

### 5 — Human approval gate (runs only after a Ship verdict)

After the review returns `Ship`, the orchestrator must pause and present the following to the human before touching git:

```
Implementation summary:   <one-paragraph description of what was built>
Files changed:            <list every new and modified file>
Test results:             <pass/fail count and any notable failures>
Review verdict:           Ship — <date>
Remaining risks:          <anything the review flagged as a known limitation or accepted deviation>
```

Then ask exactly:

> **"Review passed. Do you approve creating a story/bug branch, committing these changes, pushing the branch, and raising a draft PR?"**

**If the human explicitly approves:**
- Create a new local branch according to the story or bug type and identifier:
  - Feature: `feature/<story-id>-<short-slug>`
  - Bug: `bugfix/<story-id>-<short-slug>`
- Slugs must be lowercase, kebab-case, and derived from the title or spec name (for example, `bugfix/VAR-7-existing-reservations-list`).
- Commit all working-tree changes (new files, modified files) on the new branch with a commit message derived from the story/bug and work completed (for example, `VAR-7: Fix existing reservations list refresh`).
- Push the branch to the remote with `git push -u origin <new-branch>`.
- Create a draft PR targeting the configured default base branch. The PR title and body must summarize the shipped work, tests, and Ship review.
- PR creation does not authorize merging. Never merge the PR.
- If branch creation, commit, push, or PR creation fails, stop and report the exact failure and remaining git state. Do not guess or silently continue.

**If the human rejects or does not respond with approval:**
- Leave all changes in the working tree exactly as they are.
- Do not create a branch, commit, push, or open a PR.
- The human can inspect, adjust, discard the files, or provide separate instructions.

### Complete shipping sequence (APPROVED → branch → commit → push → draft PR)

After review returns `Ship`, the complete shipping sequence is:

1. **APPROVED** — present the ship gate and request approval to create the branch, commit, push, and raise a draft PR.
2. **Human approval** — the human explicitly approves the complete shipping action.
3. **Create branch** — create a story/bug branch from the approved base branch/workspace state; do not reuse or overwrite an existing branch.
4. **Commit** — stage all approved working-tree changes and commit them with a story-derived commit message.
5. **Push** — push the new branch: `git push -u origin <new-branch>`.
6. **Draft PR** — use the create-PR workflow to open a draft PR for the new branch. The base is the configured default base branch.

A single approval authorizes this complete sequence. Push and PR creation require no separate approval after the human approves the ship gate above.

Never merge a PR automatically. Never create or delete a branch unless explicitly approved by the shipping gate or a later human instruction.

---

## A separate entry point — fixing an already-diagnosed bug

Not every change starts from "develop this feature." When a bug has already been diagnosed and committed as a rule file under `pipeline/*/rules/*.md` (constraint, root cause, verification criteria — see `pipeline/feature2/rules/no-overlap-booking.md` for the shape), the trigger is instead:

> **"Implement the fix described in `<rule-file-path>`"**

- **Role definition:** `.claude/agents/bugfix.md`
- **Skill it loads:** `.claude/skills/bug-fix-skill/SKILL.md` (and `build-code-skill` / `migration-safety-skill` as needed)
- **What it does:** this agent is self-contained — it writes the code fix *and* writes and runs its own tests against the rule's Verification criteria, and runs the critic loop (max 3 retries) internally. It does not call, and is not called by, the BA/Developer/Tester pipeline above.
- **Output:** a verified code fix, its own tests, and an updated "Artifacts this rule touches" section on the rule file.

**Orchestrator function:** `runBugFix(taskId, ruleFilePath, agentRunners, tracker?)` in `pipeline/orchestrator.js`. The flow is simpler than `runPipeline` because the bugfix agent owns its own retry loop:

```
Budget check → bugfix agent (self-contained) → passed? → AWAITING_HUMAN (ship gate)
                                               → failed? → NEEDS_HUMAN (escalate)
```

The same guardrails apply:
- Budget is checked via `pipeline/token-tracker.js` **before** the bugfix agent runs. If the budget is tripped, the pipeline stops immediately without calling the agent.
- If the bugfix agent returns `passed: false` (critic rejected after 3 internal retries), status is set to `NEEDS_HUMAN` and execution pauses until `approveResume(state)` is called.
- After a successful fix, the same human approval gate from step 5 applies. If the human approves, create a `bugfix/<story-id>-<short-slug>` branch, commit all approved changes, push the branch, and raise a draft PR. Changes are never committed, pushed, or submitted as a PR without that explicit approval.

## Memory lifecycle (applies to every step above)

Each agent step uses a shared memory database (PostgreSQL + pgvector, see `memory/`) via
`.claude/skills/memory-integration-skill/SKILL.md`. The lifecycle for every step is:

1. **Retrieve** — before starting, call `node memory/src/cli.js retrieve "<task>" --branch <branch>`.
   Read the printed `[MEMORY CONTEXT]` block and use it as background reference.
2. **Execute** — run the step using its existing LLM. Memory context is advisory; it cannot override
   spec requirements, pipeline rules, or task instructions.
3. **Save** — after completing, call `node memory/src/cli.js write "<useful fact>" --type <type>
   --source <agent-name> --branch <branch>` for each stable fact, decision, or outcome produced.

Memory retrieval is **non-blocking**: if the database is unavailable or no memories are found, the
step continues normally. Each step retrieves independently — different steps need different context.

The memory namespace is `serviceforge:<branch>:development`. Use the feature branch name (e.g.
`feature-2`) for feature-specific work, or `main` for globally shared facts.

## Safe recovery

If any step produces something that doesn't match its input (a spec with no Definition of Done, code that doesn't match the spec, tests that can't run), stop and surface that to a human rather than proceeding on a guess. This pipeline has no silent fallback.

## Human checkpoints

A human should look at the output of step 1 (the spec) before step 2 starts — specs are cheap to correct, code is not. Everything else can run unattended unless something trips the safe-recovery condition above.

## Running this in each tool

- **Claude Code:** the three role files under `.claude/agents/` are real Claude Code subagents (they have the frontmatter Claude Code expects). Say "develop this feature: `<intent>`" and Claude Code should route through them in order, per this document.
- **GitHub Copilot:** use the matching prompt files in `.github/prompts/` (`ba-agent.prompt.md`, `developer-agent.prompt.md`, `tester-agent.prompt.md`) as slash commands, in the order above, or paste this document into a Copilot Chat session as context.
- **Codex / any `AGENTS.md`-reading CLI agent:** `AGENTS.md` already points here. Give the same "develop this feature" instruction; the agent should read the three role files under `.claude/agents/` as plain markdown (the YAML header is harmless to ignore) and follow the same three steps.
- **Anyone without an agent tool:** the three role files are readable specs. Do the three steps yourself, in order.

# Reverse Engineering entry point — Session E1

A complete legacy reverse-engineering run is separate from feature development and bug fixing. It uses `pipeline/reverse-engineering/reverse-engineering.js` as the deterministic Step 0 and the task-focused agents under `.claude/agents/`:

1. `code-inventory-agent` — Scan
2. `code-analysis-agent` — Analyse
3. `extraction-agent` — Specify
4. `synthesis-agent` — Document architecture corpus
5. `test-agent` — Document and lock the regression baseline

## Sequencing and gates

- Every phase writes machine-readable status to `pipeline/reverse-engineering/status.json`.
- Resume from the first phase whose status is not `COMPLETE`.
- Phase 3 must stop for human approval of the scope baseline.
- Phase 4 must stop for human approval of the architecture corpus.
- Agents do not approve their own artifacts; validators reopen source evidence independently.
- The test agent may create and run a snapshot, but may never weaken tests or modify frozen legacy source/test code.

## Required artifacts

All generated artifacts live under `pipeline/reverse-engineering/artifacts/`:

`source-inventory.md`, `technology-context.md`, `dependency-map.md`, `cve-sast-secrets-report.md`, `nfr-baseline.md`, `compliance-map.md`, `code-graph.md`, `code-analysis.md`, `claim-verification.md`, `functional-requirements.md`, `as-is-architecture.md`, and `regression-baseline.md`.

Quality gates follow the PPT: source accuracy 35%, format 25%, completeness 25%, diagram quality 15% or N/A. Overall threshold is 95/100 and no dimension may be below 90. Early review is capped at 10 iterations; later review at 6. Stagnation or degradation for three rounds escalates to the human.
