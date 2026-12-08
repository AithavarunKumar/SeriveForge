// Run: node pipeline/orchestrator.test.js
// Integration tests for pipeline/orchestrator.js.
// All agent runners are mock functions — no real agents, backends, or file I/O.

import { runPipeline, runBugFix, approveShip, approveResume, getAuditLog } from './orchestrator.js';
import { createTracker, recordCall, BUDGET } from './token-tracker.js';
import { createRetryState, checkBeforeDevAgent } from './guardrails/retry-guard.js';

let pass = 0, fail = 0;
function assert(label, ok, detail = '') {
  if (ok) { console.log('  ✓', label); pass++; }
  else     { console.error('  ✗', label, detail ? '— ' + detail : ''); fail++; }
}

// ── Mock-builder helpers ───────────────────────────────────────────────────────

function makeRunners({ testerResponses, reviewResponses, onDeveloper } = {}) {
  let testerIdx = 0;
  let reviewIdx = 0;
  return {
    ba:        async () => ({ output: 'ba-done' }),
    developer: async (spec, feedback) => {
      if (onDeveloper) onDeveloper(feedback);
      return { output: `dev-${Date.now()}` };
    },
    tester: async () => {
      const r = testerResponses?.[testerIdx] ?? { passed: true, failures: [], output: 'pass' };
      testerIdx++;
      return r;
    },
    review: async () => {
      const r = reviewResponses?.[reviewIdx] ?? { verdict: 'Ship', findings: [], output: 'ship' };
      reviewIdx++;
      return r;
    },
  };
}

function testerFail(testName = 'T', n = 0) {
  return {
    passed: false,
    failures: [{ testName: `${testName}${n}`, errorType: `E${n}`, details: `detail-${n}` }],
    output: 'tester-fail',
  };
}

function reviewNoShip(n = 0) {
  return {
    verdict: 'No-Ship',
    findings: [{ area: `${n + 1}`, item: `${n + 1}.1`, summary: `Finding ${n}` }],
    output: 'review-nship',
  };
}

// ── Scenario 1: Developer → Tester fail → Developer retry → Tester pass ───────
console.log('\n[1] Dev → Tester fail → Dev retry → Tester pass → Review Ship → AWAITING_HUMAN');
{
  let devCallCount = 0;
  const runners = makeRunners({
    testerResponses: [testerFail('AC', 1), { passed: true, failures: [], output: 'pass' }],
    reviewResponses: [{ verdict: 'Ship', findings: [], output: 'ship' }],
    onDeveloper: () => { devCallCount++; },
  });

  const result = await runPipeline('sc1', 'my-spec', runners);

  assert('sc1: status is AWAITING_HUMAN',       result.status === 'AWAITING_HUMAN');
  assert('sc1: testerAttempts is 1',            result.state.testerAttempts === 1);
  assert('sc1: developer called twice',         devCallCount === 2, `devCallCount=${devCallCount}`);
  assert('sc1: audit log has tester-run entries',
    result.auditLog.some(e => e.stage === 'tester-run'));
  assert('sc1: audit log has developer-correction entry',
    result.auditLog.some(e => e.stage === 'developer-correction'));
  assert('sc1: audit log has ship-gate-reached entry',
    result.auditLog.some(e => e.stage === 'ship-gate-reached'));
}

// ── Scenario 2: Repeated identical failure → NEEDS_HUMAN ──────────────────────
console.log('\n[2] Same tester failure twice consecutively → NEEDS_HUMAN');
{
  // Both tester runs return the same failure signature (same testName + errorType)
  const sameFail = testerFail('AC', 1);
  const runners = makeRunners({
    testerResponses: [sameFail, sameFail],
  });

  const result = await runPipeline('sc2', 'my-spec', runners);

  assert('sc2: status is NEEDS_HUMAN',          result.status === 'NEEDS_HUMAN');
  assert('sc2: reason mentions consecutive',    result.reason.includes('twice consecutively'));
  assert('sc2: testerAttempts < MAX',           result.state.testerAttempts < 3,
    `testerAttempts=${result.state.testerAttempts}`);
  assert('sc2: state.status is NEEDS_HUMAN',    result.state.status === 'NEEDS_HUMAN');
  assert('sc2: audit log has escalate entry',
    result.auditLog.some(e => e.action === 'escalate'));
}

// ── Scenario 3: Tester maximum attempts reached → NEEDS_HUMAN ─────────────────
console.log('\n[3] Three different tester failures (max attempts) → NEEDS_HUMAN');
{
  // Three different failures — no consecutive duplicate, so limit check fires
  const runners = makeRunners({
    testerResponses: [testerFail('T', 1), testerFail('T', 2), testerFail('T', 3)],
  });

  const result = await runPipeline('sc3', 'my-spec', runners);

  assert('sc3: status is NEEDS_HUMAN',          result.status === 'NEEDS_HUMAN');
  assert('sc3: reason mentions retry limit',    result.reason.includes('limit'));
  assert('sc3: testerAttempts is 3',            result.state.testerAttempts === 3,
    `testerAttempts=${result.state.testerAttempts}`);
  assert('sc3: review never ran',
    !result.auditLog.some(e => e.stage === 'review-run'));
}

