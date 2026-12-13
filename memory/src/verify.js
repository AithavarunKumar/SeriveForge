import 'dotenv/config';
import { pool } from './db.js';
import { writeMemory, cleanupWorking } from './write.js';
import { readMemories } from './read.js';
import { prepareContext } from './jit.js';
import { generateEmbedding, EMBEDDING_DIM } from './embeddings.js';
import { retrieveContext } from './rag.js';

// Shared namespace for all verify tests
const NS = { repo: 'serviceforge', branch: 'feature-2', environment: 'development' };
// A different namespace — used to test isolation
const OTHER_NS = { repo: 'serviceforge', branch: 'feature-1', environment: 'development' };

let passed = 0;
let failed = 0;

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✓  ${label}`);
    passed++;
  } else {
    console.error(`  ✗  ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

// ── Clean up verify rows so the script is re-runnable ──────────────────────
async function cleanVerifyRows() {
  await pool.query(
    `DELETE FROM memories WHERE source_task = 'verify.js' AND repo = $1`,
    [NS.repo]
  );
}

// ── Test 1: valid memory is saved ──────────────────────────────────────────
async function testSaveValid() {
  console.log('\n[1] Valid memory is saved');
  const result = await writeMemory({
    ...NS,
    content: 'ReservationCritic must run before stock is decremented — approved ADR decision.',
    type_tag: 'semantic',
    source_task: 'verify.js',
  });
  assert('writeMemory returns saved:true', result.saved === true, JSON.stringify(result));
  assert('result has an id', !!result.id);
  assert('result has a timestamp', !!result.timestamp);
}

// ── Test 2: sensitive content is discarded ─────────────────────────────────
async function testDiscardSensitive() {
  console.log('\n[2] Sensitive content is discarded');
  const r1 = await writeMemory({ ...NS, content: 'password=supersecret123', type_tag: 'semantic', source_task: 'verify.js' });
  assert('password= pattern discarded', r1.saved === false);

  const r2 = await writeMemory({ ...NS, content: 'api_key=abc123xyz', type_tag: 'semantic', source_task: 'verify.js' });
  assert('api_key= pattern discarded', r2.saved === false);

  const r3 = await writeMemory({ ...NS, content: 'hi', type_tag: 'semantic', source_task: 'verify.js' });
  assert('content too short is discarded', r3.saved === false);
}

// ── Test 3: duplicate content is not stored twice ──────────────────────────
async function testDedup() {
  console.log('\n[3] Duplicate content is not stored twice');
  const content = 'Idempotency: same requestId must never decrement stock twice — Feature 2 rule.';
  const r1 = await writeMemory({ ...NS, content, type_tag: 'semantic', source_task: 'verify.js' });
  const r2 = await writeMemory({ ...NS, content, type_tag: 'semantic', source_task: 'verify.js' });
  assert('first write saved', r1.saved === true);
  assert('second write rejected as duplicate', r2.saved === false && r2.reason.includes('duplicate'));
}

// ── Test 4: all four memory types are handled ──────────────────────────────
async function testAllTypes() {
  console.log('\n[4] All four memory types are saved and readable');
  const types = [
    { type_tag: 'semantic',    content: 'Semantic: atomic stock check is enforced by synchronized service method.' },
    { type_tag: 'procedural',  content: 'Procedural: Build Agent follows T1→T2→T3→T4 order per implementation-plan.md.' },
    { type_tag: 'episodic',    content: 'Episodic: concurrent reservation race was fixed by synchronized block in T2.' },
    { type_tag: 'working',     content: 'Working: active task is T2, jobId=42, partId=7, checking stock availability.' },
  ];
  for (const t of types) {
    const r = await writeMemory({ ...NS, ...t, source_task: 'verify.js' });
    assert(`${t.type_tag} memory saved`, r.saved === true, JSON.stringify(r));
  }
}

// ── Test 5: relevant memories can be retrieved ─────────────────────────────
async function testRead() {
  console.log('\n[5] Relevant memories are retrieved');
  const result = await readMemories({ ...NS, type_tag: 'semantic', task: 'atomic' });
  assert('readMemories returns rows array', Array.isArray(result.rows));
  assert('at least one semantic row found', result.rows.length > 0);
  assert('all rows are semantic', result.rows.every(r => r.type_tag === 'semantic'));
  assert('all rows match namespace', result.rows.every(r => r.repo === NS.repo && r.branch === NS.branch));
}

