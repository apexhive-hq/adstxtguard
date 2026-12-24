import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isValidDomain } from '../src/domain.js';
import { parseAdsDocument } from '../src/parse-ads.js';
import { parseSellersDocument } from '../src/parse-sellers.js';

test('isValidDomain accepts basic hostnames and rejects URLs, paths, and IPs', () => {
  assert.equal(isValidDomain('google.com'), true);
  assert.equal(isValidDomain('csync.adsrvr.org'), true);
  assert.equal(isValidDomain('example.com'), true);
  assert.equal(isValidDomain('http://google.com'), false);
  assert.equal(isValidDomain('google.com/path'), false);
  assert.equal(isValidDomain('google.com:443'), false);
  assert.equal(isValidDomain('127.0.0.1'), false);
  assert.equal(isValidDomain('localhost'), false);
  assert.equal(isValidDomain(''), false);
  assert.equal(isValidDomain('not a domain!'), false);
});

test('parseAdsDocument accepts a valid record and known variables', () => {
  const text = [
    '# comment',
    'OWNERDOMAIN=example.com',
    'CONTACT=adops@example.com',
    'google.com, pub-1, DIRECT, f08c47fec0942fa0',
    '',
    'appnexus.com, 1234, RESELLER, 0675c17ef295ee36',
  ].join('\n');
  const parsed = parseAdsDocument(text, 'ads.txt', 'ads.txt');
  assert.equal(parsed.records.length, 2);
  assert.equal(parsed.records[0].relationship, 'DIRECT');
  assert.equal(parsed.findings.filter((f) => f.severity === 'error').length, 0);
});

test('parseAdsDocument reports syntax errors and warnings', () => {
  const text = [
    ', empty, DIRECT',
    'google.com, , DIRECT',
    'google.com, 1, AGENCY',
    'google.com, 2, DIRECT, cert, extra',
    'google.com, 3, direct',
    'google.com, same, DIRECT',
    'google.com, same, RESELLER, abc',
    'OWNERDOMAIN=',
    'CUSTOMFLAG=1',
  ].join('\n');
  const parsed = parseAdsDocument(text, 'ads.txt', 'ads.txt');
  const ids = parsed.findings.map((f) => f.id);
  assert.ok(ids.includes('empty-domain'));
  assert.ok(ids.includes('empty-account-id'));
  assert.ok(ids.includes('invalid-relationship'));
  assert.ok(ids.includes('too-many-fields'));
  assert.ok(ids.includes('noncanonical-relationship'));
  assert.ok(ids.includes('missing-cert-authority'));
  assert.ok(ids.includes('dual-relationship'));
  assert.ok(ids.includes('invalid-variable'));
  assert.ok(ids.includes('unknown-variable'));
});

test('parseSellersDocument requires version and unique seller_id values', () => {
  const ok = parseSellersDocument(
    JSON.stringify({
      version: '1.0',
      sellers: [{ seller_id: 'pub-1', seller_type: 'PUBLISHER', domain: 'example.com' }],
    }),
    'sellers.json',
  );
  assert.equal(ok.ok, true);
  assert.equal(ok.sellers.length, 1);

  const bad = parseSellersDocument(
    JSON.stringify({
      sellers: [
        { seller_id: 'dup', seller_type: 'PUBLISHER', domain: 'a.example' },
        { seller_id: 'dup', seller_type: 'BOTH', domain: 'b.example' },
        { seller_id: 'x', seller_type: 'UNKNOWN' },
      ],
    }),
    'sellers.json',
  );
  const ids = bad.findings.map((f) => f.id);
  assert.ok(ids.includes('missing-version'));
  assert.ok(ids.includes('duplicate-seller-id'));
  assert.ok(ids.includes('invalid-seller-type'));
  assert.equal(bad.ok, false);
});

test('parseSellersDocument treats invalid JSON as a parse error', () => {
  const parsed = parseSellersDocument('{ this is not json', 'sellers.json');
  assert.equal(parsed.ok, false);
  assert.equal(parsed.findings[0].id, 'parse-error');
});