// ── Scenario 4: Review independent retry limit + mandatory tester re-run ───────
console.log('\n[4] Review independent limit — tester re-runs after each correction');
{
  let testerCallCount = 0, reviewCallCount = 0;
  const runners = {
    ba:        async () => ({ output: 'ba' }),
    developer: async () => ({ output: `dev-${Date.now()}` }),
    tester:    async () => { testerCallCount++; return { passed: true, failures: [], output: 'pass' }; },
    review:    async () => {
      const n = reviewCallCount++;
      return reviewNoShip(n);
    },
  };

  const result = await runPipeline('sc4', 'my-spec', runners);

  assert('sc4: status is NEEDS_HUMAN',          result.status === 'NEEDS_HUMAN');
  assert('sc4: reviewAttempts is 3',            result.state.reviewAttempts === 3,
    `reviewAttempts=${result.state.reviewAttempts}`);
  assert('sc4: testerAttempts is 0',            result.state.testerAttempts === 0,
    `testerAttempts=${result.state.testerAttempts}`);
  // Tester ran: 1 initial + 2 re-runs (one per correction before the 3rd review call escalates)
  assert('sc4: tester re-ran after each review correction',
    testerCallCount === 3, `testerCallCount=${testerCallCount}`);
  assert('sc4: audit log has tester-rerun-before-review entries',
    result.auditLog.filter(e => e.stage === 'tester-rerun-before-review').length === 2,
    `rerun-entries=${result.auditLog.filter(e => e.stage === 'tester-rerun-before-review').length}`);
}

// ── Scenario 5: Budget exhaustion stops all further agent calls ────────────────
console.log('\n[5] Pre-tripped token budget → NEEDS_HUMAN before any agent runs');
{
  const trippedTracker = createTracker('sc5');
  recordCall(trippedTracker, 'x'.repeat(BUDGET.maxTokensPerTask * 4 + 4), '');
  assert('sc5: tracker is tripped pre-run', trippedTracker.tripped);

  let baInvoked = false, devInvoked = false;
  const runners = {
    ba:        async () => { baInvoked = true;  return { output: 'ba' }; },
    developer: async () => { devInvoked = true; return { output: 'dev' }; },
    tester:    async () => ({ passed: true, failures: [], output: 'pass' }),
    review:    async () => ({ verdict: 'Ship', findings: [], output: 'ship' }),
  };

  const result = await runPipeline('sc5', 'my-spec', runners, trippedTracker);

  assert('sc5: status is NEEDS_HUMAN',          result.status === 'NEEDS_HUMAN');
  assert('sc5: BA was not invoked',             !baInvoked);
  assert('sc5: Developer was not invoked',      !devInvoked);
  assert('sc5: reason mentions budget',
    result.reason.toLowerCase().includes('budget') || result.reason.toLowerCase().includes('token') ||
    result.reason.toLowerCase().includes('exceeded') || result.reason.toLowerCase().includes('escalate'));
}

// ── Scenario 6: Human approval gate — ship approval required ──────────────────
console.log('\n[6] Ship approval gate — AWAITING_HUMAN requires explicit approveShip');
{
  const runners = makeRunners();   // all defaults: tester passes, review Ships

  const result = await runPipeline('sc6', 'my-spec', runners);

  // Pipeline returns AWAITING_HUMAN
  assert('sc6: status is AWAITING_HUMAN',       result.status === 'AWAITING_HUMAN');
  assert('sc6: state.status is AWAITING_HUMAN', result.state.status === 'AWAITING_HUMAN');
  assert('sc6: summary is present',             typeof result.summary === 'string' && result.summary.length > 0);

  // approveShip fails on wrong status
  const wrongState = createRetryState('sc6b', createTracker('sc6b'));
  const earlyShip = approveShip(wrongState);   // status is 'RUNNING', not 'AWAITING_HUMAN'
  assert('sc6: approveShip fails when not AWAITING_HUMAN', !earlyShip.approved);
  assert('sc6: reason explains wrong status',   earlyShip.reason.includes('AWAITING_HUMAN'));

  // approveShip succeeds after AWAITING_HUMAN
  const ship = approveShip(result.state);
  assert('sc6: approveShip returns approved:true',  ship.approved);
  assert('sc6: state.status is APPROVED after ship', result.state.status === 'APPROVED');

  // approveShip is idempotent-safe — second call fails cleanly
  const ship2 = approveShip(result.state);
  assert('sc6: second approveShip fails',       !ship2.approved);

  // approveResume (escalation gate) has no effect in APPROVED state
  const resume = approveResume(result.state);
  assert('sc6: approveResume no-ops in APPROVED state', !resume.resumed);

  // Audit log includes ship-approved entry — check live log (snapshot was taken before approveShip)
  assert('sc6: audit log has ship-approved entry',
    getAuditLog(result.state).some(e => e.stage === 'ship-approved'));
}

