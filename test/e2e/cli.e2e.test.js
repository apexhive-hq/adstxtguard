import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { helpText } from '../../src/helptext.js';
import {
  assertNoHostPath,
  cleanupTemp,
  examplesDir,
  makeTemp,
  runCli,
} from '../helpers.js';

/** @type {string[]} */
const temps = [];
after(() => {
  for (const dir of temps) cleanupTemp(dir);
});

test('e2e: --help matches the README contract and --version is 1.0.0', async () => {
  const help = await runCli(['--help']);
  assert.equal(help.status, 0);
  assert.equal(help.stdout, helpText());
  const ver = await runCli(['--version']);
  assert.equal(ver.status, 0);
  assert.equal(ver.stdout.trim(), '1.0.0');
});

test('e2e: good fixtures exit 0 and bad fixtures exit 1', async () => {
  const good = await runCli(['check', join(examplesDir, 'good')]);
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /Result: PASS/);

  const bad = await runCli(['check', join(examplesDir, 'bad')]);
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  assert.match(bad.stdout, /Result: FAIL/);
  assert.match(bad.stdout, /invalid-relationship/);
  assert.match(bad.stdout, /duplicate-seller-id/);
  assert.match(bad.stdout, /seller-type-mismatch/);
});

test('e2e: missing path exits 2 and a missing command exits 2', async () => {
  const missing = await runCli(['check', join(examplesDir, 'definitely-not-here')]);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /does not exist/);
  const none = await runCli([]);
  assert.equal(none.status, 2);
  assert.match(none.stderr, /missing command/);
  const notDir = await runCli(['check', join(examplesDir, 'good', 'ads.txt')]);
  assert.equal(notDir.status, 2);
  assert.match(notDir.stderr, /not a directory/);
});

test('e2e: empty directory exits 0 with scanned=0 and leaves no leftovers', async () => {
  const dir = makeTemp('adstxtguard-e2e-empty-');
  temps.push(dir);
  const before = readdirSync(dir);
  const result = await runCli(['check', dir]);
  const after = readdirSync(dir);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /scanned=0/);
  assert.deepEqual(before, []);
  assert.deepEqual(after, []);
});

test('e2e: --json for bad fixtures includes the expected error ids', async () => {
  const result = await runCli(['check', join(examplesDir, 'bad'), '--json']);
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, false);
  assert.equal(report.exitCode, 1);
  const ids = new Set(report.findings.map((/** @type {{ id: string }} */ f) => f.id));
  assert.equal(ids.has('invalid-relationship'), true);
  assert.equal(ids.has('duplicate-seller-id'), true);
  assert.equal(ids.has('seller-type-mismatch'), true);
});

test('e2e: --demo does not leave temp leftovers and does not print host paths', async () => {
  const marker = 'adstxtguard-demo-';
  const before = new Set(readdirSync(tmpdir()).filter((n) => n.startsWith(marker)));
  const result = await runCli(['--demo']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assertNoHostPath(result.stdout, 'e2e --demo');
  assert.match(result.stdout, /Demo result: PASS/);
  assert.match(result.stdout, /examples\/good/);
  assert.match(result.stdout, /examples\/bad/);
  const after = readdirSync(tmpdir()).filter((n) => n.startsWith(marker));
  const leftover = after.filter((n) => !before.has(n));
  assert.deepEqual(leftover, []);
});

test('e2e: --demo --json also hides host paths and exits 0', async () => {
  const result = await runCli(['--demo', '--json']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assertNoHostPath(result.stdout, 'e2e --demo --json');
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.ok, true);
  assert.equal(payload.good.dir, 'examples/good');
  assert.equal(payload.bad.dir, 'examples/bad');
});

test('e2e: corrupt files exit 1; skip fixtures are scanned=0', async () => {
  const corrupt = await runCli(['check', join(examplesDir, 'corrupt')]);
  assert.equal(corrupt.status, 1);
  assert.match(corrupt.stdout, /parse-error/);
  const skip = await runCli(['check', join(examplesDir, 'skip')]);
  assert.equal(skip.status, 0, skip.stdout + skip.stderr);
  assert.match(skip.stdout, /scanned=0/);
});

test('e2e: warning fixtures exit 0 and unknown options exit 2', async () => {
  const warning = await runCli(['check', join(examplesDir, 'warning'), '--json']);
  assert.equal(warning.status, 0, warning.stdout + warning.stderr);
  const report = JSON.parse(warning.stdout);
  assert.equal(report.ok, true);
  const ids = new Set(report.findings.map((/** @type {{ id: string }} */ f) => f.id));
  assert.equal(ids.has('seller-not-found'), true);
  const unknown = await runCli(['check', '--no-such-flag']);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown option/);
});
