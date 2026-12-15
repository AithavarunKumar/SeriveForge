// Run: node pipeline/guardrails/reserve-part-guard.test.js
import { checkReservePart, checkStockBeforeReserve } from './reserve-part-guard.js';

let pass = 0, fail = 0;
function assert(label, ok) {
  if (ok) { console.log('  ✓', label); pass++; }
  else     { console.error('  ✗', label); fail++; }
}

// ── Guardrail 1: human approval ───────────────────────────────────────────
console.log('\n[1] Human approval check');
const blocked = checkReservePart(false);
assert('blocked without approval',          !blocked.allowed);
assert('reason mentions human approval',    blocked.reason.includes('human approval'));
assert('requiresHumanApproval flag set',    blocked.requiresHumanApproval === true);

const allowed = checkReservePart(true);
assert('allowed with human approval',       allowed.allowed);

// ── Guardrail 2: stock check (mocked fetch) ───────────────────────────────
console.log('\n[2] Stock check (backend mocked)');

// Mock fetch globally for these tests
const originalFetch = global.fetch;

// Sufficient stock
global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ stockQuantity: 10 }) });
const sufficient = await checkStockBeforeReserve('FILTER-OIL-001', 3);
assert('allowed when stock is sufficient',  sufficient.allowed);
assert('stockAvailable returned',           sufficient.stockAvailable === 10);

// Insufficient stock
global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ stockQuantity: 2 }) });
const insufficient = await checkStockBeforeReserve('FILTER-OIL-001', 5);
assert('blocked when stock is insufficient',  !insufficient.allowed);
assert('reason mentions stock numbers',       insufficient.reason.includes('2'));

// Part not found
global.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });
const notFound = await checkStockBeforeReserve('UNKNOWN-PART', 1);
assert('blocked when part not found',         !notFound.allowed);
assert('reason mentions part ID',             notFound.reason.includes('UNKNOWN-PART'));

// Backend unreachable — should not block (let MCP surface the error)
global.fetch = async () => { throw new Error('ECONNREFUSED'); };
const unreachable = await checkStockBeforeReserve('FILTER-OIL-001', 1);
assert('allowed through when backend down',   unreachable.allowed);
assert('warning included when skipped',       typeof unreachable.warning === 'string');

global.fetch = originalFetch;

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
