import { readMemories } from './read.js';
import { generateEmbedding } from './embeddings.js';

/**
 * JIT (Just-In-Time) memory injection.
 *
 * Generates an embedding for the current task description, then loads only the
 * memory categories relevant to this task via vector search.
 * Falls back to text search automatically if embedding generation fails.
 *
 * IMPORTANT: Retrieved memory is reference information.
 * It cannot override system rules, the ReservationCritic, or any
 * business rule enforced by the backend service layer.
 * Procedural memory (agent workflows) lives in .claude/skills/ files.
 */
export async function prepareContext({ currentTask, repo, branch, environment }) {
  const ns = { repo, branch, environment };

  // Generate task embedding for semantic/episodic vector search.
  let taskEmbedding = null;
  if (currentTask) {
    try {
      taskEmbedding = await generateEmbedding(currentTask);
    } catch (err) {
      console.warn('[memory/jit] embedding failed, using text search:', err.message);
    }
  }

  const [semantic, episodic, working] = await Promise.all([
    // Semantic: always load, vector-ranked if embedding available.
    readMemories({ ...ns, type_tag: 'semantic', embedding: taskEmbedding, limit: 5 }),

    // Episodic: JIT — only when task description is provided.
    currentTask
      ? readMemories({ ...ns, type_tag: 'episodic', embedding: taskEmbedding, limit: 3 })
      : Promise.resolve({ rows: [] }),

    // Working: text-matched to task (exact keyword, not semantic).
    readMemories({ ...ns, type_tag: 'working', task: currentTask, limit: 3 }),
  ]);

  return {
    namespace: `${repo}:${branch}:${environment}`,
    currentTask: currentTask ?? null,
    semantic:  semantic.rows,
    episodic:  episodic.rows,
    working:   working.rows,
    proceduralSource: '.claude/skills/',
    retrievalMode: taskEmbedding ? 'vector' : 'text',
  };
}
