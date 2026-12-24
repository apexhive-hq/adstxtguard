import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { runCheck } from '../src/check.js';
import { cleanupTemp, examplesDir, makeTemp } from './helpers.js';

/** @type {string[]} */
const temps = [];
after(() => {
  for (const dir of temps) cleanupTemp(dir);
});

test('check examples/good is a pass with local cross-check and skips', () => {
  const report = runCheck(join(examplesDir, 'good'));
  assert.equal(report.ok, true, JSON.stringify(report.findings, null, 2));
  assert.equal(report.exitCode, 0);
  assert.ok(report.scanned >= 3);
  assert.equal(report.crossCheckRan, true);
  assert.ok(report.skippedFiles.some((s) => s.reason === 'skipped-directory'));
  assert.ok(report.skippedFiles.some((s) => s.reason === 'lockfile'));
  assert.equal(report.findings.some((f) => f.path.toLowerCase().includes('node_modules')), false);
});

test('check examples/bad is a specification failure, not a crash', () => {
  const report = runCheck(join(examplesDir, 'bad'));
  assert.equal(report.ok, false);
  assert.equal(report.exitCode, 1);
  const ids = new Set(report.findings.map((f) => f.id));
  for (const id of [
    'empty-domain',
    'invalid-relationship',
    'missing-version',
    'duplicate-seller-id',
    'invalid-seller-type',
    'seller-type-mismatch',
  ]) {
    assert.equal(ids.has(id), true, 'missing ' + id);
  }
});

test('check examples/corrupt reports parse errors', () => {
  const report = runCheck(join(examplesDir, 'corrupt'));
  assert.equal(report.ok, false);
  assert.equal(report.exitCode, 1);
  assert.ok(report.parseErrors >= 1);
  assert.ok(report.findings.some((f) => f.id === 'parse-error'));
});

test('check examples/skip scans zero target files and exits 0', () => {
  const report = runCheck(join(examplesDir, 'skip'));
  assert.equal(report.ok, true);
  assert.equal(report.exitCode, 0);
  assert.equal(report.scanned, 0);
  assert.ok(report.skippedFiles.some((s) => s.reason === 'lockfile' || s.reason === 'skipped-directory'));
});

test('check examples/warning is exit 0 because warnings do not fail the check', () => {
  const report = runCheck(join(examplesDir, 'warning'));
  assert.equal(report.ok, true, JSON.stringify(report.findings, null, 2));
  assert.equal(report.exitCode, 0);
  const ids = new Set(report.findings.map((f) => f.id));
  assert.equal(ids.has('missing-cert-authority'), true);
  assert.equal(ids.has('dual-relationship'), true);
  assert.equal(ids.has('unknown-variable'), true);
  assert.equal(ids.has('seller-not-found'), true);
  assert.equal(report.crossCheckRan, true);
  assert.equal(report.findings.some((f) => f.severity === 'error'), false);
});

test('check of an empty directory is scanned=0 and does not write files', () => {
  const dir = makeTemp('adstxtguard-test-empty-');
  temps.push(dir);
  const report = runCheck(dir);
  assert.equal(report.ok, true);
  assert.equal(report.exitCode, 0);
  assert.equal(report.scanned, 0);
  assert.equal(report.crossCheckRan, false);
});

test('check does not rewrite target files', () => {
  const dir = makeTemp('adstxtguard-test-nowrite-');
  temps.push(dir);
  const ads = join(dir, 'ads.txt');
  const original = 'google.com, pub-1, DIRECT, f08c47fec0942fa0\n';
  writeFileSync(ads, original, 'utf8');
  const report = runCheck(dir);
  assert.equal(report.ok, true);
  assert.equal(readFileSync(ads, 'utf8'), original);
});

test('missing path and non-directory path are usage errors', () => {
  const missing = runCheck(join(examplesDir, 'definitely-not-here'));
  assert.equal(missing.exitCode, 2);
  assert.match(String(missing.error), /does not exist/);
  const file = join(examplesDir, 'good', 'ads.txt');
  const notDir = runCheck(file);
  assert.equal(notDir.exitCode, 2);
  assert.match(String(notDir.error), /not a directory/);
});
