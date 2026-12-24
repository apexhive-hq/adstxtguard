import { existsSync, lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { EXIT_FAIL, EXIT_OK, EXIT_USAGE, FINDING_PARSE, FINDING_TOO_LARGE, MAX_FILE_BYTES } from './constants.js';
import { crossCheck } from './cross.js';
import { parseAdsDocument } from './parse-ads.js';
import { parseSellersDocument } from './parse-sellers.js';
import { listScanTargets } from './scan.js';
import { decodeUtf8, hasNulByte } from './utf8.js';

/**
 * @typedef {object} Finding
 * @property {'error' | 'warning'} severity
 * @property {string} id
 * @property {string} path
 * @property {string} location
 * @property {string} value
 * @property {string} message
 * @property {'inventory' | 'sellers' | 'cross' | 'file'} source
 */

/**
 * @typedef {object} CheckReport
 * @property {string} dir
 * @property {boolean} ok
 * @property {number} exitCode
 * @property {number} scanned
 * @property {number} skipped
 * @property {number} parseErrors
 * @property {{ path: string, reason: string }[]} skippedFiles
 * @property {Finding[]} findings
 * @property {boolean} crossCheckRan
 * @property {string} [error]
 */

/**
 * @param {string} dir
 * @returns {{ ok: true, dir: string } | { ok: false, error: string }}
 */
export function resolveTargetDir(dir) {
  if (!dir || !String(dir).trim()) {
    return { ok: false, error: 'missing directory path' };
  }
  const resolved = isAbsolute(dir) ? dir : resolve(process.cwd(), dir);
  if (!existsSync(resolved)) {
    return { ok: false, error: `path does not exist: ${dir}` };
  }
  let stat;
  try {
    stat = lstatSync(resolved);
  } catch {
    return { ok: false, error: `path is not a directory: ${dir}` };
  }
  if (stat.isSymbolicLink()) {
    try {
      const target = realpathSync(resolved);
      if (!statSync(target).isDirectory()) {
        return { ok: false, error: `path is not a directory: ${dir}` };
      }
    } catch {
      return { ok: false, error: `path is not a directory: ${dir}` };
    }
  } else if (!stat.isDirectory()) {
    return { ok: false, error: `path is not a directory: ${dir}` };
  }
  return { ok: true, dir: resolved };
}

/**
 * @param {string} dir
 * @returns {CheckReport}
 */
export function runCheck(dir) {
  const resolved = resolveTargetDir(dir);
  if (!resolved.ok) {
    return {
      dir,
      ok: false,
      exitCode: EXIT_USAGE,
      scanned: 0,
      skipped: 0,
      parseErrors: 0,
      skippedFiles: [],
      findings: [],
      crossCheckRan: false,
      error: resolved.error,
    };
  }

  const { files, skipped } = listScanTargets(resolved.dir);
  /** @type {Finding[]} */
  const findings = [];
  /** @type {import('./parse-ads.js').AdsRecord[]} */
  const inventory = [];
  /** @type {import('./parse-sellers.js').SellerRecord[]} */
  const sellers = [];
  let parseErrorCount = 0;
  let inventoryFiles = 0;
  let sellersFilesOk = 0;

  for (const file of files) {
    let stat;
    try {
      stat = statSync(file.absPath);
    } catch (err) {
      parseErrorCount += 1;
      findings.push(fileFinding(file.relPath, FINDING_PARSE, `cannot read file: ${err.message}`));
      continue;
    }
    if (stat.size > MAX_FILE_BYTES) {
      parseErrorCount += 1;
      findings.push(
        fileFinding(
          file.relPath,
          FINDING_TOO_LARGE,
          `file exceeds ${MAX_FILE_BYTES} bytes and was not scanned`,
        ),
      );
      continue;
    }
    let buf;
    try {
      buf = readFileSync(file.absPath);
    } catch (err) {
      parseErrorCount += 1;
      findings.push(fileFinding(file.relPath, FINDING_PARSE, `cannot read file: ${err.message}`));
      continue;
    }
    if (hasNulByte(buf)) {
      parseErrorCount += 1;
      findings.push(fileFinding(file.relPath, FINDING_PARSE, 'file contains NUL bytes and is not valid text'));
      continue;
    }
    let text;
    try {
      text = decodeUtf8(buf);
    } catch (err) {
      parseErrorCount += 1;
      findings.push(fileFinding(file.relPath, FINDING_PARSE, `file is not valid UTF-8: ${err.message}`));
      continue;
    }

    if (file.kind === 'sellers.json') {
      const parsed = parseSellersDocument(text, file.relPath);
      findings.push(...parsed.findings);
      if (parsed.findings.some((f) => f.id === FINDING_PARSE && f.severity === 'error')) {
        parseErrorCount += 1;
      } else {
        sellersFilesOk += 1;
        sellers.push(...parsed.sellers);
      }
      continue;
    }

    inventoryFiles += 1;
    const parsed = parseAdsDocument(text, file.relPath, file.kind);
    findings.push(...parsed.findings);
    inventory.push(...parsed.records);
  }

  const shouldCross = inventoryFiles > 0 && sellersFilesOk > 0;
  if (shouldCross) {
    findings.push(...crossCheck(inventory, sellers));
  }

  const errors = findings.filter((f) => f.severity === 'error').length;
  const ok = errors === 0;
  return {
    dir: resolved.dir,
    ok,
    exitCode: ok ? EXIT_OK : EXIT_FAIL,
    scanned: files.length,
    skipped: skipped.length,
    parseErrors: parseErrorCount,
    skippedFiles: skipped,
    findings,
    crossCheckRan: shouldCross,
  };
}

/**
 * @param {string} path
 * @param {string} id
 * @param {string} message
 * @returns {Finding}
 */
function fileFinding(path, id, message) {
  return {
    severity: 'error',
    id,
    path,
    location: '(file)',
    value: '',
    message,
    source: 'file',
  };
}
