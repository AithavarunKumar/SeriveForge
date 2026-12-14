/**
 * Token budget enforcement for injected memory context.
 *
 * Hard limit: 500 tokens total per task.
 *
 * Allocation (from memory-architecture.md):
 *   Semantic   150  — always loaded, highest priority
 *   Working    150  — current task state
 *   Episodic   100  — JIT, lowest priority
 *   Procedural 100  — reserved; loaded from .claude/skills/ files, NOT from DB
 *   ─────────────
 *   Total      500
 *
 * Token counting: no tokenizer library is available in this environment.
 * Estimate: 1 token ≈ 4 characters (standard rough approximation for English).
 * Accuracy: ±15% vs. actual model tokenization. Use tiktoken or the Anthropic
 * token-counting API for production-grade accuracy.
 */

const LIMITS = { semantic: 150, working: 150, episodic: 100 };
const PROCEDURAL_RESERVED = 100; // loaded from files; not filled here
export const BUDGET_TOTAL = 500;
export const DB_BUDGET = BUDGET_TOTAL - PROCEDURAL_RESERVED; // 400 from DB

export function estimateTokens(text) {
  return Math.ceil((text || '').length / 4);
}

/**
 * Apply the token budget to a prepareContext() result.
 * Fills categories in priority order (semantic → working → episodic),
 * stopping each category when its per-category limit is reached.
 * Lower-priority rows that do not fit are dropped silently.
 *
 * Returns a new context object — does not mutate the input.
 */
export function applyBudget(context) {
  const result = {
    namespace:    context.namespace,
    currentTask:  context.currentTask,
    semantic:     [],
    working:      [],
    episodic:     [],
    tokenCounts:  { semantic: 0, working: 0, episodic: 0, procedural: 0, total: 0 },
    withinBudget: true,
    proceduralSource: context.proceduralSource ?? '.claude/skills/',
    note: [
      'Token counts are estimates (1 token ≈ 4 chars, ±15%).',
      `Procedural memory (${PROCEDURAL_RESERVED} tokens reserved) is loaded separately from .claude/skills/.`,
    ].join(' '),
  };

  for (const [cat, limit] of Object.entries(LIMITS)) {
    let used = 0;
    for (const row of (context[cat] || [])) {
      const t = estimateTokens(row.content);
      if (used + t > limit) continue; // skip over-budget row, try smaller next ones
      result[cat].push({ ...row, estimatedTokens: t });
      used += t;
    }
    result.tokenCounts[cat] = used;
  }

  result.tokenCounts.procedural = PROCEDURAL_RESERVED; // reserved, not from DB
  result.tokenCounts.total =
    result.tokenCounts.semantic +
    result.tokenCounts.working  +
    result.tokenCounts.episodic +
    result.tokenCounts.procedural;

  result.withinBudget = result.tokenCounts.total <= BUDGET_TOTAL;
  return result;
}
