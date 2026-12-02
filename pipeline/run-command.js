/**
 * Centralized command execution with explicit working directory.
 *
 * Root cause this fixes:
 *   Shell tools (Bash / PowerShell) maintain independent cwd states.
 *   Generating `cd` or `Set-Location` commands to navigate between them
 *   causes Windows drive-letter paths like C:\ to be truncated to C:,
 *   which is not a valid navigable path.
 *
 * Fix:
 *   Pass `cwd` to Node's spawn options. The OS sets the process working
 *   directory at creation time — no shell navigation command is emitted.
 *   Safe for concurrent agent calls: each invocation creates its own
 *   child process with its own cwd; nothing mutates global process state.
 */
import { spawn }         from 'child_process';
import { existsSync, statSync } from 'fs';
import { resolve, isAbsolute, dirname } from 'path';
import { fileURLToPath } from 'url';

/** Absolute path to the repository root (parent of this file's directory). */
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Resolve a working directory to an absolute path.
 * - Empty / falsy  → REPO_ROOT
 * - Relative       → resolved from REPO_ROOT
 * - Absolute       → used as-is (Windows C:\ and POSIX /path both work)
 */
export function resolveWorkDir(dir) {
  if (!dir) return REPO_ROOT;
  return isAbsolute(dir) ? dir : resolve(REPO_ROOT, dir);
}

/**
 * Run a shell command with an explicit working directory.
 * Returns Promise<{ exitCode, stdout, stderr }> — never throws.
 *
 * @param {string} command  Full shell command string, e.g. 'mvn test'
 * @param {object} options
 *   workDir  {string}  Relative path from repo root, or absolute path.
 *                      Defaults to repo root.
 *   timeout  {number}  Milliseconds before the process is killed (default 120 s).
 */
export function runCommand(command, options = {}) {
  const { workDir = '', timeout = 120_000 } = options;
  const cwd = resolveWorkDir(workDir);

  if (!existsSync(cwd)) {
    return Promise.resolve({ exitCode: 1, stdout: '', stderr: `Working directory not found: ${cwd}` });
  }
  if (!statSync(cwd).isDirectory()) {
    return Promise.resolve({ exitCode: 1, stdout: '', stderr: `Not a directory: ${cwd}` });
  }

  return new Promise(done => {
    // shell:true lets the OS find executables (mvn, npm, node) on PATH.
    // cwd is set at the OS level — no cd / Set-Location emitted.
    const proc = spawn(command, [], { cwd, shell: true });
    let stdout = '', stderr = '';

    const timer = setTimeout(() => {
      proc.kill();
      done({ exitCode: 1, stdout, stderr: `Timed out after ${timeout}ms` });
    }, timeout);

    proc.stdout?.on('data', d => { stdout += d; });
    proc.stderr?.on('data', d => { stderr += d; });
    proc.on('close', code => { clearTimeout(timer); done({ exitCode: code ?? 1, stdout, stderr }); });
    proc.on('error', err  => { clearTimeout(timer); done({ exitCode: 1, stdout, stderr: err.message }); });
  });
}
