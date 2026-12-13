/**
 * End-to-end demonstration: Feature 1 decisions → Feature 2 vector retrieval.
 *
 * SOURCE OF TRUTH: architectural decisions taken verbatim from
 * pipeline/decisions/feature-1-decisions.md — not invented.
 *
 * The memory pipeline retrieves and formats context for existing agents.
 * No LLM is called here — agents use their own model connection.
 */
import 'dotenv/config';
import { pool }              from './db.js';
import { writeMemory }       from './write.js';
import { prepareContext }    from './jit.js';
import { applyBudget, BUDGET_TOTAL } from './budget.js';
import { retrieveContext }   from './rag.js';

const NS = { repo: 'serviceforge', branch: 'feature-2', environment: 'development' };

const F1_TRAVEL_BUFFER =
  'Feature 1 decision (travel buffer): every booked job reserves an additional ' +
  '45-minute travel buffer (TRAVEL_BUFFER_MINUTES = 45 in TechnicianAvailabilityService). ' +
  'This limits how many jobs — and parts-reservations tied to those jobs — can be ' +
  'scheduled for one technician in a day. Feature 2 must use this number, not a guess.';

const F1_OVERLAP_BUG =
  'Feature 1 decision (overlap bug): the overlap check in bookJob() compares only ' +
  'start times, not full intervals. Two jobs with different-but-overlapping start times ' +
  'are both accepted. Feature 2 must not assume non-overlapping jobs exist.';

function heading(text) {
  console.log(`\n${'─'.repeat(60)}\n${text}\n${'─'.repeat(60)}`);
}

async function cleanDemo() {
  await pool.query(
    `DELETE FROM memories WHERE source_task IN ('feature-1-decisions','demo.js') AND repo = $1`,
    [NS.repo]
  );
}

async function run() {
  heading('DEMO: Feature 1 → Feature 2 Embeddings + Vector Retrieval');
  await cleanDemo();

  // ── Step 1: Save Feature 1 decisions with embeddings ──────────────────
  heading('Step 1 — Save Feature 1 decisions (embeddings generated automatically)');
  const r1 = await writeMemory({ ...NS, content: F1_TRAVEL_BUFFER, type_tag: 'semantic', source_task: 'feature-1-decisions' });
  const r2 = await writeMemory({ ...NS, content: F1_OVERLAP_BUG,   type_tag: 'semantic', source_task: 'feature-1-decisions' });
  console.log(`Travel buffer  — saved: ${r1.saved}  hasEmbedding: ${r1.hasEmbedding}`);
  console.log(`Overlap bug    — saved: ${r2.saved}  hasEmbedding: ${r2.hasEmbedding}`);

  // ── Step 2: Vector retrieval with DIFFERENT wording ───────────────────
  heading('Step 2 — Feature 2 prepareContext with DIFFERENT wording (proves semantic search)');
  // "daily reservation capacity" shares no words with "travel buffer" or "TRAVEL_BUFFER_MINUTES"
  const rawCtx = await prepareContext({ currentTask: 'daily reservation capacity per technician', ...NS });
  console.log(`Retrieval mode:  ${rawCtx.retrievalMode}`);
  console.log(`Semantic rows:   ${rawCtx.semantic.length}`);
  rawCtx.semantic.slice(0, 2).forEach((r, i) =>
    console.log(`  [${i + 1}] score=${r.score?.toFixed(3) ?? 'n/a'}  source=${r.source_task}`)
  );
  const f1Found = rawCtx.semantic.some(r => r.source_task === 'feature-1-decisions');
  console.log(`Feature 1 decision retrieved with different words: ${f1Found}`);

  // ── Step 3: Apply 500-token budget ────────────────────────────────────
  heading('Step 3 — Apply 500-token budget');
  const ctx = applyBudget(rawCtx);
  console.log(`Semantic:    ${ctx.tokenCounts.semantic} / 150 tokens`);
  console.log(`Working:     ${ctx.tokenCounts.working}  / 150 tokens`);
  console.log(`Episodic:    ${ctx.tokenCounts.episodic} / 100 tokens`);
  console.log(`Procedural:  ${ctx.tokenCounts.procedural} / 100 tokens (reserved for .claude/skills/)`);
  console.log(`Total:       ${ctx.tokenCounts.total} / ${BUDGET_TOTAL}  within budget: ${ctx.withinBudget}`);

  // ── Step 4: retrieveContext — structured output for an existing agent ──
  heading('Step 4 — retrieveContext: structured context ready for an agent');
  const result = await retrieveContext({
    question: 'What scheduling constraints does Feature 2 inherit from Feature 1?',
    ...NS,
  });

  console.log(`Retrieval mode:  ${result.retrievalMode}`);
  console.log(`Context rows:    ${result.context.length}`);
  console.log(`Token count:     ${result.tokenCounts.total} / ${BUDGET_TOTAL}`);
  console.log(`Within budget:   ${result.withinBudget}`);
  console.log('\nFormatted contextText (this is what gets prepended to the agent prompt):\n');
  console.log(result.contextText || '(no relevant memories found)');

  heading('Demo complete — no LLM was called');
  await cleanDemo();
  await pool.end();
}

run().catch(err => { console.error('Demo crashed:', err.message); process.exit(1); });
