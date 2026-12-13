/**
 * pipeline/orchestrator.js — Orchestration loops for both pipeline entry points.
 *
 * Entry point 1 — "Develop this feature: <intent>"
 *   runPipeline(taskId, spec, agentRunners, tracker?)
 *   Pipeline: BA → Developer → Tester ↔ Developer (tester loop)
 *             → Review ↔ [Developer → Tester] (review loop, mandatory tester re-run)
 *             → AWAITING_HUMAN (ship gate)
 *
 * Entry point 2 — "Implement the fix described in <rule-file-path>"
 *   runBugFix(taskId, ruleFilePath, agentRunners, tracker?)
 *   Pipeline: bugfix agent (self-contained: applies fix + tests + critic loop internally)
 *             → AWAITING_HUMAN (ship gate)
 *   The bugfix agent handles its own critic retries (max 3). The orchestrator only
 *   enforces the budget guardrail and the human approval gate.
 *
 * Guardrail integration points:
 *   retry-guard.js  : createRetryState, checkBeforeDevAgent, recordTesterResult,
 *                     recordReviewResult, approveResume, getAuditLog
 *   token-tracker.js: createTracker, recordCall, checkBudget
 *
 * agentRunners shape for runPipeline (inject mocks for tests):
 *   {
 *     ba:        async (spec)                → { output: string }
 *     developer: async (spec, feedback|null) → { output: string }
 *     tester:    async (spec, devResult)     → { passed, failures, output }
 *     review:    async (spec, devResult)     → { verdict, findings, output }
 *   }
 *
 * agentRunners shape for runBugFix (inject mocks for tests):
 *   {
 *     bugfix: async (ruleFilePath) → { passed, output, reason? }
 *       passed: true  — fix applied, all tests and critic checks passed
 *       passed: false — agent exhausted its own retries; reason explains what failed
 *   }
 *
 * Status values returned by both entry points:
 *   'AWAITING_HUMAN' — completed; call approveShip(state) to finalise
 *   'NEEDS_HUMAN'    — guardrail escalation; call approveResume(state) to unblock
 *   'APPROVED'       — set by approveShip() after AWAITING_HUMAN
 */

import { createTracker, recordCall, checkBudget } from './token-tracker.js';
import {
  createRetryState,
  checkBeforeDevAgent,
  recordTesterResult,
  recordReviewResult,
  approveResume,
  getAuditLog,
} from './guardrails/retry-guard.js';

export { approveResume, getAuditLog };

// ── Audit helper ──────────────────────────────────────────────────────────────
// Writes orchestrator-level events into the same audit log as retry-guard.

function logOrch(state, event, data = {}) {
  state.auditLog.push({
    seq: state.auditLog.length + 1,
    timestamp: new Date().toISOString(),
    stage: event,
    action: event,
    testerAttempts: state.testerAttempts,
    reviewAttempts: state.reviewAttempts,
    ...data,
  });
}

// ── Budget guard ──────────────────────────────────────────────────────────────
// Called before every agent invocation (BA, Tester, Review).
// Developer calls use checkBeforeDevAgent() from retry-guard which does the same
// plus the NEEDS_HUMAN status check.

function budgetGuard(state, stageName) {
  if (state.status === 'NEEDS_HUMAN') {
    return { allowed: false, reason: state.escalationReason };
  }
  const pre = checkBudget(state.tracker);
  if (!pre.allowed) {
    state.status = 'NEEDS_HUMAN';
    state.escalationReason = pre.reason;
    logOrch(state, `${stageName}-budget-blocked`, { reason: pre.reason });
    return { allowed: false, reason: pre.reason };
  }
  return { allowed: true };
}

function needsHuman(reason) {
  return { status: 'NEEDS_HUMAN', reason };
}

// ── Tester stage (with retry loop) ────────────────────────────────────────────
// Runs the tester and handles tester ↔ developer retries.
// Returns { status: 'PASSED', devResult } or { status: 'NEEDS_HUMAN', reason }.

