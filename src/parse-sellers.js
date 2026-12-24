import {
  FINDING_DUPLICATE_SELLER_ID,
  FINDING_EMPTY_SELLER_ID,
  FINDING_INVALID_CONFIDENTIAL,
  FINDING_INVALID_SELLER,
  FINDING_INVALID_SELLER_DOMAIN,
  FINDING_INVALID_SELLER_TYPE,
  FINDING_INVALID_SELLERS,
  FINDING_INVALID_VERSION,
  FINDING_MISSING_SELLER_ID,
  FINDING_MISSING_SELLER_TYPE,
  FINDING_MISSING_SELLERS,
  FINDING_MISSING_VERSION,
  FINDING_PARSE,
  FINDING_UNKNOWN_VERSION,
  SELLERS_JSON_VERSION,
  SELLER_TYPES,
} from './constants.js';
import { isValidDomain } from './domain.js';

/**
 * @typedef {object} SellerRecord
 * @property {string} path
 * @property {string} location
 * @property {string} sellerId
 * @property {'PUBLISHER' | 'INTERMEDIARY' | 'BOTH'} sellerType
 * @property {string} [domain]
 */

/**
 * @typedef {object} SellersParseResult
 * @property {boolean} ok
 * @property {SellerRecord[]} sellers
 * @property {import('./check.js').Finding[]} findings
 */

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
    source: 'sellers',
  };
}

/**
 * Parse a sellers.json document. The body must be a JSON object (strict
 * JSON.parse; comments and trailing commas are parse errors).
 *
 * @param {string} text
 * @param {string} path
 * @returns {SellersParseResult}
 */
export function parseSellersDocument(text, path) {
  /** @type {import('./check.js').Finding[]} */
  const findings = [];
  /** @type {unknown} */
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    return {
      ok: false,
      sellers: [],
      findings: [
        finding(path, FINDING_PARSE, 'error', '(file)', `cannot parse sellers.json: ${err.message}`),
      ],
    };
  }

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return {
      ok: false,
      sellers: [],
      findings: [
        finding(path, FINDING_PARSE, 'error', '(file)', 'sellers.json root must be a JSON object'),
      ],
    };
  }

  const root = /** @type {Record<string, unknown>} */ (data);
  if (!Object.prototype.hasOwnProperty.call(root, 'version')) {
    findings.push(finding(path, FINDING_MISSING_VERSION, 'error', 'version', 'missing required version field'));
  } else if (typeof root.version !== 'string' || !root.version.trim()) {
    findings.push(
      finding(
        path,
        FINDING_INVALID_VERSION,
        'error',
        'version',
        'version must be a non-empty string',
        root.version == null ? '' : String(root.version),
      ),
    );
  } else if (root.version.trim() !== SELLERS_JSON_VERSION) {
    findings.push(
      finding(
        path,
        FINDING_UNKNOWN_VERSION,
        'warning',
        'version',
        `version is not the IAB sellers.json "${SELLERS_JSON_VERSION}" string recognized by this tool`,
        root.version,
      ),
    );
  }

  if (!Object.prototype.hasOwnProperty.call(root, 'sellers')) {
    findings.push(finding(path, FINDING_MISSING_SELLERS, 'error', 'sellers', 'missing required sellers array'));
    return { ok: false, sellers: [], findings };
  }
  if (!Array.isArray(root.sellers)) {
    findings.push(finding(path, FINDING_INVALID_SELLERS, 'error', 'sellers', 'sellers must be an array'));
    return { ok: false, sellers: [], findings };
  }

  /** @type {SellerRecord[]} */
  const sellers = [];
  /** @type {Map<string, string>} */
  const seen = new Map();

  root.sellers.forEach((item, index) => {
    const location = `sellers[${index}]`;
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      findings.push(finding(path, FINDING_INVALID_SELLER, 'error', location, 'seller entry must be a JSON object'));
      return;
    }
    const seller = /** @type {Record<string, unknown>} */ (item);
    if (!Object.prototype.hasOwnProperty.call(seller, 'seller_id')) {
      findings.push(finding(path, FINDING_MISSING_SELLER_ID, 'error', `${location}.seller_id`, 'missing seller_id'));
      return;
    }
    if (typeof seller.seller_id !== 'string' || !seller.seller_id.trim()) {
      findings.push(
        finding(
          path,
          typeof seller.seller_id === 'string' ? FINDING_EMPTY_SELLER_ID : FINDING_MISSING_SELLER_ID,
          'error',
          `${location}.seller_id`,
          'seller_id must be a non-empty string',
          seller.seller_id == null ? '' : String(seller.seller_id),
        ),
      );
      return;
    }
    const sellerId = seller.seller_id;

    if (!Object.prototype.hasOwnProperty.call(seller, 'seller_type')) {
      findings.push(
        finding(path, FINDING_MISSING_SELLER_TYPE, 'error', `${location}.seller_type`, 'missing seller_type'),
      );
      return;
    }
    if (typeof seller.seller_type !== 'string' || !SELLER_TYPES.includes(seller.seller_type)) {
      findings.push(
        finding(
          path,
          FINDING_INVALID_SELLER_TYPE,
          'error',
          `${location}.seller_type`,
          'seller_type must be PUBLISHER, INTERMEDIARY, or BOTH',
          seller.seller_type == null ? '' : String(seller.seller_type),
        ),
      );
      return;
    }
    const sellerType = /** @type {'PUBLISHER' | 'INTERMEDIARY' | 'BOTH'} */ (seller.seller_type);

    /** @type {string | undefined} */
    let domain;
    if (Object.prototype.hasOwnProperty.call(seller, 'domain') && seller.domain !== undefined && seller.domain !== null) {
      if (typeof seller.domain !== 'string' || !isValidDomain(seller.domain)) {
        findings.push(
          finding(
            path,
            FINDING_INVALID_SELLER_DOMAIN,
            'error',
            `${location}.domain`,
            'domain, when present, must be a basic hostname (no URL, path, port, or IP literal)',
            seller.domain == null ? '' : String(seller.domain),
          ),
        );
      } else {
        domain = seller.domain.trim();
      }
    }

    if (Object.prototype.hasOwnProperty.call(seller, 'is_confidential') && seller.is_confidential !== undefined) {
      const flag = seller.is_confidential;
      if (flag !== 0 && flag !== 1) {
        findings.push(
          finding(
            path,
            FINDING_INVALID_CONFIDENTIAL,
            'error',
            `${location}.is_confidential`,
            'is_confidential, when present, must be 0 or 1',
            String(flag),
          ),
        );
      }
    }

    const previous = seen.get(sellerId);
    if (previous) {
      findings.push(
        finding(
          path,
          FINDING_DUPLICATE_SELLER_ID,
          'error',
          location,
          `seller_id is duplicated (also at ${previous})`,
          sellerId,
        ),
      );
      return;
    }
    seen.set(sellerId, location);
    sellers.push({ path, location, sellerId, sellerType, ...(domain ? { domain } : {}) });
  });

  const ok = !findings.some((f) => f.severity === 'error');
  return { ok, sellers, findings };
}
