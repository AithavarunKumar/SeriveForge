# Token-Spend Forecast — Illustrative

**Label:** Illustrative planning estimate only; no provider metadata or actual cost exists.

## Formula

`estimatedTokens = (planningInputTokens + planningOutputTokens) × taskCount + revisionMultiplier`

A 4-character heuristic is used for narrative size only:
- `inputEstimate = round(characterCount / 4)`
- `outputEstimate = round(characterCount / 4)`
- `revisionMultiplier = 1.25` for up to five early architecture iterations or 1.15 for planning revisions

The repository token tracker can accumulate actual provider metadata, but this forecast does not claim actual provider usage.

## Forecast assumptions

| Phase | Tasks | Revised task estimate | Illustrative tokens |
|---|---:|---|---:|
| Architecture and ADR | 6 | 3 planning docs × 4,000 estimated chars each / 4, × 1.25 | about 7,500 |
| Modernization routing/backlog | 10 | 5 planning docs × 5,000 estimated chars / 4, × 1.15 | about 18,000 |
| Stories/LLD/scenarios | 16 | 9 scenarios + 7 LLD + 1 strategy × 3,000 chars / 4, × 1.15 | about 14,700 |
| Validation and fixes | 3 | check reruns × 2,500 chars / 4, × 1.25 | about 2,400 |

**Illustrative total:** approximately 43,000 tokens. This is a planning formula, not a budget guarantee or measured spend.