// ── Test 6: unrelated namespaces are excluded ──────────────────────────────
async function testNamespaceIsolation() {
  console.log('\n[6] Unrelated namespaces are excluded');
  // Write a memory into the OTHER namespace
  await writeMemory({
    ...OTHER_NS,
    content: 'Feature 1 travel buffer is 45 minutes — do not change without updating the rule file.',
    type_tag: 'semantic',
    source_task: 'verify.js',
  });
  // Read from CURRENT namespace — should NOT return the feature-1 row
  const result = await readMemories({ ...NS, task: 'travel buffer' });
  const leaked = result.rows.filter(r => r.branch === OTHER_NS.branch);
  assert('feature-1 memory not returned in feature-2 context', leaked.length === 0,
    `${leaked.length} row(s) leaked`);
}

// ── Test 7: working memory cleanup ────────────────────────────────────────
async function testWorkingCleanup() {
  console.log('\n[7] Working memory is cleaned up after task completion');
  // Read all working rows and filter in JS by source_task (content ILIKE won't match source_task)
  const before = await readMemories({ ...NS, type_tag: 'working' });
  const verifyBefore = before.rows.filter(r => r.source_task === 'verify.js');
  const { deleted } = await cleanupWorking({ ...NS, source_task: 'verify.js' });
  const after = await readMemories({ ...NS, type_tag: 'working' });
  const verifyAfter = after.rows.filter(r => r.source_task === 'verify.js');
  assert('working rows existed before cleanup', verifyBefore.length > 0);
  assert('working rows deleted', deleted > 0);
  assert('no verify.js working rows remain after cleanup', verifyAfter.length === 0);
}

// ── Test 8: JIT context preparation ───────────────────────────────────────
async function testJIT() {
  console.log('\n[8] JIT context is prepared correctly');
  const ctx = await prepareContext({ currentTask: 'concurrent reservation', ...NS });
  assert('context has namespace string', ctx.namespace === `${NS.repo}:${NS.branch}:${NS.environment}`);
  assert('context.semantic is an array', Array.isArray(ctx.semantic));
  assert('context.episodic is an array', Array.isArray(ctx.episodic));
  assert('context.working is an array', Array.isArray(ctx.working));
  assert('procedural source is documented', typeof ctx.proceduralSource === 'string');
}

// ── Test 9: DB errors do not crash the caller ─────────────────────────────
async function testDbResilience() {
  console.log('\n[9] DB errors return gracefully without throwing');
  // Temporarily break the pool by querying a non-existent table
  const { pool: brokenPool } = await import('./db.js');
  const originalQuery = brokenPool.query.bind(brokenPool);
  brokenPool.query = async () => { throw new Error('simulated DB failure'); };

  const writeResult = await writeMemory({ ...NS, content: 'This should fail gracefully.', type_tag: 'semantic', source_task: 'verify.js' });
  const readResult  = await readMemories({ ...NS, task: 'anything' });

  brokenPool.query = originalQuery; // restore
  assert('writeMemory returns saved:false on DB error', writeResult.saved === false && writeResult.reason === 'db_error');
  assert('readMemories returns empty rows on DB error', Array.isArray(readResult.rows) && readResult.rows.length === 0);
}

// ── Test 10: local embedding generation ───────────────────────────────────
async function testEmbeddingGeneration() {
  console.log('\n[10] Local embedding generation (all-MiniLM-L6-v2)');
  console.log('  (first run downloads ~25 MB model — may take a few seconds)');
  const vec = await generateEmbedding('atomicity of stock reservation');
  assert('embedding is an array',           Array.isArray(vec));
  assert(`embedding dimension is ${EMBEDDING_DIM}`, vec.length === EMBEDDING_DIM,
    `got ${vec.length}`);
  assert('all values are finite numbers',   vec.every(v => Number.isFinite(v)));
  // Normalized vector: magnitude should be ~1.0
  const mag = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  assert('vector is normalized (magnitude ~1)', Math.abs(mag - 1) < 0.001, `got ${mag.toFixed(4)}`);
}

// ── Test 11: embedding stored and retrieved ────────────────────────────────
async function testEmbeddingStorage() {
  console.log('\n[11] Embedding stored in PostgreSQL and retrieved via vector search');
  const content = 'Episodic memory verify: synchronized block prevents concurrent over-commit.';
  const r = await writeMemory({ ...NS, content, type_tag: 'episodic', source_task: 'verify.js' });
  assert('memory with embedding saved', r.saved === true);
  assert('hasEmbedding flag is true', r.hasEmbedding === true);

  // Check the column in DB directly
  const { rows } = await pool.query(
    `SELECT embedding IS NOT NULL AS has_emb, array_length(embedding::float4[], 1) AS dim
     FROM memories WHERE id = $1`, [r.id]
  );
  assert('embedding column is non-null in DB', rows[0]?.has_emb === true);
  assert(`embedding dim in DB is ${EMBEDDING_DIM}`, rows[0]?.dim === EMBEDDING_DIM,
    `got ${rows[0]?.dim}`);
}

