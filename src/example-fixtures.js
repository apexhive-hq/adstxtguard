import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  FINDING_DUPLICATE_SELLER_ID,
  FINDING_EMPTY_DOMAIN,
  FINDING_INVALID_RELATIONSHIP,
  FINDING_INVALID_SELLER_TYPE,
  FINDING_MISSING_VERSION,
  FINDING_SELLER_TYPE_MISMATCH,
} from './constants.js';

export const EXPECTED_BAD_IDS = [
  FINDING_EMPTY_DOMAIN,
  FINDING_INVALID_RELATIONSHIP,
  FINDING_MISSING_VERSION,
  FINDING_DUPLICATE_SELLER_ID,
  FINDING_INVALID_SELLER_TYPE,
  FINDING_SELLER_TYPE_MISMATCH,
];

export const GOOD_ADS = `# Authorized digital sellers for example.com
OWNERDOMAIN=example.com
MANAGERDOMAIN=example.com
CONTACT=adops@example.com
INVENTORYPARTNERDOMAIN=partner.example.com
google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
appnexus.com, 1234, RESELLER, 0675c17ef295ee36
`;

export const GOOD_APP_ADS = `# Authorized app sellers for example.com
OWNERDOMAIN=example.com
CONTACT=adops@example.com
google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
`;

export const GOOD_SELLERS = `{
  "contact_email": "ssp@exchange.example",
  "contact_address": "1 Exchange Way",
  "version": "1.0",
  "sellers": [
    {
      "seller_id": "pub-0000000000000000",
      "seller_type": "PUBLISHER",
      "name": "Example Publisher",
      "domain": "example.com"
    },
    {
      "seller_id": "1234",
      "seller_type": "INTERMEDIARY",
      "name": "Example Reseller",
      "domain": "reseller.example"
    }
  ]
}
`;

export const BAD_ADS = `# Intentionally invalid inventory records
, missing-domain, DIRECT
google.com, , DIRECT, f08c47fec0942fa0
not a domain!, 999, DIRECT
http://google.com, 1000, DIRECT
google.com, 2000, AGENCY
google.com, 3000, DIRECT, f08c47fec0942fa0, extra
google.com, mismatch-direct, DIRECT, f08c47fec0942fa0
OWNERDOMAIN=
OWNERDOMAIN=http://not-a-host
CONTACT=adops@example.com
`;

export const BAD_SELLERS = `{
  "sellers": [
    { "seller_id": "dup", "seller_type": "PUBLISHER", "domain": "a.example" },
    { "seller_id": "dup", "seller_type": "PUBLISHER", "domain": "b.example" },
    { "seller_id": "x", "seller_type": "UNKNOWN" },
    { "seller_id": "", "seller_type": "PUBLISHER" },
    { "seller_type": "PUBLISHER" },
    { "seller_id": "bad-domain", "seller_type": "PUBLISHER", "domain": "http://not-a-host" },
    { "seller_id": "mismatch-direct", "seller_type": "INTERMEDIARY", "domain": "example.com" }
  ]
}
`;

export const WARNING_ADS = `# Warnings only: missing cert, dual relationship, unknown variable
OWNERDOMAIN=example.com
CONTACT=adops@example.com
CUSTOMFLAG=ok
google.com, pub-warning, DIRECT
google.com, pub-warning, RESELLER, f08c47fec0942fa0
appnexus.com, missing-seller, DIRECT, f08c47fec0942fa0
`;

export const WARNING_SELLERS = `{
  "version": "1.0",
  "sellers": [
    { "seller_id": "pub-warning", "seller_type": "BOTH", "domain": "example.com" }
  ]
}
`;

export const CORRUPT_SELLERS = `{ this is not json\n`;

/**
 * Write the bundled good / bad example trees under dest.
 * Used by --demo when examples/ is absent from a packed install.
 *
 * @param {string} dest
 */
export function writeExampleTree(dest) {
  const good = join(dest, 'good');
  const bad = join(dest, 'bad');
  mkdirSync(join(good, 'node_modules', 'fake'), { recursive: true });
  mkdirSync(bad, { recursive: true });

  writeFileSync(
    join(good, 'README.md'),
    'Good fixtures: valid ads.txt, app-ads.txt, and sellers.json with consistent local cross-check. The ads.txt under node_modules and the lockfile must be skipped.\n',
    'utf8',
  );
  writeFileSync(join(good, 'ads.txt'), GOOD_ADS, 'utf8');
  writeFileSync(join(good, 'app-ads.txt'), GOOD_APP_ADS, 'utf8');
  writeFileSync(join(good, 'sellers.json'), GOOD_SELLERS, 'utf8');
  writeFileSync(join(good, 'pnpm-lock.yaml'), 'lockfile: ignored\n', 'utf8');
  writeFileSync(
    join(good, 'node_modules', 'fake', 'ads.txt'),
    'evil.com, should-not-scan, AGENCY\n',
    'utf8',
  );

  writeFileSync(
    join(bad, 'README.md'),
    'Bad fixtures: empty and invalid domains, invalid relationship, sellers.json missing version, duplicate seller_id, invalid seller_type, and a DIRECT vs INTERMEDIARY cross-check mismatch.\n',
    'utf8',
  );
  writeFileSync(join(bad, 'ads.txt'), BAD_ADS, 'utf8');
  writeFileSync(join(bad, 'sellers.json'), BAD_SELLERS, 'utf8');
}
