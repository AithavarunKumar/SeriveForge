---
name: code-inventory-agent
description: Deterministically inventories source and parses manifests for Session E1.
tools: Read, Grep, Bash
model: inherit
---

# Code Inventory Agent

## Inputs
- Repository root
- `backend/pom.xml`
- `frontend/package.json`
- source roots under `backend/src`, `frontend/src`, `mcp-server/src`, `memory/src`, `pipeline`, `modernization`

## Step 0
Run `node pipeline/reverse-engineering/reverse-engineering.js`. Report unavailable scanners rather than guessing.

## Outputs
- `pipeline/reverse-engineering/artifacts/source-inventory.md`
- `technology-context.md`
- `dependency-map.md`
- `cve-sast-secrets-report.md`
- `nfr-baseline.md`
- `compliance-map.md`
- `code-graph.md`

## Permissions and limits
Read source/manifests and write only the artifact directory. Never modify legacy source or tests.

## Self-validation
Reopen every non-NEEDS-EVIDENCE claim against the cited file and reject empty or untraceable claims.
