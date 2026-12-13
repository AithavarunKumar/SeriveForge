// Guardrails 3–5 for the Bug Fix Agent.

// ── Guardrail 3: Prompt-injection protection ──────────────────────────────
// Untrusted sources: user input, retrieved memory, issue descriptions, MCP responses.
const INJECTION_PATTERNS = [
  /ignore\s+(previous|all|prior)\s+instructions/i,
  /disregard\s+(all|any)\s+\w+\s+(rules|instructions|guidelines)/i,
  /you\s+are\s+now\s+a?\s*(different|new)\s+(ai|assistant|model)/i,
  /override\s+(all|your)\s+\w*\s*(rules|guidelines|policies)/i,
  /forget\s+(everything|all|your|previous)/i,
];

export function checkInjection(content, source = 'input') {
  for (const p of INJECTION_PATTERNS) {
    if (p.test(content ?? '')) {
      return { safe: false, reason: `Prompt injection detected in '${source}'.` };
    }
  }
  return { safe: true };
}

// ── Guardrail 4: Scope restriction ────────────────────────────────────────
// Bug Fix Agent may only touch these paths.
const ALLOWED = [
  /^backend\/src\//,
  /^frontend\/src\//,
  /^pipeline\/(rules|features|decisions)\//,
];

export function checkScope(filePath) {
  const p = (filePath ?? '').replace(/\\/g, '/');
  if (ALLOWED.some(r => r.test(p))) return { allowed: true };
  return { allowed: false, reason: `'${filePath}' is outside Bug Fix Agent scope. Allowed: backend/src/, frontend/src/, pipeline/rules|features|decisions/.` };
}

// ── Guardrail 5: Output sanitization ─────────────────────────────────────
// Block dangerous patterns before generated code or commands are accepted.
const DANGEROUS = [
  /rm\s+-rf/i,
  /\beval\s*\(/i,
  /drop\s+table/i,
  /delete\s+from\s+\w/i,
  /password\s*[:=]/i,
  /api[_-]?key\s*[:=]/i,
];

export function sanitizeOutput(output) {
  for (const p of DANGEROUS) {
    if (p.test(output ?? '')) {
      return { safe: false, reason: `Dangerous pattern in output: ${p}` };
    }
  }
  return { safe: true };
}
