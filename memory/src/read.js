import 'dotenv/config';
import { pool } from './db.js';

/**
 * Retrieve memories using vector similarity (if embedding provided) or text search.
 *
 * Options:
 *   embedding   - 384-dim float[] from generateEmbedding() — activates vector search
 *   task        - keyword matched against content (ILIKE) — used in text fallback
 *   type_tag    - filter to one memory category
 *   repo/branch/environment - required; namespace isolation
 *   limit       - max rows (default 10)
 *
 * Vector search SQL explained line by line:
 *   SELECT ... 1 - (embedding <=> $4::vector) AS score
 *     -- <=> is pgvector cosine distance (0=identical, 1=unrelated)
 *     -- 1 - distance = similarity score (1=identical, 0=unrelated)
 *   FROM memories
 *   WHERE repo=$1 AND branch=$2 AND environment=$3
 *     -- namespace isolation: only this repo+branch+env
 *   AND status = 'active'
 *     -- skip archived/discarded memories
 *   AND embedding IS NOT NULL
 *     -- skip rows saved before embeddings were enabled
 *   ORDER BY embedding <=> $4::vector
 *     -- closest vectors first (ascending distance = descending similarity)
 *   LIMIT $5
 */
export async function readMemories({ task, type_tag, repo, branch, environment, embedding = null, limit = 10 }) {
  try {
    if (embedding) {
      // ── Vector search path ──────────────────────────────────────────────
      const params = [repo, branch, environment, JSON.stringify(embedding), limit];
      const typeClause = type_tag ? `AND type_tag = $${params.push(type_tag) && params.length}` : '';

      const sql = `
        SELECT id, content, type_tag, source_task, timestamp, status,
               repo, branch, environment,
               1 - (embedding <=> $4::vector) AS score
        FROM   memories
        WHERE  repo = $1 AND branch = $2 AND environment = $3
               AND status = 'active'
               AND embedding IS NOT NULL
               ${typeClause}
        ORDER  BY embedding <=> $4::vector
        LIMIT  $5
      `;
      const { rows } = await pool.query(sql, params);
      return { mode: 'vector', rows };
    }

    // ── Text fallback path ────────────────────────────────────────────────
    const params = [repo, branch, environment];
    const conditions = ['repo=$1', 'branch=$2', 'environment=$3', "status='active'"];

    if (type_tag) { params.push(type_tag);        conditions.push(`type_tag=$${params.length}`); }
    if (task)     { params.push(`%${task}%`);     conditions.push(`content ILIKE $${params.length}`); }
    params.push(limit);

    const sql = `
      SELECT id, content, type_tag, source_task, timestamp, status,
             repo, branch, environment
      FROM   memories
      WHERE  ${conditions.join(' AND ')}
      ORDER  BY timestamp DESC
      LIMIT  $${params.length}
    `;
    const { rows } = await pool.query(sql, params);
    return { mode: 'text', rows };
  } catch (err) {
    console.error('[memory/read] DB error (non-fatal):', err.message);
    return { mode: 'error', rows: [] };
  }
}