async function runTesterStage(state, spec, initialDevResult, agentRunners, tracker) {
  let devResult = initialDevResult;

  while (true) {
    // Budget check before tester call
    const pre = budgetGuard(state, 'tester');
    if (!pre.allowed) return needsHuman(pre.reason);

    // Run tester
    const testerRaw = await agentRunners.tester(spec, devResult);
    recordCall(tracker, String(spec), testerRaw.output ?? '');
    logOrch(state, 'tester-run', {
      passed: testerRaw.passed,
      failureCount: (testerRaw.failures ?? []).length,
    });

    const decision = recordTesterResult(state, testerRaw);

    if (decision.action === 'proceed') {
      logOrch(state, 'tester-passed', {});
      return { status: 'PASSED', devResult };
    }

    if (decision.action === 'escalate') {
      return needsHuman(decision.reason);
    }

    // 'retry' — budget + NEEDS_HUMAN guard before developer correction
    const devCheck = checkBeforeDevAgent(state, 'tester');
    if (!devCheck.allowed) return needsHuman(devCheck.reason);

    const corrected = await agentRunners.developer(spec, decision.feedback);
    recordCall(tracker, decision.feedback ?? '', corrected.output ?? '');
    logOrch(state, 'developer-correction', {
      loop: 'tester',
      attempt: state.testerAttempts,
    });
    devResult = corrected;
  }
}

// ── Review stage (with mandatory tester re-run on each correction) ────────────
// After every No-Ship correction the tester must pass before reviewing again.
// Returns { status: 'PASSED', devResult } or { status: 'NEEDS_HUMAN', reason }.

async function runReviewStage(state, spec, initialDevResult, agentRunners, tracker) {
  let devResult = initialDevResult;

  while (true) {
    // Budget check before review call
    const pre = budgetGuard(state, 'review');
    if (!pre.allowed) return needsHuman(pre.reason);

    // Run review
    const reviewRaw = await agentRunners.review(spec, devResult);
    recordCall(tracker, String(spec), reviewRaw.output ?? '');
    logOrch(state, 'review-run', {
      verdict: reviewRaw.verdict,
      findingCount: (reviewRaw.findings ?? []).length,
    });

    const decision = recordReviewResult(state, reviewRaw);

    if (decision.action === 'proceed') {
      logOrch(state, 'review-passed', {});
      return { status: 'PASSED', devResult };
    }

    if (decision.action === 'escalate') {
      return needsHuman(decision.reason);
    }

    // 'retry' — budget + NEEDS_HUMAN guard before developer correction
    const devCheck = checkBeforeDevAgent(state, 'review');
    if (!devCheck.allowed) return needsHuman(devCheck.reason);

    const corrected = await agentRunners.developer(spec, decision.feedback);
    recordCall(tracker, decision.feedback ?? '', corrected.output ?? '');
    logOrch(state, 'developer-correction', {
      loop: 'review',
      attempt: state.reviewAttempts,
    });
    devResult = corrected;

    // Mandatory regression check: tester must pass before reviewing again.
    // This prevents the review loop from bypassing regression testing.
    logOrch(state, 'tester-rerun-before-review', {});
    const testerCheck = await runTesterStage(state, spec, devResult, agentRunners, tracker);
    if (testerCheck.status === 'NEEDS_HUMAN') {
      return needsHuman(testerCheck.reason);
    }
    devResult = testerCheck.devResult;
    // Loop back to run review again on the now-tester-verified devResult.
  }
}

// ── Main pipeline ─────────────────────────────────────────────────────────────

/**
 * Run the full pipeline for one task.
 *
 * @param {string} taskId       — unique identifier for this run
 * @param {string} spec         — spec text or path, passed through to agent runners
 * @param {object} agentRunners — { ba, developer, tester, review }; inject mocks for tests
 * @param {object} [tracker]    — optional pre-built tracker (inject a tripped tracker to test budget exhaustion)
 *
 * @returns {{ status: 'AWAITING_HUMAN'|'NEEDS_HUMAN', state, auditLog, reason?, summary? }}
 */
