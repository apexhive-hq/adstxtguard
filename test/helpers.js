import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

export const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
export const binPath = join(packageRoot, 'bin', 'adstxtguard.js');
export const examplesDir = join(packageRoot, 'examples');

export function makeTemp(prefix = 'adstxtguard-test-') {
  return mkdtempSync(join(tmpdir(), prefix));
}

/**
 * @param {string} dir
 */
export function cleanupTemp(dir) {
  if (dir && existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * @param {string[]} args
 * @param {{ cwd?: string, timeout?: number, env?: NodeJS.ProcessEnv }} [options]
 * @returns {Promise<{ status: number | null, stdout: string, stderr: string }>}
 */
export function runCli(args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [binPath, ...args], {
      cwd: options.cwd || packageRoot,
      windowsHide: true,
      env: { ...process.env, ...(options.env || {}) },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`timeout running adstxtguard ${args.join(' ')}`));
    }, options.timeout || 30000);
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (status) => {
      clearTimeout(timer);
      resolve({ status, stdout, stderr });
    });
  });
}

const ABS_PATH_RE = /(?:(?<![A-Za-z0-9])[A-Za-z]:[\\/]|\/(?:Users|home|tmp)\/)/;

/**
 * @param {string} text
 * @param {string} label
 */
export function assertNoHostPath(text, label) {
  if (ABS_PATH_RE.test(text)) {
    throw new Error(`${label} appears to contain a host absolute path`);
  }
}
