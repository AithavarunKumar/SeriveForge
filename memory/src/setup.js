import 'dotenv/config';
import { pool } from './db.js';
import { EMBEDDING_DIM } from './embeddings.js';

async function setup() {
  const client = await pool.connect();
  try {
    console.log('Connected to PostgreSQL.');

    // Enable pgvector — required for the vector column and <=> operator.
    await client.query('CREATE EXTENSION IF NOT EXISTS vector;');
    console.log('pgvector enabled.');

    // Create memories table (no-op if already exists).
    await client.query(`
      CREATE TABLE IF NOT EXISTS memories (
        id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
        content       TEXT        NOT NULL,
        type_tag      TEXT        NOT NULL CHECK (type_tag IN ('semantic','procedural','episodic','working')),
        source_task   TEXT,
        timestamp     TIMESTAMPTZ NOT NULL DEFAULT now(),
        status        TEXT        NOT NULL DEFAULT 'active'
                                  CHECK (status IN ('active','archived','promoted','discarded')),
        repo          TEXT        NOT NULL,
        branch        TEXT        NOT NULL,
        environment   TEXT        NOT NULL,
        embedding     vector(${EMBEDDING_DIM})
      );
    `);

    // Add embedding column if it was removed in a previous run.
    await client.query(`
      ALTER TABLE memories
        ADD COLUMN IF NOT EXISTS embedding vector(${EMBEDDING_DIM});
    `);
    console.log(`memories table ready (embedding: vector(${EMBEDDING_DIM})).`);

    // HNSW index for fast cosine-distance search.
    // HNSW works on any dataset size (unlike IVFFlat which needs many rows to build).
    await client.query(`
      CREATE INDEX IF NOT EXISTS memories_embedding_hnsw_idx
        ON memories USING hnsw (embedding vector_cosine_ops);
    `);
    console.log('HNSW vector index ready.');

    // Verify all four memory types are insertable.
    for (const type of ['semantic','procedural','episodic','working']) {
      await client.query(
        `INSERT INTO memories (content, type_tag, source_task, repo, branch, environment)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [`Verification record for type: ${type}`, type, 'setup.js',
         'serviceforge', 'feature-2', 'development']
      );
    }
    const { rows } = await client.query(
      `SELECT type_tag, COUNT(*) AS count FROM memories GROUP BY type_tag ORDER BY type_tag`
    );
    console.log('\nRow counts by type:');
    rows.forEach(r => console.log(`  ${r.type_tag}: ${r.count}`));
    console.log('\nSetup complete.');
  } finally {
    client.release();
    await pool.end();
  }
}

setup().catch(err => { console.error('Setup failed:', err.message); process.exit(1); });