export async function runPipeline(taskId, spec, agentRunners, tracker = null) {
  tracker = tracker ?? createTracker(taskId);
  const state = createRetryState(taskId, tracker);
  logOrch(state, 'pipeline-started', { taskId });

  // ── BA stage ──────────────────────────────────────────────────────────────
  const baGuard = budgetGuard(state, 'ba');
  if (!baGuard.allowed) {
    return { ...needsHuman(baGuard.reason), state, auditLog: getAuditLog(state) };
  }
  const baResult = await agentRunners.ba(spec);
  recordCall(tracker, String(spec), baResult.output ?? '');
  logOrch(state, 'ba-completed', {});

  // ── Developer — initial implementation ───────────────────────────────────
  // checkBeforeDevAgent handles both NEEDS_HUMAN status and budget.
  // The initial call does not consume a correction-retry counter.
  const devGuard = checkBeforeDevAgent(state, 'tester');
  if (!devGuard.allowed) {
    return { ...needsHuman(devGuard.reason), state, auditLog: getAuditLog(state) };
  }
  let devResult = await agentRunners.developer(spec, null);
  recordCall(tracker, String(spec), devResult.output ?? '');
  logOrch(state, 'developer-initial', {});

  // ── Tester stage ──────────────────────────────────────────────────────────
  const testerOutcome = await runTesterStage(state, spec, devResult, agentRunners, tracker);
  if (testerOutcome.status === 'NEEDS_HUMAN') {
    return { ...testerOutcome, state, auditLog: getAuditLog(state) };
  }
  devResult = testerOutcome.devResult;

  // ── Review stage ──────────────────────────────────────────────────────────
  const reviewOutcome = await runReviewStage(state, spec, devResult, agentRunners, tracker);
  if (reviewOutcome.status === 'NEEDS_HUMAN') {
    return { ...reviewOutcome, state, auditLog: getAuditLog(state) };
  }

  // ── Human ship approval gate ──────────────────────────────────────────────
  // Pipeline complete. Awaiting explicit human ship approval before branch/commit/push/PR operations.
  state.status = 'AWAITING_HUMAN';
  logOrch(state, 'ship-gate-reached', {});

  return {
    status: 'AWAITING_HUMAN',
    summary: `Task ${taskId}: implementation complete, all tests passed, review approved. Human ship approval required before creating a story/bug branch, committing, pushing, and opening a draft PR.`,
    state,
    auditLog: getAuditLog(state),
  };
}

// ── Ship approval ─────────────────────────────────────────────────────────────

/**
 * Approve shipping after a successful pipeline run.
 * Distinct from approveResume() which unblocks a guardrail escalation (NEEDS_HUMAN).
 * AWAITING_HUMAN = implementation done, waiting for approval to create a branch, commit, push, and raise a draft PR.
 * NEEDS_HUMAN    = guardrail blocked, waiting for human to say "it's safe to retry".
 *
 * @param {object} state — from runPipeline result
 * @returns {{ approved: boolean, reason?: string }}
 */
export function approveShip(state) {
  if (state.status !== 'AWAITING_HUMAN') {
    return {
      approved: false,
      reason: `Cannot approve ship: current status is '${state.status}', expected 'AWAITING_HUMAN'.`,
    };
  }
  state.status = 'APPROVED';
  logOrch(state, 'ship-approved', {});
  return { approved: true };
}

// ── Bug fix entry point ───────────────────────────────────────────────────────

/**
 * Run the bug fix pipeline for one already-diagnosed rule file.
 * Trigger: "Implement the fix described in <rule-file-path>"
 *
 * The bugfix agent is self-contained — it applies the fix, writes and runs its own
 * tests, and runs the critic loop (max 3 retries) internally. The orchestrator's job
 * is to enforce the budget guardrail before the agent runs and present the human
 * approval gate when the agent succeeds.
 *
 * @param {string} taskId        — unique identifier for this run
 * @param {string} ruleFilePath  — path to the rule file, e.g. pipeline/rules/no-overlap-booking.md
 * @param {object} agentRunners  — { bugfix: async (ruleFilePath) → { passed, output, reason? } }
 * @param {object} [tracker]     — optional pre-built tracker (inject a tripped tracker to test budget exhaustion)
 *
 * @returns {{ status: 'AWAITING_HUMAN'|'NEEDS_HUMAN', state, auditLog, reason?, summary? }}
 */
