/**
 * PreToolUse hook — blocks Edit/Write containing secrets.
 * Exit 2 = block. Exit 0 = allow.
 * See review-tools/hooks/secrets-scan.js for the canonical source.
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
  /AKIA[0-9A-Z]{16}/,
  /github_pat_[A-Za-z0-9_]{30,}/,
];

const LOG = join(dirname(fileURLToPath(import.meta.url)), 'scan-results.log');

function log(f, s) {
  try { mkdirSync(dirname(LOG), { recursive: true }); appendFileSync(LOG, `${new Date().toISOString()} | ${s} | ${f}\n`); } catch {}
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', c => { raw += c; });
process.stdin.on('end', () => {
  try {
    const inp = JSON.parse(raw);
    const content = inp?.tool_input?.new_string ?? inp?.tool_input?.content ?? '';
    const file    = inp?.tool_input?.file_path ?? '(unknown)';
    for (const p of SECRET_PATTERNS) {
      if (p.test(content)) { log(file, 'BLOCKED'); process.stderr.write(`[secrets-scan] blocked '${file}'\n`); process.exit(2); }
    }
    log(file, 'PASS'); process.exit(0);
  } catch { process.exit(0); }
});
