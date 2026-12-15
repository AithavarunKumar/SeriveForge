// Run: node pipeline/token-tracker.test.js
import { estimateTokens, estimateCost, createTracker, recordCall, checkBudget, summary, BUDGET } from './token-tracker.js';

let pass = 0, fail = 0;
function assert(label, ok) {
  if (ok) { console.log('  ✓', label); pass++; }
  else     { console.error('  ✗', label); fail++; }
}

// ── Token estimation ──────────────────────────────────────────────────────
console.log('\n[1] Token estimation (4-chars/token heuristic)');
assert('400 chars = 100 tokens',     estimateTokens('x'.repeat(400)) === 100);
assert('output tokens cost more',    estimateCost(0, 100) > estimateCost(100, 0));
assert('cost scales with tokens',    estimateCost(2000, 0) > estimateCost(1000, 0));

// ── Tracker accumulation ──────────────────────────────────────────────────
console.log('\n[2] Tracker accumulation');
const t = createTracker('task-01');
assert('starts at zero',             t.totalTokens === 0 && t.calls === 0);
const r = recordCall(t, 'x'.repeat(400), 'x'.repeat(200));
assert('input tokens estimated',     r.inTok === 100);
assert('output tokens estimated',    r.outTok === 50);
assert('isEstimate true',            r.isEstimate === true);
assert('totals accumulate',          t.totalTokens === 150 && t.calls === 1);
assert('cost accumulated',           t.totalCost > 0);
assert('circuit not yet tripped',    !t.tripped);

// ── Actual metadata overrides estimate ───────────────────────────────────
console.log('\n[3] Actual provider metadata supersedes estimate');
const t2 = createTracker('task-02');
const r2 = recordCall(t2, 'ignored', 'ignored', { input_tokens: 42, output_tokens: 17 });
assert('exact input tokens used',    r2.inTok === 42);
assert('exact output tokens used',   r2.outTok === 17);
assert('isEstimate false',           r2.isEstimate === false);

// ── Circuit breaker ───────────────────────────────────────────────────────
console.log('\n[4] Circuit breaker');
const t3 = createTracker('task-03');
assert('budget ok at start',         checkBudget(t3).allowed);

// Exhaust token budget
const bigText = 'x'.repeat(BUDGET.maxTokensPerTask * 4 + 4);  // just over limit
recordCall(t3, bigText, '');
assert('circuit trips on token overrun',   t3.tripped);
assert('budget check blocks after trip',   !checkBudget(t3).allowed);
assert('reason mentions escalation',       checkBudget(t3).reason.includes('Escalate'));

// Cost budget trip
const t4 = createTracker('task-04');
recordCall(t4, '', '', { input_tokens: 0, output_tokens: 200_000 });  // ~$3 → over $2 limit
assert('circuit trips on cost overrun',    t4.tripped);

// Call limit trip
const t5 = createTracker('task-05');
for (let i = 0; i < BUDGET.maxLlmCalls; i++) recordCall(t5, 'hi', 'hi');
assert('circuit trips on call limit',      t5.tripped);

// ── Summary ───────────────────────────────────────────────────────────────
console.log('\n[5] Summary output');
const s = summary(createTracker('task-06'));
assert('summary includes task ID',   s.includes('task-06'));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
