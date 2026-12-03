import 'dotenv/config';
import { pool } from './db.js';
import { generateEmbedding } from './embeddings.js';

const SENSITIVE_PATTERNS = [
  /password\s*[:=]/i,
  /secret\s*[:=]/i,
  /api[_-]?key\s*[:=]/i,
  /token\s*[:=]/i,
  /-----BEGIN /,
];

const LOW_VALUE_PATTERNS = [
  /^\s*\[?\d{4}-\d{2}-\d{2}[\sT]/,
  /^(DEBUG|INFO|WARN|ERROR)\s+/,
  /^>\s/,
];

function filter(content) {
  if (!content || content.trim().length < 20)
    return { keep: false, reason: 'too short or empty' };
  for (const p of SENSITIVE_PATTERNS)
    if (p.test(content)) return { keep: false, reason: 'contains sensitive data — discarded' };
  for (const p of LOW_VALUE_PATTERNS)
    if (p.test(content)) return { keep: false, reason: 'low-value log output' };
  return { keep: true };
}

/**
 * Save a memory to the database.
 * Automatically generates a 384-dim embedding for vector search.
 * If embedding generation fails, the memory is saved without an embedding
 * and falls back to text search — the write never fails because of the embedder.
 *
 * Returns { saved: true, id, timestamp, hasEmbedding } or { saved: false, reason }.
 */
export async function writeMemory(candidate) {
  const { content, type_tag, source_task, repo, branch, environment } = candidate;

  const check = filter(content);
  if (!check.keep) return { saved: false, reason: check.reason };

  // Generate embedding — non-blocking failure.
  let embedding = null;
  try {
    embedding = await generateEmbedding(content);
  } catch (err) {
    console.warn('[memory/write] embedding failed, saving without:', err.message);
  }

  try {
    // Check for duplicate memories
    const dup = await pool.query(
      `SELECT id FROM memories
       WHERE content = $1 AND repo = $2 AND branch = $3 AND environment = $4 LIMIT 1`,
      [content, repo, branch, environment]
    );
    if (dup.rows.length > 0) return { saved: false, reason: 'duplicate — already stored' };

    // Insert the memory into PostgreSQL
    const { rows } = await pool.query(
      `INSERT INTO memories (content, type_tag, source_task, repo, branch, environment, embedding)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, timestamp`,
      [content, type_tag, source_task ?? null, repo, branch, environment,
       embedding ? JSON.stringify(embedding) : null]
    );

    return { saved: true, id: rows[0].id, timestamp: rows[0].timestamp, hasEmbedding: !!embedding };
  } catch (err) {
    console.error('[memory/write] DB error (non-fatal):', err.message);
    return { saved: false, reason: 'db_error' };
  }
}

export async function cleanupWorking({ source_task, repo, branch, environment }) {
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM memories
       WHERE type_tag = 'working' AND source_task = $1
         AND repo = $2 AND branch = $3 AND environment = $4`,
      [source_task, repo, branch, environment]
    );
    return { deleted: rowCount };
  } catch (err) {
    console.error('[memory/write] cleanup error (non-fatal):', err.message);
    return { deleted: 0 };
  }
}
