/**
 * Basic hostname check for ads.txt / app-ads.txt exchange domains,
 * domain-valued variable records, and sellers.json `domain` fields.
 *
 * Rejects empty values, URLs, paths, ports, userinfo, spaces, brackets,
 * and IPv4 literals. Requires at least two LDH labels (for example
 * `example.com`). The final label must start with a letter. This is a
 * syntax check only: the tool never looks up DNS, never consults a public
 * suffix list, and never downloads a certification-authority registry.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidDomain(value) {
  if (typeof value !== 'string') return false;
  const s = value.trim();
  if (!s) return false;
  if (s.length > 253) return false;
  if (s.includes('://')) return false;
  if (/[\s/\\?#@:\[\]%]/.test(s)) return false;
  if (s.startsWith('.') || s.endsWith('.')) return false;
  const lower = s.toLowerCase();
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(lower)) return false;
  const labels = lower.split('.');
  if (labels.length < 2) return false;
  const ldh = /^(?:[a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/;
  if (!labels.every((lab) => ldh.test(lab))) return false;
  if (!/^[a-z]/.test(labels[labels.length - 1])) return false;
  return true;
}

/**
 * @param {string} value
 * @returns {string}
 */
export function normalizeDomain(value) {
  return String(value).trim().toLowerCase();
}
