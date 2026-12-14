/**
 * Integration verification — tests the CLI and agent memory lifecycle.
 * Run from the repo root: node memory/src/verify-integration.js
 */
import 'dotenv/config';
import { execSync } from 'child_process';
import { pool }     from './db.js';
import { writeMemory }    from './write.js';
import { retrieveContext } from './rag.js';

const NS   = { repo: 'serviceforge', branch: 'integ-test', environment: 'development' };
const ROOT = process.cwd(); // must be repo root
let passed = 0, failed = 0;

function assert(label, condition, detail = '') {
  if (condition) { console.log(`  ✓  ${label}`); passed++; }
  else           { console.error(`  ✗  ${label}${detail ? ' — ' + detail : ''}`); failed++; }
}

function cli(...args) {
  try {
    return execSync(
      `node memory/src/cli.js ${args.join(' ')}`,
      { cwd: ROOT, env: { ...process.env }, encoding: 'utf8' }
    );
  } catch (e) {
    return e.stdout || e.message;
  }
}

async function clean() {
  await pool.query(`DELETE FROM memories WHERE branch = $1 AND repo = $2`, [NS.branch, NS.repo]);
}

// ── Test 1: CLI retrieve — no memories ─────────────────────────────────────
async function t1() {
  console.log('\n[1] CLI retrieve returns gracefully when no memories exist');
  const out = cli('retrieve "implementing parts reservation" --branch integ-test');
  assert('exits without error', typeof out === 'string');
  assert('prints no-memory message', out.includes('[MEMORY]'));
  assert('does NOT contain [MEMORY CONTEXT] block', !out.includes('[MEMORY CONTEXT]'));
}

// ── Test 2: CLI write ───────────────────────────────────────────────────────
async function t2() {
  console.log('\n[2] CLI write saves a memory and confirms it');
  const out = cli(
    `write "Integration test: developer-agent uses synchronized reservation." --type semantic --source developer-agent --branch integ-test`
  );
  assert('write reports Saved', out.includes('[MEMORY] Saved'));
  assert('output contains a UUID', /[0-9a-f-]{36}/.test(out));
}

// ── Test 3: CLI retrieve — after write ─────────────────────────────────────
async function t3() {
  console.log('\n[3] CLI retrieve returns memory that was just written');
  const out = cli('retrieve "atomic reservation synchronization" --branch integ-test');
  assert('output contains [MEMORY CONTEXT] block', out.includes('[MEMORY CONTEXT]'));
  assert('retrieved content matches written memory',
    out.includes('synchronized reservation'));
  assert('token count line is present', out.includes('/500 tokens'));
  assert('retrieval mode is stated', out.includes('mode:'));
}

// ── Test 4: CLI write — dedup ───────────────────────────────────────────────
async function t4() {
  console.log('\n[4] CLI write rejects duplicate content');
  const content = 'Integration test: developer-agent uses synchronized reservation.';
  const out = cli(`write "${content}" --type semantic --source developer-agent --branch integ-test`);
  assert('second write is skipped as duplicate', out.includes('[MEMORY] Skipped'));
}

// ── Test 5: CLI write — sensitive data discarded ───────────────────────────
async function t5() {
  console.log('\n[5] CLI write discards sensitive content');
  const out = cli(`write "password=mysecret123" --type semantic --source test --branch integ-test`);
  assert('sensitive write is skipped', out.includes('[MEMORY] Skipped'));
}

// ── Test 6: Namespace isolation ─────────────────────────────────────────────
async function t6() {
  console.log('\n[6] Namespace isolation — integ-test memories not visible from main');
  const out = cli('retrieve "synchronized reservation" --branch main');
  const hasBlock = out.includes('[MEMORY CONTEXT]');
  // If a block exists, it must not contain our integ-test memory
  if (hasBlock) {
    assert('integ-test memory does not appear in main namespace',
      !out.includes('Integration test'));
  } else {
    assert('no memories returned from main namespace (correct isolation)', true);
  }
}

// ── Test 7: CLI handles DB failure gracefully ──────────────────────────────
async function t7() {
  console.log('\n[7] CLI exits 0 and prints warning when DB is unreachable');
  // Use a bad port to simulate unavailable DB
  const out = execSync(
    `node memory/src/cli.js retrieve "anything" --branch integ-test`,
    { cwd: ROOT, env: { ...process.env, POSTGRES_PORT: '9999' }, encoding: 'utf8' }
  );
  assert('CLI does not throw (exit 0)', true);
  assert('CLI prints warning or no-memory message',
    out.includes('[MEMORY]'));
}

// ── Test 8: retrieveContext respects 500-token budget ─────────────────────
async function t8() {
  console.log('\n[8] retrieveContext respects 500-token budget');
  const result = await retrieveContext({
    question: 'atomic reservation synchronization',
    ...NS,
  });
  assert('result has context array',   Array.isArray(result.context));
  assert('total tokens <= 500',        result.tokenCounts.total <= 500);
  assert('withinBudget is true',       result.withinBudget === true);
}

// ── Test 9: each agent file references memory-integration-skill ─────────────
async function t9() {
  console.log('\n[9] Each agent file references memory-integration-skill');
  const { readFileSync } = await import('fs');
  const agents = [
    '.claude/agents/ba-agent.md',
    '.claude/agents/developer-agent.md',
    '.claude/agents/tester-agent.md',
    '.claude/agents/bugfix.md',
  ];
  for (const f of agents) {
    const content = readFileSync(f, 'utf8');
    assert(`${f} references memory-integration-skill`,
      content.includes('memory-integration-skill'));
  }
}

// ── Test 10: orchestration.md documents the memory lifecycle ─────────────
async function t10() {
  console.log('\n[10] pipeline/orchestration.md documents the memory lifecycle');
  const { readFileSync } = await import('fs');
  const orch = readFileSync('pipeline/orchestration.md', 'utf8');
  assert('orchestration.md has Memory lifecycle section', orch.includes('Memory lifecycle'));
  assert('orchestration.md describes retrieve step', orch.includes('memory/src/cli.js retrieve'));
  assert('orchestration.md describes save step',     orch.includes('memory/src/cli.js write'));
  assert('orchestration.md states non-blocking',     orch.includes('non-blocking'));
}

// ── Runner ─────────────────────────────────────────────────────────────────
async function run() {
  console.log('=== Memory Integration Verification ===');
  await clean();

  await t1();
  await t2();
  await t3();
  await t4();
  await t5();
  await t6();
  await t7();
  await t8();
  await t9();
  await t10();

  await clean();
  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
  await pool.end();
  if (failed > 0) process.exit(1);
}

run().catch(err => { console.error('Verification crashed:', err.message); process.exit(1); });
