// Tests for run-command.js — all 10 required scenarios.
// Run: node pipeline/run-command.test.js
import { runCommand, resolveWorkDir, REPO_ROOT } from './run-command.js';
import { join } from 'path';

let pass = 0, fail = 0;
function ok(label, cond, detail = '') {
  if (cond) { console.log('  ✓', label); pass++; }
  else       { console.error('  ✗', label, detail ? '— ' + detail : ''); fail++; }
}

const FRONTEND = join(REPO_ROOT, 'frontend');
const BACKEND  = join(REPO_ROOT, 'backend');

// ── 1. Execute from repository root ──────────────────────────────────────
console.log('\n[1] Execute from repository root');
{
  const r = await runCommand('node --version');
  ok('exits 0',               r.exitCode === 0);
  ok('stdout contains vN.N',  /v\d+\.\d+/.test(r.stdout));
}

// ── 2. Execute from frontend directory ───────────────────────────────────
console.log('\n[2] Execute from frontend directory');
{
  const r = await runCommand('node --version', { workDir: 'frontend' });
  ok('exits 0',               r.exitCode === 0);
  ok('stdout contains vN.N',  /v\d+\.\d+/.test(r.stdout));
}

// ── 3. Execute from backend directory ────────────────────────────────────
console.log('\n[3] Execute from backend directory');
{
  const r = await runCommand('node --version', { workDir: 'backend' });
  ok('exits 0',               r.exitCode === 0);
  ok('stdout contains vN.N',  /v\d+\.\d+/.test(r.stdout));
}

// ── 4. Already in correct directory (same as resolved workDir) ────────────
console.log('\n[4] Already in the requested directory');
{
  // runCommand always resolves explicitly — it does not read process.cwd()
  const r1 = await runCommand('node --version', { workDir: 'frontend' });
  const r2 = await runCommand('node --version', { workDir: 'frontend' });
  ok('first call exits 0',    r1.exitCode === 0);
  ok('second call exits 0',   r2.exitCode === 0, 'should not fail when cwd is re-used');
}

// ── 5. Windows absolute path ──────────────────────────────────────────────
console.log('\n[5] Windows absolute path');
{
  const absPath = FRONTEND;  // already absolute (C:\...\frontend on Windows)
  const resolved = resolveWorkDir(absPath);
  ok('resolves to itself',    resolved === absPath);
  const r = await runCommand('node --version', { workDir: absPath });
  ok('exits 0 from absolute path', r.exitCode === 0);
}

// ── 6. POSIX / relative path resolves from repo root ─────────────────────
console.log('\n[6] Relative path resolves from repo root');
{
  ok('frontend → absolute',   resolveWorkDir('frontend') === FRONTEND,
     `got ${resolveWorkDir('frontend')}`);
  ok('backend → absolute',    resolveWorkDir('backend')  === BACKEND,
     `got ${resolveWorkDir('backend')}`);
  ok('empty → repo root',     resolveWorkDir('')          === REPO_ROOT);
  ok('null → repo root',      resolveWorkDir(null)        === REPO_ROOT);
}

// ── 7. Nonexistent directory → clear error, no crash ─────────────────────
console.log('\n[7] Nonexistent directory');
{
  const r = await runCommand('node --version', { workDir: 'does-not-exist' });
  ok('exit code 1',                 r.exitCode === 1);
  ok('stderr names the bad path',   r.stderr.includes('does-not-exist'));
  ok('stdout is empty',             r.stdout === '');
}

// ── 8. Shell independence — Bash/PowerShell cwd changes do not bleed ──────
console.log('\n[8] Shell independence (sequential calls with different workDirs)');
{
  // Each runCommand call sets its own cwd via spawn options.
  // A prior call's directory state cannot contaminate a later call.
  const front = await runCommand('node -e "process.stdout.write(process.cwd())"', { workDir: 'frontend' });
  const back  = await runCommand('node -e "process.stdout.write(process.cwd())"', { workDir: 'backend'  });
  ok('frontend process cwd ends with frontend',
     front.stdout.replace(/\\/g, '/').endsWith('/frontend'),
     front.stdout.trim());
  ok('backend process cwd ends with backend',
     back.stdout.replace(/\\/g, '/').endsWith('/backend'),
     back.stdout.trim());
  ok('the two cwds are different', front.stdout.trim() !== back.stdout.trim());
}

// ── 9. Concurrent agent executions each get their own cwd ─────────────────
console.log('\n[9] Concurrent executions — each uses its own workDir');
{
  const [front, back] = await Promise.all([
    runCommand('node -e "process.stdout.write(process.cwd())"', { workDir: 'frontend' }),
    runCommand('node -e "process.stdout.write(process.cwd())"', { workDir: 'backend'  }),
  ]);
  ok('concurrent frontend cwd ends with frontend',
     front.stdout.replace(/\\/g, '/').endsWith('/frontend'),
     front.stdout.trim());
  ok('concurrent backend cwd ends with backend',
     back.stdout.replace(/\\/g, '/').endsWith('/backend'),
     back.stdout.trim());
  ok('concurrent cwds are different', front.stdout.trim() !== back.stdout.trim());
}

// ── 10. Failed command returns real non-zero exit code ────────────────────
console.log('\n[10] Non-zero exit code preserved');
{
  const r42 = await runCommand('node -e "process.exit(42)"');
  ok('exit code is 42',   r42.exitCode === 42);

  const r1  = await runCommand('node -e "process.exit(1)"');
  ok('exit code is 1',    r1.exitCode  === 1);

  const r0  = await runCommand('node -e "process.exit(0)"');
  ok('exit code is 0',    r0.exitCode  === 0);
}

// ── Summary ───────────────────────────────────────────────────────────────
console.log(`\n=== run-command tests: ${pass} passed, ${fail} failed ===`);
if (fail) process.exit(1);
