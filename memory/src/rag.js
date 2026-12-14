import { prepareContext } from './jit.js';
import { applyBudget }   from './budget.js';

/**
 * Retrieve and prepare relevant memories as structured context for an existing agent.
 *
 * The memory pipeline does NOT contain an LLM. Agents (ba-agent, developer-agent,
 * tester-agent) already have their own model connection via Claude Code.
 * This function's job is to find the right memories and format them for injection.
 *
 * Returns:
 *   context     - budget-trimmed rows (semantic + episodic + working)
 *   contextText - formatted string ready to prepend to an agent prompt
 *   tokenCounts - breakdown by category
 *   withinBudget - true if total <= 500 tokens
 */
export async function retrieveContext({ question, repo, branch, environment }) {
  // JIT load: generates embedding for `question`, vector-searches relevant memories,
  // then applies the 500-token budget across categories.
  const rawCtx = await prepareContext({ currentTask: question, repo, branch, environment });
  const ctx    = applyBudget(rawCtx);

  const rows = [...ctx.semantic, ...ctx.episodic, ...ctx.working];

  // Format as a block an agent can read directly above its task instructions.
  const contextText = rows.length === 0
    ? ''
    : '## Retrieved memory context\n\n' +
      rows.map((r, i) => `[${i + 1}] (${r.type_tag} | ${r.source_task ?? 'unknown'}) ${r.content}`).join('\n\n');

  return {
    context:     rows,
    contextText,
    tokenCounts: ctx.tokenCounts,
    withinBudget: ctx.withinBudget,
    retrievalMode: rawCtx.retrievalMode,
  };
}