// ── Escalation unblock: NEEDS_HUMAN blocked until approveResume ───────────────
console.log('\n[Unblock] NEEDS_HUMAN blocks further agent calls until approveResume');
{
  // Force escalation via null failures (not actionable)
  const badRunners = makeRunners({
    testerResponses: [{ passed: false, failures: null, output: 'fail' }],
  });
  const result = await runPipeline('sc-unblock', 'my-spec', badRunners);
  assert('unblock: escalated to NEEDS_HUMAN',   result.state.status === 'NEEDS_HUMAN');

  // checkBeforeDevAgent blocks further calls
  const blocked = checkBeforeDevAgent(result.state, 'tester');
  assert('unblock: dev agent blocked while NEEDS_HUMAN', !blocked.allowed);

  // approveResume clears the block
  const resumed = approveResume(result.state);
  assert('unblock: approveResume returns resumed:true',  resumed.resumed);
  assert('unblock: status is RUNNING after approveResume', result.state.status === 'RUNNING');

  // Now dev agent is unblocked
  const unblocked = checkBeforeDevAgent(result.state, 'tester');
  assert('unblock: dev agent allowed after approveResume', unblocked.allowed);
}

// ── Audit log completeness ────────────────────────────────────────────────────
console.log('\n[Audit] Audit log records all pipeline events on a happy path');
{
  const runners = makeRunners();
  const result = await runPipeline('sc-audit', 'my-spec', runners);
  const stages = result.auditLog.map(e => e.stage);

  assert('audit: pipeline-started logged',      stages.includes('pipeline-started'));
  assert('audit: ba-completed logged',          stages.includes('ba-completed'));
  assert('audit: developer-initial logged',     stages.includes('developer-initial'));
  assert('audit: tester-run logged',            stages.includes('tester-run'));
  assert('audit: tester-passed logged',         stages.includes('tester-passed'));
  assert('audit: review-run logged',            stages.includes('review-run'));
  assert('audit: review-passed logged',         stages.includes('review-passed'));
  assert('audit: ship-gate-reached logged',     stages.includes('ship-gate-reached'));
  assert('audit: seq numbers are sequential',
    result.auditLog.every((e, i) => e.seq === i + 1));
}

// ── Bug fix entry point ───────────────────────────────────────────────────────
console.log('\n[BF-1] Bug fix succeeds → AWAITING_HUMAN');
{
  const runners = {
    bugfix: async () => ({ passed: true, output: 'fix applied, all tests pass' }),
  };

  const result = await runBugFix('bf1', 'pipeline/rules/no-overlap-booking.md', runners);

  assert('bf1: status is AWAITING_HUMAN',       result.status === 'AWAITING_HUMAN');
  assert('bf1: summary mentions rule file',      result.summary.includes('no-overlap-booking.md'));
  assert('bf1: audit has bugfix-started',        result.auditLog.some(e => e.stage === 'bugfix-started'));
  assert('bf1: audit has bugfix-completed',      result.auditLog.some(e => e.stage === 'bugfix-completed'));
  assert('bf1: audit has ship-gate-reached',     result.auditLog.some(e => e.stage === 'ship-gate-reached'));

  const ship = approveShip(result.state);
  assert('bf1: approveShip grants APPROVED',     ship.approved);
  assert('bf1: state is APPROVED after ship',    result.state.status === 'APPROVED');
}

console.log('\n[BF-2] Bug fix agent exhausts retries → NEEDS_HUMAN');
{
  const runners = {
    bugfix: async () => ({
      passed: false,
      output: 'critic rejected after 3 attempts',
      reason: 'Critic FAIL: synchronized keyword still missing after 3 retries.',
    }),
  };

  const result = await runBugFix('bf2', 'pipeline/rules/no-overlap-booking.md', runners);

  assert('bf2: status is NEEDS_HUMAN',           result.status === 'NEEDS_HUMAN');
  assert('bf2: reason from agent propagated',    result.reason.includes('3 retries'));
  assert('bf2: audit has bugfix-escalated',      result.auditLog.some(e => e.stage === 'bugfix-escalated'));
  assert('bf2: state.status is NEEDS_HUMAN',     result.state.status === 'NEEDS_HUMAN');
  assert('bf2: approveShip blocked (not awaiting)', !approveShip(result.state).approved);
}

console.log('\n[BF-3] Budget exhausted before bugfix agent runs');
{
  const trippedTracker = createTracker('bf3');
  recordCall(trippedTracker, 'x'.repeat(BUDGET.maxTokensPerTask * 4 + 4), '');
  assert('bf3: tracker pre-tripped', trippedTracker.tripped);

  let agentInvoked = false;
  const runners = {
    bugfix: async () => { agentInvoked = true; return { passed: true, output: 'done' }; },
  };

  const result = await runBugFix('bf3', 'pipeline/rules/no-overlap-booking.md', runners, trippedTracker);

  assert('bf3: status is NEEDS_HUMAN',           result.status === 'NEEDS_HUMAN');
  assert('bf3: bugfix agent was not invoked',    !agentInvoked);
  assert('bf3: audit has bugfix-budget-blocked',
    result.auditLog.some(e => e.stage === 'bugfix-budget-blocked'));
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${'='.repeat(60)}`);
console.log(`orchestrator integration tests: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
