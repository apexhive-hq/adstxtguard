import {
  DOMAIN_VARIABLES,
  FINDING_DUAL_RELATIONSHIP,
  FINDING_EMPTY_ACCOUNT,
  FINDING_EMPTY_DOMAIN,
  FINDING_INVALID_DOMAIN,
  FINDING_INVALID_RELATIONSHIP,
  FINDING_INVALID_VARIABLE,
  FINDING_MISSING_CERT,
  FINDING_NONCANONICAL_RELATIONSHIP,
  FINDING_TOO_FEW_FIELDS,
  FINDING_TOO_MANY_FIELDS,
  FINDING_UNKNOWN_VARIABLE,
  KNOWN_VARIABLES,
} from './constants.js';
import { isValidDomain, normalizeDomain } from './domain.js';

/**
 * @typedef {object} AdsRecord
 * @property {string} path
 * @property {string} location
 * @property {number} line
 * @property {string} domain
 * @property {string} accountId
 * @property {'DIRECT' | 'RESELLER'} relationship
 * @property {string} [certAuthorityId]
 * @property {'ads.txt' | 'app-ads.txt'} kind
 */

/**
 * @typedef {object} AdsParseResult
 * @property {AdsRecord[]} records
 * @property {import('./check.js').Finding[]} findings
 */

/**
 * Strip one pair of wrapping ASCII quotes if both ends match.
 * @param {string} value
 * @returns {string}
 */
function unquote(value) {
  if (value.length >= 2) {
    const start = value[0];
    const end = value[value.length - 1];
    if ((start === '"' && end === '"') || (start === "'" && end === "'")) {
      return value.slice(1, -1).trim();
    }
  }
  return value;
}

/**
 * @param {string} path
 * @param {string} id
 * @param {'error' | 'warning'} severity
 * @param {string} location
 * @param {string} message
 * @param {string} [value]
 * @returns {import('./check.js').Finding}
 */
function finding(path, id, severity, location, message, value = '') {
  return {
    severity,
    id,
    path,
    location,
    value,
    message,
    source: 'inventory',
  };
}

/**
 * Parse an ads.txt or app-ads.txt document. The file is line-oriented:
 * individual bad rows are specification findings, not a whole-file parse
 * failure. Whole-file UTF-8 / NUL / size failures are handled by check.js.
 *
 * @param {string} text
 * @param {string} path
 * @param {'ads.txt' | 'app-ads.txt'} kind
 * @returns {AdsParseResult}
 */
