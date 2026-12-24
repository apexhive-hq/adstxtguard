/**
 * Decode a buffer as UTF-8. A leading BOM is stripped.
 * Invalid UTF-8 is a hard error (the file is not silently skipped).
 *
 * @param {Buffer} buf
 * @returns {string}
 */
export function decodeUtf8(buf) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = decoder.decode(buf);
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return text;
}

/**
 * @param {Buffer} buf
 * @returns {boolean}
 */
export function hasNulByte(buf) {
  return buf.includes(0);
}
