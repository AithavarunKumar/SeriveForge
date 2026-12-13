// Run: node pipeline/guardrails/retry-guard.test.js
// Tests for Orchestration Guardrail 6 — Retry & Escalation Control.
// 11 scenarios covering all requirements in the specification.

import {
  createRetryState,
  checkBeforeDevAgent,
  recordTesterResult,
  recordReviewResult,
  approveResume,
  getAuditLog,
  MAX_ATTEMPTS,
} from './retry-guard.js';
import { createTracker, recordCall, BUDGET } from '../token-tracker.js';

let pass = 0, fail = 0;
function assert(label, ok, detail = '') {
  if (ok) { console.log('  ✓', label); pass++; }
  else     { console.error('  ✗', label, detail ? '— ' + detail : ''); fail++; }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function freshState(id = 'task-test') {
  return createRetryState(id, createTracker(id));
}

const TESTER_FAIL_A = { passed: false, failures: [{ testName: 'AC-1 — happy path', errorType: 'AssertionError', details: 'Expected 201' }] };
const TESTER_FAIL_B = { passed: false, failures: [{ testName: 'AC-4 — 404 message', errorType: 'ExpectationFailed', details: 'Wrong string' }] };
const TESTER_PASS   = { passed: true,  failures: [] };

const REVIEW_NOSHIP_A = { verdict: 'No-Ship', findings: [{ area: '1', item: '1.1', summary: 'Missing jobId column in table' }] };
const REVIEW_NOSHIP_B = { verdict: 'No-Ship', findings: [{ area: '3', item: '3.1', summary: 'Scan log missing entry for file' }] };
const REVIEW_SHIP     = { verdict: 'Ship',    findings: [] };

// ── Scenario 1: Tester passes on second attempt ───────────────────────────────
console.log('\n[1] Tester passes on second attempt');
{
  const s = freshState('sc1');

  const r1 = recordTesterResult(s, TESTER_FAIL_A);
  assert('first attempt → retry',              r1.action === 'retry');
  assert('feedback is provided',               typeof r1.feedback === 'string' && r1.feedback.includes('AC-1'));
  assert('testerAttempts is 1',                s.testerAttempts === 1);

  const r2 = recordTesterResult(s, TESTER_PASS);
  assert('second attempt passes → proceed',    r2.action === 'proceed');
  assert('status remains RUNNING',             s.status === 'RUNNING');
}

// ── Scenario 2: Tester reaches maximum retry limit ───────────────────────────
console.log('\n[2] Tester reaches maximum retry limit (3 attempts)');
{
  const s = freshState('sc2');
  // Use different failures each time so the consecutive-duplicate check
  // does not fire before the limit check.
  const f1 = { passed: false, failures: [{ testName: 'T1', errorType: 'E1' }] };
  const f2 = { passed: false, failures: [{ testName: 'T2', errorType: 'E2' }] };
  const f3 = { passed: false, failures: [{ testName: 'T3', errorType: 'E3' }] };

  assert('attempt 1 → retry',   recordTesterResult(s, f1).action === 'retry');
  assert('attempt 2 → retry',   recordTesterResult(s, f2).action === 'retry');

  const r3 = recordTesterResult(s, f3);
  assert('attempt 3 → escalate',              r3.action === 'escalate');
  assert('reason mentions limit',             r3.reason.includes('limit'));
  assert('reason mentions attempt count',     r3.reason.includes(`${MAX_ATTEMPTS}`));
  assert('status is NEEDS_HUMAN',             s.status === 'NEEDS_HUMAN');
  assert('testerAttempts is MAX',             s.testerAttempts === MAX_ATTEMPTS);
}

// ── Scenario 3: Review reaches its independent retry limit ───────────────────
console.log('\n[3] Review reaches independent retry limit — tester counter unaffected');
{
  const s = freshState('sc3');
  const a = { verdict: 'No-Ship', findings: [{ area: '1', item: '1.1', summary: 'Finding A' }] };
  const b = { verdict: 'No-Ship', findings: [{ area: '2', item: '2.1', summary: 'Finding B' }] };
  const c = { verdict: 'No-Ship', findings: [{ area: '3', item: '3.1', summary: 'Finding C' }] };

  assert('review attempt 1 → retry',   recordReviewResult(s, a).action === 'retry');
  assert('review attempt 2 → retry',   recordReviewResult(s, b).action === 'retry');

  const r3 = recordReviewResult(s, c);
  assert('review attempt 3 → escalate',         r3.action === 'escalate');
  assert('reviewAttempts is MAX',               s.reviewAttempts === MAX_ATTEMPTS);
  assert('testerAttempts remains 0',            s.testerAttempts === 0);
  assert('status is NEEDS_HUMAN',               s.status === 'NEEDS_HUMAN');
}

// ── Scenario 4: Same failure repeats twice consecutively ─────────────────────
console.log('\n[4] Same failure repeats twice consecutively → escalate');
{
  const s = freshState('sc4');

  const r1 = recordTesterResult(s, TESTER_FAIL_A);
  assert('first occurrence → retry',            r1.action === 'retry');

  const r2 = recordTesterResult(s, TESTER_FAIL_A);  // identical signature
  assert('second consecutive identical → escalate',  r2.action === 'escalate');
  assert('reason mentions consecutive',              r2.reason.includes('twice consecutively'));
  assert('status is NEEDS_HUMAN',                    s.status === 'NEEDS_HUMAN');
  assert('escalated before reaching limit',          s.testerAttempts < MAX_ATTEMPTS);
}

// ── Scenario 5: Different failures do not trigger false duplicate ─────────────
console.log('\n[5] Different failures — no false duplicate detection');
{
  const s = freshState('sc5');

  const r1 = recordTesterResult(s, TESTER_FAIL_A);
  assert('first (sig A) → retry',         r1.action === 'retry');

  const r2 = recordTesterResult(s, TESTER_FAIL_B);  // different test/errorType
  assert('second (sig B) → retry, not escalate',  r2.action === 'retry');
  assert('testerAttempts is 2',                   s.testerAttempts === 2);
  assert('status still RUNNING',                  s.status === 'RUNNING');
}

// ── Scenario 6: 100,000-token budget exceeded ────────────────────────────────
console.log('\n[6] Token budget exceeded (100,000 tokens)');
{
  const tracker = createTracker('sc6');
  // Exhaust the token budget
  const bigText = 'x'.repeat(BUDGET.maxTokensPerTask * 4 + 4);
  recordCall(tracker, bigText, '');
  assert('tracker is tripped',   tracker.tripped);

  const s = createRetryState('sc6', tracker);
  const r = checkBeforeDevAgent(s, 'tester');
  assert('checkBeforeDevAgent blocked',     !r.allowed);
  assert('reason mentions escalation',      r.reason.includes('Escalate') || r.reason.includes('budget'));
  assert('status is NEEDS_HUMAN',           s.status === 'NEEDS_HUMAN');
}

// ── Scenario 7: $2 cost budget exceeded ──────────────────────────────────────
console.log('\n[7] Cost budget exceeded ($2)');
{
  const tracker = createTracker('sc7');
  // ~$3 of output tokens → over $2 limit
  recordCall(tracker, '', '', { input_tokens: 0, output_tokens: 200_000 });
  assert('tracker tripped on cost',   tracker.tripped);

  const s = createRetryState('sc7', tracker);
  const r = checkBeforeDevAgent(s, 'review');
  assert('blocked on cost trip',   !r.allowed);
  assert('status is NEEDS_HUMAN',  s.status === 'NEEDS_HUMAN');
}

// ── Scenario 8: 15 LLM calls reached ─────────────────────────────────────────
console.log('\n[8] LLM call limit reached (15 calls)');
{
  const tracker = createTracker('sc8');
  for (let i = 0; i < BUDGET.maxLlmCalls; i++) recordCall(tracker, 'hi', 'hi');
  assert('tracker tripped on calls',   tracker.tripped);

  const s = createRetryState('sc8', tracker);
  const r = checkBeforeDevAgent(s, 'tester');
  assert('blocked on call limit',  !r.allowed);
  assert('status is NEEDS_HUMAN',  s.status === 'NEEDS_HUMAN');
}

// ── Scenario 9: Missing or ambiguous findings trigger escalation ──────────────
console.log('\n[9] Missing / ambiguous findings trigger escalation');
{
  // null failures
  const s1 = freshState('sc9a');
  const r1 = recordTesterResult(s1, { passed: false, failures: null });
  assert('null failures → escalate',   r1.action === 'escalate');
  assert('status NEEDS_HUMAN (null)',  s1.status === 'NEEDS_HUMAN');

  // empty failures array
  const s2 = freshState('sc9b');
  const r2 = recordTesterResult(s2, { passed: false, failures: [] });
  assert('empty failures → escalate',   r2.action === 'escalate');

  // null review findings
  const s3 = freshState('sc9c');
  const r3 = recordReviewResult(s3, { verdict: 'No-Ship', findings: null });
  assert('null review findings → escalate',   r3.action === 'escalate');

  // empty review findings
  const s4 = freshState('sc9d');
  const r4 = recordReviewResult(s4, { verdict: 'No-Ship', findings: [] });
  assert('empty review findings → escalate',  r4.action === 'escalate');
}

// ── Scenario 10: Human approval required before resuming ─────────────────────
console.log('\n[10] Human approval gate');
{
  const s = freshState('sc10');

  // Force escalation
  recordTesterResult(s, { passed: false, failures: null });
  assert('status is NEEDS_HUMAN after escalation',   s.status === 'NEEDS_HUMAN');

  // Pipeline must be blocked
  const blocked = checkBeforeDevAgent(s, 'tester');
  assert('checkBeforeDevAgent blocked while NEEDS_HUMAN',   !blocked.allowed);
  assert('block reason mentions approveResume',             blocked.reason.includes('approveResume'));

  // Human approves
  const resumed = approveResume(s);
  assert('approveResume returns resumed: true',   resumed.resumed);
  assert('status returns to RUNNING',             s.status === 'RUNNING');

  // Pipeline is now unblocked
  const unblocked = checkBeforeDevAgent(s, 'tester');
  assert('checkBeforeDevAgent allowed after approval',   unblocked.allowed);

  // Calling approveResume when already RUNNING does nothing
  const noop = approveResume(s);
  assert('approveResume noop when not NEEDS_HUMAN',   !noop.resumed);
}

// ── Scenario 11: New tasks start with fresh counters ─────────────────────────
console.log('\n[11] New task starts with fresh counters');
{
  // Exhaust one state
  const s1 = freshState('sc11a');
  recordTesterResult(s1, { passed: false, failures: [{ testName: 'T1', errorType: 'E1' }] });
  recordTesterResult(s1, { passed: false, failures: [{ testName: 'T2', errorType: 'E2' }] });
  assert('sc11a testerAttempts is 2 after two failures',   s1.testerAttempts === 2);

  // A fresh task is completely independent
  const s2 = freshState('sc11b');
  assert('new task testerAttempts starts at 0',   s2.testerAttempts === 0);
  assert('new task reviewAttempts starts at 0',   s2.reviewAttempts === 0);
  assert('new task status is RUNNING',            s2.status === 'RUNNING');
  assert('new task auditLog is empty',            s2.auditLog.length === 0);
  assert('new task testerHistory is empty',       s2.testerHistory.length === 0);
  assert('new task reviewHistory is empty',       s2.reviewHistory.length === 0);
}

// ── Audit log spot-check ──────────────────────────────────────────────────────
console.log('\n[Audit] Audit log records every action');
{
  const s = freshState('sc-audit');
  recordTesterResult(s, TESTER_FAIL_A);  // retry
  recordTesterResult(s, TESTER_PASS);    // proceed

  const log = getAuditLog(s);
  assert('log has 2 entries',           log.length === 2);
  assert('first entry action is retry', log[0].action === 'retry');
  assert('first entry has timestamp',   typeof log[0].timestamp === 'string');
  assert('first entry has stage',       log[0].stage === 'tester');
  assert('second entry is proceed',     log[1].action === 'proceed');
  assert('getAuditLog returns a copy',  getAuditLog(s) !== getAuditLog(s));
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${'='.repeat(55)}`);
console.log(`retry-guard tests: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
