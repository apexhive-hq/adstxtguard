import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXIT_FAIL, EXIT_OK } from './constants.js';
import { runCheck } from './check.js';
import { EXPECTED_BAD_IDS, writeExampleTree } from './example-fixtures.js';
import { formatHuman, formatJson } from './report.js';

/**
 * @param {string} startDir
 * @returns {string | null}
 */
function findExamplesDir(startDir) {
  const direct = join(startDir, 'examples');
  if (existsSync(join(direct, 'good')) && existsSync(join(direct, 'bad'))) {
    return direct;
  }
  return null;
}

/**
 * @param {import('./check.js').CheckReport} report
 * @param {string[]} requiredIds
 * @returns {string[]}
 */
function missingIds(report, requiredIds) {
  const have = new Set(report.findings.filter((f) => f.severity === 'error').map((f) => f.id));
  return requiredIds.filter((id) => !have.has(id));
}

/**
 * Public demo output must not print host absolute paths.
 * @param {import('./check.js').CheckReport} report
 * @param {string} label
 * @returns {import('./check.js').CheckReport}
 */
function publicReport(report, label) {
  const error = report.error ? String(report.error).split(report.dir).join(label) : report.error;
  return { ...report, dir: label, error };
}

/**
 * @param {boolean} asJson
 * @returns {Promise<number>}
 */
export async function runDemo(asJson) {
  const selfRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const bundled = findExamplesDir(selfRoot);
  /** @type {string | null} */
  let temp = null;
  /** @type {string} */
  let examplesDir;
  if (bundled) {
    examplesDir = bundled;
  } else {
    temp = mkdtempSync(join(tmpdir(), 'adstxtguard-demo-'));
    writeExampleTree(temp);
    examplesDir = temp;
  }

  try {
    const good = runCheck(join(examplesDir, 'good'));
    const bad = runCheck(join(examplesDir, 'bad'));
    const missing = missingIds(bad, EXPECTED_BAD_IDS);
    const skippedNodeModules = good.skippedFiles.some((s) => s.reason === 'skipped-directory');
    const skippedLockfile = good.skippedFiles.some((s) => s.reason === 'lockfile');
    const leakedSkipped = good.findings.some((f) => f.path.toLowerCase().includes('node_modules'));
    const goodOk =
      good.ok &&
      good.exitCode === EXIT_OK &&
      good.scanned > 0 &&
      good.crossCheckRan &&
      skippedNodeModules &&
      skippedLockfile &&
      !leakedSkipped;
    const badOk = !bad.ok && bad.exitCode === EXIT_FAIL && missing.length === 0;
    const demoOk = goodOk && badOk;

    const goodPub = publicReport(good, 'examples/good');
    const badPub = publicReport(bad, 'examples/bad');

    if (asJson) {
      const payload = {
        ok: demoOk,
        exitCode: demoOk ? EXIT_OK : EXIT_FAIL,
        good: goodPub,
        bad: badPub,
        expectedBadIds: EXPECTED_BAD_IDS,
        missingBadIds: missing,
        examplesSource: bundled ? 'bundled' : 'temp-fixtures',
      };
      process.stdout.write(formatJson(payload));
      return demoOk ? EXIT_OK : EXIT_FAIL;
    }

    const lines = [
      'adstxtguard --demo',
      '',
      '1) examples/good (expected: PASS; valid ads.txt, app-ads.txt, sellers.json; local cross-check consistent; node_modules and lockfile skipped)',
      formatHuman(goodPub).trimEnd(),
      '',
      '2) examples/bad (expected: FAIL; syntax errors, sellers.json schema errors, DIRECT vs INTERMEDIARY mismatch)',
      formatHuman(badPub).trimEnd(),
      '',
    ];
    if (!goodOk) {
      lines.push('Demo error: examples/good did not pass, or skip / cross-check expectations were not met.');
    }
    if (leakedSkipped) {
      lines.push('Demo error: a file under node_modules was scanned; skipped directories must not be inspected.');
    }
    if (!badOk) {
      if (missing.length > 0) {
        lines.push(`Demo error: examples/bad did not report expected findings: ${missing.join(', ')}`);
      } else if (bad.ok) {
        lines.push('Demo error: examples/bad passed, but it must fail.');
      }
    }
    if (demoOk) {
      lines.push(
        'Demo result: PASS (examples/good passed; examples/bad failed for specification errors).',
      );
    } else {
      lines.push('Demo result: FAIL');
    }
    process.stdout.write(`${lines.join('\n')}\n`);
    return demoOk ? EXIT_OK : EXIT_FAIL;
  } finally {
    if (temp) {
      rmSync(temp, { recursive: true, force: true });
    }
  }
}

export { EXPECTED_BAD_IDS };
