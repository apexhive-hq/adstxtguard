import { FINDING_SELLER_NOT_FOUND, FINDING_SELLER_TYPE_MISMATCH } from './constants.js';

/**
 * @param {'DIRECT' | 'RESELLER'} relationship
 * @param {'PUBLISHER' | 'INTERMEDIARY' | 'BOTH'} sellerType
 * @returns {boolean}
 */
export function relationshipMatchesSellerType(relationship, sellerType) {
  if (sellerType === 'BOTH') return true;
  if (relationship === 'DIRECT') return sellerType === 'PUBLISHER';
  return sellerType === 'INTERMEDIARY';
}

/**
 * @param {import('./parse-sellers.js').SellerRecord[]} sellers
 * @returns {Map<string, import('./parse-sellers.js').SellerRecord[]>}
 */
export function indexSellers(sellers) {
  /** @type {Map<string, import('./parse-sellers.js').SellerRecord[]>} */
  const map = new Map();
  for (const seller of sellers) {
    const list = map.get(seller.sellerId) || [];
    list.push(seller);
    map.set(seller.sellerId, list);
  }
  return map;
}

/**
 * Cross-check inventory records against local sellers.json entries.
 * Never fetches https://{exchange}/sellers.json. A missing account ID is a
 * warning (the local file may belong to a different advertising system).
 * An incompatible seller_type is an error.
 *
 * @param {import('./parse-ads.js').AdsRecord[]} records
 * @param {import('./parse-sellers.js').SellerRecord[]} sellers
 * @returns {import('./check.js').Finding[]}
 */
export function crossCheck(records, sellers) {
  if (records.length === 0 || sellers.length === 0) return [];
  const index = indexSellers(sellers);
  /** @type {import('./check.js').Finding[]} */
  const findings = [];

  for (const rec of records) {
    const matches = index.get(rec.accountId) || [];
    if (matches.length === 0) {
      findings.push({
        severity: 'warning',
        id: FINDING_SELLER_NOT_FOUND,
        path: rec.path,
        location: rec.location,
        value: rec.accountId,
        message:
          'account ID was not found in any local sellers.json; adstxtguard never fetches a remote sellers.json',
        source: 'cross',
      });
      continue;
    }
    for (const seller of matches) {
      if (!relationshipMatchesSellerType(rec.relationship, seller.sellerType)) {
        findings.push({
          severity: 'error',
          id: FINDING_SELLER_TYPE_MISMATCH,
          path: rec.path,
          location: rec.location,
          value: `${rec.accountId} ${rec.relationship} vs ${seller.sellerType} in ${seller.path}`,
          message:
            `inventory relationship ${rec.relationship} is not consistent with local seller_type ${seller.sellerType}`,
          source: 'cross',
        });
      }
    }
  }
  return findings;
}
