/**
 * Memory CLI — called by agents via Bash.
 *
 * Usage:
 *   node memory/src/cli.js retrieve "<task description>" [--branch BRANCH] [--env ENV]
 *   node memory/src/cli.js write "<content>" --type TYPE [--source AGENT] [--branch BRANCH] [--env ENV]
 *
 * Defaults: --repo serviceforge  --branch main  --env development
 * Exit code is always 0 — memory failures must never stop agent execution.
 */
import { fileURLToPath } from 'url';
import { dirname, join }  from 'path';
import { config }         from 'dotenv';
import { execSync }       from 'child_process';

// Load memory/.env regardless of where the CLI is called from.
config({ path: join(dirname(fileURLToPath(import.meta.url)), '..', '.env') });

function arg(args, flag, def = '') {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : def;
}

function currentBranch() {
  try { return execSync('git rev-parse --abbrev-ref HEAD', { stdio: ['pipe','pipe','ignore'] }).toString().trim(); }
  catch { return 'main'; }
}

async function retrieve(question, { repo, branch, environment }) {
  if (!question) { console.error('[memory] retrieve requires a question argument'); return; }
  const { retrieveContext } = await import('./rag.js');
  const result = await retrieveContext({ question, repo, branch, environment });
  if (!result.contextText) {
    console.log('[MEMORY] No relevant memories found.');
  } else {
    console.log('[MEMORY CONTEXT]');
    console.log(result.contextText);
    console.log(`[/MEMORY CONTEXT]\n(${result.tokenCounts.total}/${500} tokens, mode: ${result.retrievalMode})`);
  }
}

async function write(content, { type_tag, source_task, repo, branch, environment }) {
  if (!content) { console.error('[memory] write requires a content argument'); return; }
  if (!type_tag) { console.error('[memory] write requires --type (semantic|procedural|episodic|working)'); return; }
  const { writeMemory } = await import('./write.js');
  const result = await writeMemory({ content, type_tag, source_task, repo, branch, environment });
  if (result.saved) {
    console.log(`[MEMORY] Saved (${type_tag}): ${result.id}`);
  } else {
    console.log(`[MEMORY] Skipped: ${result.reason}`);
  }
}

async function main() {
  const [,, command, value, ...rest] = process.argv;
  const repo        = arg(rest, '--repo',   'serviceforge');
  const branch      = arg(rest, '--branch', currentBranch());
  const environment = arg(rest, '--env',    'development');
  const ns = { repo, branch, environment };

  try {
    if (command === 'retrieve') {
      await retrieve(value, ns);
    } else if (command === 'write') {
      const type_tag    = arg(rest, '--type',   '');
      const source_task = arg(rest, '--source', 'agent');
      await write(value, { ...ns, type_tag, source_task });
    } else {
      console.log('Usage: cli.js retrieve "<task>" | write "<content>" --type TYPE [--source AGENT]');
    }
  } catch (err) {
    // Non-fatal: agent must continue even if memory fails.
    console.warn(`[MEMORY] Warning (non-fatal): ${err.message}`);
  }
}

main();