// ── Test 12: vector search finds semantically similar memory ──────────────
async function testVectorSearch() {
  console.log('\n[12] Vector search finds semantically similar memories');
  // Store a memory about "concurrent reservation"
  const stored = 'Semantic rule: reservation service uses synchronized method to prevent concurrent stock over-commit.';
  await writeMemory({ ...NS, content: stored, type_tag: 'semantic', source_task: 'verify.js' });

  // Search with DIFFERENT wording — text search would miss this
  const queryEmbedding = await generateEmbedding('how do we handle two requests at the same time?');
  const result = await readMemories({ ...NS, type_tag: 'semantic', embedding: queryEmbedding, limit: 5 });

  assert('vector search returns rows', result.rows.length > 0);
  assert('mode is vector', result.mode === 'vector');
  assert('score field present', typeof result.rows[0].score !== 'undefined');
  const topContent = result.rows[0].content;
  // The semantically related memory should rank near the top
  const found = result.rows.some(r => r.content.includes('synchronized'));
  assert('semantically related memory retrieved with different wording', found,
    `top result: "${topContent.substring(0, 80)}..."`);
}

// ── Test 13: namespace isolation with vector search ────────────────────────
async function testVectorNamespaceIsolation() {
  console.log('\n[13] Namespace isolation preserved in vector search');
  await writeMemory({
    ...OTHER_NS,
    content: 'Feature 1 only: travel buffer is 45 minutes — do not leak into Feature 2.',
    type_tag: 'semantic', source_task: 'verify.js',
  });
  const qEmb = await generateEmbedding('travel buffer scheduling');
  const result = await readMemories({ ...NS, embedding: qEmb, limit: 10 });
  const leaked = result.rows.filter(r => r.branch === OTHER_NS.branch);
  assert('feature-1 memory not returned in feature-2 vector search', leaked.length === 0,
    `${leaked.length} row(s) leaked`);
}

// ── Test 14: retrieveContext — structured output for agents ───────────────
async function testRetrieveContext() {
  console.log('\n[14] retrieveContext prepares structured context for existing agents');

  // Save a semantic memory so there is something to retrieve
  await writeMemory({
    ...NS,
    content: 'Semantic verify: ReservationCritic validates stock before commit — no LLM needed.',
    type_tag: 'semantic', source_task: 'verify.js',
  });

  const result = await retrieveContext({
    question: 'stock validation before reservation commit',
    ...NS,
  });

  assert('result has context array',      Array.isArray(result.context));
  assert('result has contextText string', typeof result.contextText === 'string');
  assert('result has tokenCounts',        typeof result.tokenCounts === 'object');
  assert('result has withinBudget flag',  typeof result.withinBudget === 'boolean');
  assert('total tokens within 500',       result.tokenCounts.total <= 500);
  assert('no answer field present',       !('answer' in result),
    'memory pipeline must not generate answers');
  assert('no model field present',        !('model' in result),
    'memory pipeline must not reference an LLM model');

  // contextText must be ready to prepend to an agent prompt
  if (result.context.length > 0) {
    assert('contextText contains retrieved memory', result.contextText.includes('ReservationCritic'));
    assert('contextText has section header', result.contextText.startsWith('## Retrieved memory context'));
  } else {
    console.log('  (no matching rows yet — skipping contextText content checks)');
  }
}

// ── Runner ─────────────────────────────────────────────────────────────────
async function run() {
  console.log('=== Memory Pipeline Verification ===');
  await cleanVerifyRows();

  await testSaveValid();
  await testDiscardSensitive();
  await testDedup();
  await testAllTypes();
  await testRead();
  await testNamespaceIsolation();
  await testWorkingCleanup();
  await testJIT();
  await testDbResilience();

  // Embedding + vector search tests (require model download on first run)
  await testEmbeddingGeneration();
  await testEmbeddingStorage();
  await testVectorSearch();
  await testVectorNamespaceIsolation();
  await testRetrieveContext();

  await cleanVerifyRows();

  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
  await pool.end();
  if (failed > 0) process.exit(1);
}

run().catch(err => {
  console.error('Verification crashed:', err.message);
  process.exit(1);
});
