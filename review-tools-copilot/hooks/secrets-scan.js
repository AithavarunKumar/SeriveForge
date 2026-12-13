/**
 * Secrets scan script — run before accepting any file write in CI or locally.
 * Reads file content from stdin as JSON tool input, exits 2 if a secret is detected.
 * See review-tools/hooks/secrets-scan.js for the canonical source.
 */
const SECRET_PATTERNS = [
  /api[_-]?key\s*[:=]\s*\S{8,}/i,
  /password\s*[:=]\s*\S{4,}/i,
  /\bsecret\s*[:=]\s*\S{8,}/i,
  /\btoken\s*[:=]\s*[A-Za-z0-9+/]{16,}/i,
  /-----BEGIN\s+(RSA|EC|OPENSSH)\s+PRIVATE KEY/,
  /AKIA[0-9A-Z]{16}/,
  /github_pat_[A-Za-z0-9_]{30,}/,
];

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', c => { raw += c; });
process.stdin.on('end', () => {
  try {
    const inp = JSON.parse(raw);
    const content = inp?.tool_input?.new_string ?? inp?.tool_input?.content ?? '';
    const file    = inp?.tool_input?.file_path ?? '(unknown)';
    for (const p of SECRET_PATTERNS) {
      if (p.test(content)) {
        process.stderr.write(`[secrets-scan] blocked '${file}'\n`);
        process.exit(2);
      }
    }
    process.exit(0);
  } catch { process.exit(0); }
});
