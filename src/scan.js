import { lstatSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import {
  SKIP_DIR_SEGMENTS,
  SKIP_FILE_NAMES,
  SKIP_FILE_SUFFIXES,
  SKIP_LOCKFILE_NAMES,
  TARGET_ADS,
  TARGET_APP_ADS,
  TARGET_SELLERS,
} from './constants.js';

/**
 * @typedef {object} ScannedFile
 * @property {string} absPath
 * @property {string} relPath
 * @property {'ads.txt' | 'app-ads.txt' | 'sellers.json'} kind
 */

/**
 * @typedef {object} SkippedFile
 * @property {string} path
 * @property {string} reason
 */

/**
 * @param {string} root
 * @returns {{ files: ScannedFile[], skipped: SkippedFile[] }}
 */
export function listScanTargets(root) {
  /** @type {ScannedFile[]} */
  const files = [];
  /** @type {SkippedFile[]} */
  const skipped = [];
  walkDir(root, root, files, skipped);
  files.sort((a, b) => a.relPath.localeCompare(b.relPath));
  return { files, skipped };
}

/**
 * @param {string} name
 * @returns {'ads.txt' | 'app-ads.txt' | 'sellers.json' | null}
 */
export function classifyScanKind(name) {
  const lower = name.toLowerCase();
  if (lower === TARGET_ADS) return 'ads.txt';
  if (lower === TARGET_APP_ADS) return 'app-ads.txt';
  if (lower === TARGET_SELLERS) return 'sellers.json';
  return null;
}

/**
 * @param {string} name
 * @returns {string | null}
 */
export function skipReasonForName(name) {
  const lower = name.toLowerCase();
  if (SKIP_FILE_NAMES.includes(lower)) return 'system-file';
  if (SKIP_LOCKFILE_NAMES.includes(lower)) return 'lockfile';
  for (const suffix of SKIP_FILE_SUFFIXES) {
    if (lower.endsWith(suffix)) return 'archive';
  }
  return null;
}

/**
 * @param {string} relPath
 * @returns {boolean}
 */
export function hasSkippedDirSegment(relPath) {
  const parts = relPath.split(/[\\/]/).filter(Boolean);
  const skipped = new Set(SKIP_DIR_SEGMENTS);
  return parts.some((part) => skipped.has(part.toLowerCase()));
}

/**
 * @param {string} root
 * @param {string} dir
 * @param {ScannedFile[]} files
 * @param {SkippedFile[]} skipped
 */
function walkDir(root, dir, files, skipped) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    skipped.push({ path: relOf(root, dir), reason: 'unreadable-directory' });
    return;
  }
  for (const entry of entries) {
    const abs = join(dir, entry.name);
    const rel = relOf(root, abs);
    let stat;
    try {
      stat = lstatSync(abs);
    } catch {
      skipped.push({ path: rel, reason: 'unreadable' });
      continue;
    }
    if (stat.isSymbolicLink()) {
      skipped.push({ path: rel, reason: 'symlink' });
      continue;
    }
    if (stat.isDirectory()) {
      if (hasSkippedDirSegment(rel)) {
        skipped.push({ path: rel, reason: 'skipped-directory' });
        continue;
      }
      walkDir(root, abs, files, skipped);
      continue;
    }
    if (!stat.isFile()) {
      skipped.push({ path: rel, reason: 'not-a-file' });
      continue;
    }
    const namedSkip = skipReasonForName(entry.name);
    if (namedSkip) {
      skipped.push({ path: rel, reason: namedSkip });
      continue;
    }
    const kind = classifyScanKind(entry.name);
    if (!kind) continue;
    files.push({ absPath: abs, relPath: rel, kind });
  }
}

/**
 * @param {string} root
 * @param {string} abs
 * @returns {string}
 */
function relOf(root, abs) {
  const rel = relative(root, abs);
  return rel.split(sep).join('/');
}