export async function runBugFix(taskId, ruleFilePath, agentRunners, tracker = null) {
  tracker = tracker ?? createTracker(taskId);
  const state = createRetryState(taskId, tracker);
  logOrch(state, 'bugfix-started', { taskId, ruleFilePath });

  // Budget check before bugfix agent runs
  const guard = budgetGuard(state, 'bugfix');
  if (!guard.allowed) {
    return { ...needsHuman(guard.reason), state, auditLog: getAuditLog(state) };
  }

  // Run the bugfix agent. It handles its own critic loop internally (max 3 retries).
  const bugfixResult = await agentRunners.bugfix(ruleFilePath);
  recordCall(tracker, ruleFilePath, bugfixResult.output ?? '');
  logOrch(state, 'bugfix-completed', { passed: bugfixResult.passed });

  if (!bugfixResult.passed) {
    // Agent exhausted its own retries or encountered an unresolvable issue.
    const reason = bugfixResult.reason
      ?? 'Bugfix agent could not resolve the issue after maximum retries. Human review required.';
    state.status = 'NEEDS_HUMAN';
    state.escalationReason = reason;
    logOrch(state, 'bugfix-escalated', { reason });
    return { status: 'NEEDS_HUMAN', reason, state, auditLog: getAuditLog(state) };
  }

  // Fix verified — human approval gate before branch, commit, push, and draft PR operations.
  state.status = 'AWAITING_HUMAN';
  logOrch(state, 'ship-gate-reached', {});

  return {
    status: 'AWAITING_HUMAN',
    summary: `Bug fix for ${ruleFilePath}: fix applied and verified. Human approval required before creating a bugfix branch, committing, pushing, and opening a draft PR.`,
    state,
    auditLog: getAuditLog(state),
  };
}

// ── Reverse Engineering entry point (Session E1) ─────────────────────────────

/**
 * Dispatches Scan, Analyse, Specify, and Document using injected task agents.
 * The function owns sequencing, status, gates and resume behavior only.
 * It does not perform analysis or approve agent deliverables.
 *
 * @param {string} repoRoot
 * @param {object} agentRunners { scan, analyse, specify, document, test }
 * @returns Promise<{ status, firstIncomplete, state }>
 */
export async function runReverseEngineering(repoRoot, agentRunners) {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const statusPath = path.join(repoRoot, 'pipeline', 'reverse-engineering', 'status.json');
  let status = {
    task: 'module-e-session-e1',
    resumedFrom: 'scan',
    phases: {
      scan: { status: 'PENDING' }, analyse: { status: 'PENDING' },
      specify: { status: 'PENDING' }, document: { status: 'PENDING' },
    },
    gates: {
      architectureCorpus: { status: 'PENDING_HUMAN_APPROVAL' },
      scopeBaseline: { status: 'PENDING_HUMAN_APPROVAL' },
    },
  };
  if (fs.existsSync(statusPath)) status = JSON.parse(fs.readFileSync(statusPath, 'utf8'));

  const save = () => fs.writeFileSync(statusPath, JSON.stringify(status, null, 2) + '\n', 'utf8');
  const steps = [
    ['scan', 'scan'], ['analyse', 'analyse'], ['specify', 'specify'], ['document', 'document'],
  ];

  for (const [phase, runnerName] of steps) {
    if (status.phases[phase]?.status === 'COMPLETE') continue;
    status.resumedFrom = phase;
    status.phases[phase] = { status: 'IN_PROGRESS' };
    save();

    const result = await agentRunners[runnerName]({
      repoRoot,
      artifacts: path.join(repoRoot, 'pipeline', 'reverse-engineering', 'artifacts'),
    });
    if (!result?.passed) {
      status.phases[phase] = { status: 'NEEDS_HUMAN', reason: result?.reason ?? 'Phase validation failed' };
      save();
      return { status: 'NEEDS_HUMAN', firstIncomplete: phase, state: status };
    }
    status.phases[phase] = { status: 'COMPLETE', evidence: result.evidence ?? null };
    save();

    if (phase === 'specify') {
      if (status.gates.scopeBaseline.status !== 'APPROVED') {
        save();
        return { status: 'AWAITING_HUMAN', firstIncomplete: 'scopeBaseline', state: status };
      }
    }
    if (phase === 'document') {
      if (status.gates.architectureCorpus.status !== 'APPROVED') {
        save();
        return { status: 'AWAITING_HUMAN', firstIncomplete: 'architectureCorpus', state: status };
      }
    }
  }

  status.resumedFrom = null;
  save();
  return { status: 'COMPLETE', firstIncomplete: null, state: status };
}

export function approveReverseEngineeringGate(status, gateName, approver) {
  if (!status?.gates?.[gateName]) return { approved: false, reason: 'Unknown gate' };
  status.gates[gateName] = {
    status: 'APPROVED', approver: String(approver), approvedAt: new Date().toISOString(),
  };
  return { approved: true };
}
