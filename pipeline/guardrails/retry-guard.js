/**
 * Orchestration Guardrail 6 — Retry & Escalation Control
 *
 * Prevents infinite Developer → Tester and Developer → Review loops by:
 *   - Capping Developer attempts at MAX_ATTEMPTS (3) per stage, independently.
 *   - Detecting the same unresolved failure appearing twice consecutively.
 *   - Blocking further LLM calls when the shared token-tracker budget trips.
 *   - Requiring explicit human approval (approveResume) before continuing after any escalation.
 *
 * Reuses pipeline/token-tracker.js for all budget enforcement.
 * No duplicate tracker or budget configuration is created here.
 */

import { checkBudget } from '../token-tracker.js';

export const MAX_ATTEMPTS = 3;

// ── State factory ─────────────────────────────────────────────────────────────

/**
 * Create retry state for one task run.
 * @param {string} taskId   - unique task identifier
 * @param {object} tracker  - shared token tracker from createTracker()
 */
export function createRetryState(taskId, tracker) {
  return {
    taskId,
    tracker,
    testerAttempts: 0,
    reviewAttempts: 0,
    testerHistory: [],   // normalized failure signatures, oldest first
    reviewHistory: [],
    status: 'RUNNING',   // 'RUNNING' | 'NEEDS_HUMAN' | 'PASSED'
    escalationReason: null,
    auditLog: [],
  };
}

// ── Failure normalization ─────────────────────────────────────────────────────

function normalizeTesterFailures(failures) {
  if (!Array.isArray(failures) || failures.length === 0) return null;
  return failures
    .map(f => `${f.testName ?? '?'}|${f.errorType ?? '?'}`)
    .sort()
    .join(';');
}

function normalizeReviewFindings(findings) {
  if (!Array.isArray(findings) || findings.length === 0) return null;
  return findings
    .map(f => `${f.area ?? '?'}.${f.item ?? '?'}|${String(f.summary ?? '').slice(0, 40)}`)
    .sort()
    .join(';');
}

// ── Audit helper ──────────────────────────────────────────────────────────────

function log(state, stage, action, reason, extra = {}) {
  state.auditLog.push({
    seq: state.auditLog.length + 1,
    timestamp: new Date().toISOString(),
    stage,
    action,
    reason,
    testerAttempts: state.testerAttempts,
    reviewAttempts: state.reviewAttempts,
    ...extra,
  });
}

function escalate(state, stage, reason, extra = {}) {
  state.status = 'NEEDS_HUMAN';
  state.escalationReason = reason;
  log(state, stage, 'escalate', reason, extra);
  return { action: 'escalate', reason };
}

// ── Pre-flight check ──────────────────────────────────────────────────────────

/**
 * Call before every Developer agent invocation.
 * Returns { allowed: false } when the pipeline must stop.
 *
 * @param {object} state               - from createRetryState
 * @param {'tester'|'review'} stage    - which loop is about to retry
 */
export function checkBeforeDevAgent(state, stage) {
  if (state.status === 'NEEDS_HUMAN') {
    return {
      allowed: false,
      reason: `Status is NEEDS_HUMAN — explicit human approval via approveResume() required before continuing. Escalation reason: ${state.escalationReason}`,
    };
  }

  const budget = checkBudget(state.tracker);
  if (!budget.allowed) {
    escalate(state, stage, budget.reason);
    return { allowed: false, reason: budget.reason };
  }

  return { allowed: true };
}

// ── Post-tester decision ──────────────────────────────────────────────────────

/**
 * Record a tester result and decide the next action.
 *
 * @param {object} state
 * @param {{ passed: boolean, failures: Array<{testName, errorType, details?}> }} result
 * @returns {{ action: 'proceed'|'retry'|'escalate', reason?, feedback? }}
 */