export function parseAdsDocument(text, path, kind) {
  /** @type {AdsRecord[]} */
  const records = [];
  /** @type {import('./check.js').Finding[]} */
  const findings = [];
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = i + 1;
    const location = `line ${line}`;
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('#')) continue;

    if (/^[A-Za-z][A-Za-z0-9_]*\s*=/.test(trimmed)) {
      parseVariable(trimmed, path, location, findings);
      continue;
    }

    const fields = trimmed.split(',').map((part) => unquote(part.trim()));
    if (fields.length < 3) {
      findings.push(
        finding(
          path,
          FINDING_TOO_FEW_FIELDS,
          'error',
          location,
          'data record must have at least three comma-separated fields (domain, account ID, DIRECT|RESELLER)',
          trimmed,
        ),
      );
      continue;
    }
    if (fields.length > 4) {
      findings.push(
        finding(
          path,
          FINDING_TOO_MANY_FIELDS,
          'error',
          location,
          'data record has more than four fields',
          trimmed,
        ),
      );
      continue;
    }

    const domain = fields[0];
    const accountId = fields[1];
    const relationshipRaw = fields[2];
    const certRaw = fields.length === 4 ? fields[3] : '';

    if (!domain) {
      findings.push(
        finding(path, FINDING_EMPTY_DOMAIN, 'error', location, 'exchange domain is empty'),
      );
    } else if (!isValidDomain(domain)) {
      findings.push(
        finding(
          path,
          FINDING_INVALID_DOMAIN,
          'error',
          location,
          'exchange domain is not a basic hostname (no URL, path, port, or IP literal)',
          domain,
        ),
      );
    }

    if (!accountId) {
      findings.push(
        finding(path, FINDING_EMPTY_ACCOUNT, 'error', location, 'publisher account ID is empty'),
      );
    }

    const relationship = relationshipRaw.toUpperCase();
    if (relationship !== 'DIRECT' && relationship !== 'RESELLER') {
      findings.push(
        finding(
          path,
          FINDING_INVALID_RELATIONSHIP,
          'error',
          location,
          'relationship must be DIRECT or RESELLER',
          relationshipRaw,
        ),
      );
      continue;
    }
    if (relationshipRaw !== relationship) {
      findings.push(
        finding(
          path,
          FINDING_NONCANONICAL_RELATIONSHIP,
          'warning',
          location,
          'relationship is accepted case-insensitively but is not the canonical uppercase token',
          relationshipRaw,
        ),
      );
    }

    if (!certRaw) {
      findings.push(
        finding(
          path,
          FINDING_MISSING_CERT,
          'warning',
          location,
          'optional certification authority ID is missing',
        ),
      );
    }

    if (domain && accountId) {
      records.push({
        path,
        location,
        line,
        domain,
        accountId,
        relationship,
        ...(certRaw ? { certAuthorityId: certRaw } : {}),
        kind,
      });
    }
  }

  findings.push(...dualRelationshipFindings(records, path));
  return { records, findings };
}

/**
 * @param {string} trimmed
 * @param {string} path
 * @param {string} location
 * @param {import('./check.js').Finding[]} findings
 */
function parseVariable(trimmed, path, location, findings) {
  const eq = trimmed.indexOf('=');
  const name = trimmed.slice(0, eq).trim();
  const value = trimmed.slice(eq + 1).trim();
  const canonical = name.toUpperCase();

  if (!value) {
    findings.push(
      finding(
        path,
        FINDING_INVALID_VARIABLE,
        'error',
        location,
        'variable record has an empty value',
        name,
      ),
    );
    return;
  }

  if (!KNOWN_VARIABLES.includes(canonical)) {
    findings.push(
      finding(
        path,
        FINDING_UNKNOWN_VARIABLE,
        'warning',
        location,
        'variable name is not in the IAB ads.txt / app-ads.txt set recognized by this tool; it is not treated as a data record',
        name,
      ),
    );
    return;
  }

  if (DOMAIN_VARIABLES.includes(canonical) && !isValidDomain(value)) {
    findings.push(
      finding(
        path,
        FINDING_INVALID_VARIABLE,
        'error',
        location,
        `${canonical} must be a basic hostname`,
        value,
      ),
    );
  }
}

/**
 * Same advertising-system domain (case-insensitive) and account ID listed as
 * both DIRECT and RESELLER in the same file is a warning, not an error.
 *
 * @param {AdsRecord[]} records
 * @param {string} path
 * @returns {import('./check.js').Finding[]}
 */
function dualRelationshipFindings(records, path) {
  /** @type {Map<string, { relationships: Set<string>, location: string, value: string }>} */
  const groups = new Map();
  for (const rec of records) {
    const key = `${normalizeDomain(rec.domain)}\0${rec.accountId}`;
    let group = groups.get(key);
    if (!group) {
      group = { relationships: new Set(), location: rec.location, value: `${rec.domain}, ${rec.accountId}` };
      groups.set(key, group);
    }
    group.relationships.add(rec.relationship);
  }
  /** @type {import('./check.js').Finding[]} */
  const out = [];
  for (const group of groups.values()) {
    if (group.relationships.has('DIRECT') && group.relationships.has('RESELLER')) {
      out.push(
        finding(
          path,
          FINDING_DUAL_RELATIONSHIP,
          'warning',
          group.location,
          'the same account is listed as both DIRECT and RESELLER',
          group.value,
        ),
      );
    }
  }
  return out;
}
