/**
 * PreToolUse hook — blocks Edit/Write operations containing secrets.
 * Exit 2 = block. Exit 0 = allow.
 * Logs PASS/BLOCKED to hooks/scan-results.log (file+status only; never logs secret values).
 *
 * Configure in your project's .claude/settings.json:
 *   "hooks": { "PreToolUse": [{ "matcher": "Edit|Write",
 *     "hooks": [{ "type": "command", "command": "node hooks/secrets-scan.js" }] }] }
 */
import { appendFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const SECRET_PATTERNS = [
  /api[_-]?key\s*[:=]\s*\S{8,}/i,
  /password\s*[:=]\s*\S{4,}/i,
  /\bsecret\s*[:=]\s*\S{8,}/i,
  /\btoken\s*[:=]\s*[A-Za-z0-9+/]{16,}/i,
  /-----BEGIN\s+(RSA|EC|OPENSSH)\s+PRIVATE KEY/,
  /aws[_-]?(access[_-]?key|secret)[_-]?id?\s*[:=]\s*\S+/i,
  /AKIA[0-9A-Z]{16}/,
  /github_pat_[A-Za-z0-9_]{30,}/,
];

const LOG = join(dirname(fileURLToPath(import.meta.url)), 'scan-results.log');

function log(filePath, status) {
  try {
    mkdirSync(dirname(LOG), { recursive: true });
    appendFileSync(LOG, `${new Date().toISOString()} | ${status} | ${filePath}\n`);
  } catch { /* non-fatal */ }
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { raw += chunk; });
process.stdin.on('end', () => {
  try {
    const input = JSON.parse(raw);
    const content  = input?.tool_input?.new_string ?? input?.tool_input?.content ?? '';
    const filePath = input?.tool_input?.file_path ?? '(unknown)';
    for (const p of SECRET_PATTERNS) {
      if (p.test(content)) {
        log(filePath, 'BLOCKED');
        process.stderr.write(`[secrets-scan] Secret detected in '${filePath}'. Write blocked.\n`);
        process.exit(2);
      }
    }
    log(filePath, 'PASS');
    process.exit(0);
  } catch { process.exit(0); }
});
