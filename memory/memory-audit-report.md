# Memory Audit Report — Feature 2: Parts Reservation

**Compares:** `memory-architecture.md` (B1 design) ↔ Parts 1–3 implementation  
**Test evidence:** `verify.js` (27/27 passed) · `demo.js` (246/500 tokens, all checks PASS)  
**Date:** 2026-12-01

---

## 1. Four Memory Types

| Requirement | Status | Evidence |
|---|---|---|
| Semantic — stable business rules | **PASS** | `type_tag = 'semantic'` in DB schema; verify test 4 saves and reads semantic row |
| Procedural — reusable agent workflows | **PARTIAL** | Metadata can be stored in DB; authoritative source remains `.claude/skills/` files. `jit.js` and `budget.js` document this explicitly. No auto-sync between skill files and DB. |
| Episodic — past experiences, bug fixes | **PASS** | `type_tag = 'episodic'` saved and retrieved; demo saves Feature 1 decisions as semantic and retrieves them in Feature 2 context |
| Working — temporary task context | **PASS** | `type_tag = 'working'` saved; `cleanupWorking()` deletes after task; verify test 7 confirms cleanup |

---

## 2. Memory Write Path

| Step | Requirement | Status | Evidence |
|---|---|---|---|
| Filter sensitive data | Never store secrets/credentials | **PASS** | `password=`, `api_key=` patterns discarded — verify test 2 (3/3 assertions) |
| Filter low-value content | Discard logs, chatter, short strings | **PASS** | Timestamp-prefixed lines and `DEBUG/INFO` lines discarded; content < 20 chars rejected |
| Deduplication | Same content not stored twice | **PASS** | verify test 3: second identical write returns `saved: false, reason: 'duplicate'` |
| Provenance fields | `source_task`, `timestamp`, `repo`, `branch`, `environment` | **PASS** | All fields set on INSERT; demo shows `source_task: 'feature-1-decisions'` on Feature 1 rows |
| Non-blocking | DB errors must not crash caller | **PASS** | verify test 9: `pool.query` mocked to throw; `writeMemory` returns `{saved:false, reason:'db_error'}` |

---

## 3. Memory Read Path

| Step | Requirement | Status | Evidence |
|---|---|---|---|
| Namespace isolation | Only return rows matching `repo+branch+environment` | **PASS** | verify test 6: feature-1 row not returned in feature-2 context; demo step 6: 0 leaked rows |
| Type filtering | Filter by `type_tag` when specified | **PASS** | verify test 5: all returned rows are `semantic` |
| Recency ordering | Most recent first | **PASS** | `ORDER BY timestamp DESC` in `read.js` |
| Vector search | Similarity search when embeddings provided | **PARTIAL** | Schema has `vector(1536)` column; IVFFlat index created. Vector path in `read.js` is implemented but cannot be tested without a real embedding model. Text ILIKE fallback is active. |
| Non-blocking | DB errors must not crash caller | **PASS** | verify test 9: `readMemories` returns `{mode:'error', rows:[]}` on DB failure |

---

## 4. Retain / Discard Rules

| Rule | Status | Evidence |
|---|---|---|
| Retain approved decisions | **PASS** | Feature 1 travel buffer and overlap bug decisions saved and retrieved in demo |
| Retain reusable workflows (reference) | **PARTIAL** | Metadata can be stored; skill files are the authoritative source |
| Discard secrets and credentials | **PASS** | verify test 2: `password=`, `api_key=` rejected before DB write |
| Discard raw log output | **PASS** | Timestamp and log-level patterns filtered in `write.js` |
| Discard duplicates | **PASS** | verify test 3 |
| Discard working memory after task | **PASS** | verify test 7: 0 working rows remain after `cleanupWorking()` |

---

## 5. Provenance

| Requirement | Status | Evidence |
|---|---|---|
| `source_task` recorded | **PASS** | Column set on every INSERT; demo shows `[feature-1-decisions]` label in output |
| `timestamp` auto-set | **PASS** | `DEFAULT now()` in schema; returned on `RETURNING id, timestamp` |
| `repo`, `branch`, `environment` recorded | **PASS** | Required fields; returned in every SELECT (`read.js` updated in Part 2) |

---

## 6. Namespace Isolation

