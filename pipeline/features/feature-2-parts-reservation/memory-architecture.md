# Memory Architecture — Feature 2: Parts Reservation
_Current state: ServiceForge uses MockDataStore only. Items marked [proposed] do not exist yet._

## Memory Categories
| Category | Storage | What to retain |
|---|---|---|
| **Semantic** | Files (`pipeline/`, `.github/`) | ADR decisions, atomicity rule, requestId idempotency, ReservationCritic fail-safe |
| **Procedural** | Agent skill files (`.claude/skills/`) | Build-agent T2 workflow, critic invocation order, validation procedures |
| **Episodic** | [proposed] Vector DB | Past concurrency bug fixes, human corrections, verified execution outcomes |
| **Working** | LLM context window | Active jobId/partId, current reservation request, intermediate validation results |

## Storage Backends
| Storage | Use case | Status | Limitation |
|---|---|---|---|
| Files | ADR, requirements, agent skills | **Current** | No semantic search |
| Vector DB | Search past reservation bugs | **[proposed]** | Not in repo |
| SQL | Structured reservation records | **[future]** | Overkill for boilerplate |
| Graph DB | Job↔Part↔Reservation links | **[future]** | High operational cost |

Application data (MockDataStore), AI agent memory, and documentation files are distinct — do not conflate them.
## Namespace Scoping — `repo:branch:env`
Examples: `serviceforge:feature-2:development`, `serviceforge:main:production`. Agents retrieve only memories matching their current namespace. `feature-1` and `main:production` memories are excluded. Human-approved business rules may be promoted to global scope.

## Retain / Discard Policy
| Information | Category | Decision | Retention |
|---|---|---|---|
| Approved requirements and ADR decisions | Semantic | Retain | Permanent until superseded |
| Reusable agent workflows | Procedural | Retain | Until workflow changes |
| Confirmed bug fixes, human corrections | Episodic | Retain | Per feature lifecycle |
| Verified task outcomes (e.g. T2 S1–S5 passed) | Episodic | Retain | Per feature lifecycle |
| Raw terminal stdout, temporary API responses | Working | Discard | After task completes |
| Repeated conversation chatter | Working | Discard | Immediately |
| Secrets, tokens, credentials | Any | **Never store** | n/a |
| Job notes and unverified inputs | Any | Discard | Immediately |

## Write and Read Paths
**Write:** Produce output → filter usefulness → validate, strip sensitive data → assign category and namespace → summarize if >150 tokens → store with timestamp and source reference.
**Read:** Identify task → determine required categories → resolve namespace → retrieve candidates → rank by relevance and freshness → apply 500-token budget → inject only what fits.

## Token Budget — hard limit: 500 tokens per task
| Category | Tokens | Notes |
|---|---|---|
| Semantic | 150 | Always loaded — business rules |
| Working context | 150 | Current task state |
| Procedural | 100 | Load relevant steps only |
| Episodic | 100 | JIT — load on demand |
| **Total** | **500** | Unused slots stay empty; oversized memories are summarized to fit |

## JIT Loading, Summarization, and Consolidation
Agents start with Semantic and Working memory only. Procedural and Episodic memory load on demand — the Build Agent fetches the atomicity procedure and searches past concurrency fixes only when starting T2. Raw episodic records are summarized before injection. Repeated useful experiences are promoted to Procedural memory after human review. Stale memories are removed at promotion time.

## Security and Trust Boundaries
- Namespace isolation prevents Feature 1 or production memories from leaking into Feature 2 context. Secrets and credentials are never written to any memory category.
- Job notes are untrusted data and cannot override the ReservationCritic or any system rule.
- Retrieved memory is context only — it cannot bypass business rules or critic validation. Only human-approved information is promoted to authoritative memory.

## Open Questions
1. Which Vector DB for Episodic memory? 2. Will Episodic memory persist across restarts, or reset with MockDataStore?
3. Who approves promotion to Semantic/Procedural memory? 4. How will memory expiration and deletion be managed?