export function recordTesterResult(state, result) {
  const { passed, failures } = result ?? {};

  if (passed) {
    log(state, 'tester', 'proceed', 'All tests passed');
    return { action: 'proceed' };
  }

  // Actionability check — cannot retry without specific failure details
  if (!Array.isArray(failures) || failures.length === 0) {
    return escalate(state, 'tester',
      'Tester returned a failure with no actionable findings — human review required to clarify what must be fixed.');
  }

  // Budget check — stop before spending more tokens
  const budget = checkBudget(state.tracker);
  if (!budget.allowed) {
    return escalate(state, 'tester', budget.reason, { failures });
  }

  // Consecutive duplicate detection — same unresolved failure twice in a row
  const sig = normalizeTesterFailures(failures);
  const prev = state.testerHistory[state.testerHistory.length - 1];
  if (prev !== undefined && prev === sig) {
    return escalate(state, 'tester',
      `Same test failure appeared twice consecutively (signature: "${sig}"). Developer agent is not resolving it — human review required.`,
      { failureSignature: sig, attemptCount: state.testerAttempts });
  }

  // Increment attempt counter and record signature
  state.testerAttempts += 1;
  state.testerHistory.push(sig);

  // Attempt limit
  if (state.testerAttempts >= MAX_ATTEMPTS) {
    return escalate(state, 'tester',
      `Tester retry limit reached (${state.testerAttempts}/${MAX_ATTEMPTS} attempts). Developer agent did not resolve failures.`,
      { failureSignature: sig, attemptCount: state.testerAttempts });
  }

  // Retry with structured feedback
  const feedback = failures
    .map(f => `  • ${f.testName}: ${f.errorType ?? 'failure'}${f.details ? ' — ' + f.details : ''}`)
    .join('\n');
  log(state, 'tester', 'retry', `Attempt ${state.testerAttempts}/${MAX_ATTEMPTS}`, { failureSignature: sig });
  return {
    action: 'retry',
    reason: `Attempt ${state.testerAttempts}/${MAX_ATTEMPTS} — sending failures to Developer agent.`,
    feedback,
  };
}

// ── Post-review decision ──────────────────────────────────────────────────────

/**
 * Record a review result and decide the next action.
 *
 * @param {object} state
 * @param {{ verdict: 'Ship'|'No-Ship', findings: Array<{area, item, summary}> }} result
 * @returns {{ action: 'proceed'|'retry'|'escalate', reason?, feedback? }}
 */
export function recordReviewResult(state, result) {
  const { verdict, findings } = result ?? {};

  if (verdict === 'Ship') {
    log(state, 'review', 'proceed', 'Review verdict: Ship');
    return { action: 'proceed' };
  }

  // Actionability check
  if (!Array.isArray(findings) || findings.length === 0) {
    return escalate(state, 'review',
      'Review returned No-Ship with no actionable findings — human review required to identify what must be fixed.');
  }

  // Budget check
  const budget = checkBudget(state.tracker);
  if (!budget.allowed) {
    return escalate(state, 'review', budget.reason, { findings });
  }

  // Consecutive duplicate detection
  const sig = normalizeReviewFindings(findings);
  const prev = state.reviewHistory[state.reviewHistory.length - 1];
  if (prev !== undefined && prev === sig) {
    return escalate(state, 'review',
      `Same review finding appeared twice consecutively (signature: "${sig}"). Developer agent is not resolving it — human review required.`,
      { failureSignature: sig, attemptCount: state.reviewAttempts });
  }

  // Increment attempt counter and record signature
  state.reviewAttempts += 1;
  state.reviewHistory.push(sig);

  // Attempt limit
  if (state.reviewAttempts >= MAX_ATTEMPTS) {
    return escalate(state, 'review',
      `Review retry limit reached (${state.reviewAttempts}/${MAX_ATTEMPTS} attempts). Developer agent did not resolve findings.`,
      { failureSignature: sig, attemptCount: state.reviewAttempts });
  }

  // Retry with structured feedback
  const feedback = findings
    .map(f => `  • ${f.area}.${f.item}: ${f.summary}`)
    .join('\n');
  log(state, 'review', 'retry', `Attempt ${state.reviewAttempts}/${MAX_ATTEMPTS}`, { failureSignature: sig });
  return {
    action: 'retry',
    reason: `Attempt ${state.reviewAttempts}/${MAX_ATTEMPTS} — sending findings to Developer agent.`,
    feedback,
  };
}

// ── Human approval ────────────────────────────────────────────────────────────

/**
 * Resume execution after a NEEDS_HUMAN pause.
 * Clears NEEDS_HUMAN → RUNNING. Does NOT reset attempt counters.
 */
export function approveResume(state) {
  if (state.status !== 'NEEDS_HUMAN') {
    return { resumed: false, reason: 'State is not NEEDS_HUMAN — no approval needed.' };
  }
  state.status = 'RUNNING';
  log(state, 'human', 'approved', 'Human approved resumption after escalation.');
  return { resumed: true };
}

// ── Audit log ─────────────────────────────────────────────────────────────────

/** Return a copy of the full audit trail. */
export function getAuditLog(state) {
  return state.auditLog.slice();
}