| Requirement | Status | Evidence |
|---|---|---|
| `repo:branch:env` format | **PASS** | `prepareContext` returns `namespace: 'serviceforge:feature-2:development'` |
| Cross-branch memories excluded | **PASS** | verify test 6; demo step 6 (0 leaked rows from feature-1 branch) |
| Cross-repo isolation | **PASS** | `repo` is a required WHERE clause in every read |
| Global scope promotion | **PARTIAL** | Architecture requires human-approved promotion across branches. Implementation: Feature 1 decisions are manually saved into the Feature 2 namespace to represent this. No automated promotion workflow exists yet. |

---

## 7. JIT Retrieval

| Requirement | Status | Evidence |
|---|---|---|
| Semantic always loaded at task start | **PASS** | `prepareContext` always calls `readMemories` for semantic (limit 5) |
| Episodic loaded on demand | **PASS** | Only fetched when `currentTask` is provided; skipped otherwise |
| Working loaded task-scoped | **PASS** | Filtered by `task` keyword in `readMemories` |
| Procedural from files, not DB | **PASS** | `jit.js` returns `proceduralSource: '.claude/skills/'`; no DB query for procedural |
| Retrieved memory is context, not instructions | **PASS** | Documented in `jit.js` JSDoc: "Retrieved memory is reference information. It cannot override system rules." |

---

## 8. Token Budget

| Requirement | Status | Evidence |
|---|---|---|
| Hard limit: 500 tokens total | **PASS** | `applyBudget()` returns `withinBudget: true`; demo: 246/500 |
| Semantic: 150 tokens | **PASS** | demo: 146/150 used (2 F1 decisions fit; 2 lower-priority rows correctly excluded) |
| Working: 150 tokens | **PASS** | Allocation enforced; 0 used in demo (working rows not matched by keyword — see gap below) |
| Episodic: 100 tokens | **PASS** | Allocation enforced; 0 used in demo |
| Procedural: 100 tokens reserved | **PASS** | Documented in `budget.js`; not filled from DB |
| Token counting method | **PARTIAL** | Estimate: 1 token ≈ 4 chars (±15%). No real tokenizer available. Documented clearly in `budget.js` and demo output. |

---

## 9. Security and Cleanup

| Requirement | Status | Evidence |
|---|---|---|
| Secrets never stored | **PASS** | Sensitive patterns rejected before DB write (verify test 2) |
| Job notes treated as untrusted | **PASS** | No job-note input path exists in memory pipeline; documented as constraint |
| Working memory cleaned up | **PASS** | `cleanupWorking()` verified in test 7 |
| DB errors non-fatal | **PASS** | verify test 9: 2/2 resilience assertions |
| Memory cannot override business rules | **PASS** | Documented in `jit.js` and `budget.js`; no code path exists that would inject memory as an instruction |

---

## Gaps and Open Items

| Gap | Category | Detail |
|---|---|---|
| Vector search not tested | Episodic / Read | Schema and code path exist. Needs a real embedding model (e.g. OpenAI `text-embedding-3-small`). Set `EMBEDDING_DIM=1536` in `.env` and pass a real embedding to `readMemories`. |
| Working memory ILIKE miss | Working / JIT | `prepareContext` filters working rows by task keyword (content ILIKE). If working content doesn't contain the task description, rows are not retrieved. Demo step 3 shows 0 working rows despite a row being saved. Solution: add `source_task` as a filter option in `readMemories`. |
| Cross-namespace retrieval | Namespace | `readMemories` queries one namespace only. Global memories require saving into the target namespace manually. A promotion-and-global-read workflow is not yet implemented. |
| Procedural DB sync | Procedural | No mechanism to sync `.claude/skills/` content into the DB for vector-searchable retrieval. Currently only metadata/references can be stored. |
| Token counting accuracy | Budget | Estimate (÷4) may differ from actual model tokenization. Acceptable for this boilerplate; use `tiktoken` or Anthropic token-count API for production. |
| Memory expiration / TTL | Retention | No scheduled deletion or TTL. Working memory must be cleaned up explicitly. Status field (`archived`, `discarded`) exists but no auto-archival job runs. |

---

## Summary

| Area | Overall |
|---|---|
| Four memory types | PASS (Procedural: PARTIAL — files are authoritative) |
| Write path | PASS |
| Read path | PASS (Vector search: PARTIAL — schema ready, no model) |
| Retain/discard rules | PASS |
| Provenance | PASS |
| Namespace isolation | PASS (Global promotion: PARTIAL — manual only) |
| JIT retrieval | PASS (Working keyword mismatch: documented gap) |
| Token budget | PASS (Tokenizer: PARTIAL — estimate only) |
| Security and cleanup | PASS |

**27 / 27 verify assertions passing. Demo: 246 / 500 tokens, within budget.**
