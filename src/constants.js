export const EXIT_OK = 0;
export const EXIT_FAIL = 1;
export const EXIT_USAGE = 2;

/** Maximum size of a target file that will be read (32 MiB). */
export const MAX_FILE_BYTES = 32 * 1024 * 1024;

/**
 * Directory path segments that are skipped during a scan.
 * Matching is case-insensitive and applies to any segment in the relative path.
 * @type {string[]}
 */
export const SKIP_DIR_SEGMENTS = [
  'node_modules',
  '.git',
  '.hg',
  '.svn',
  'dist',
  'build',
  'out',
  'coverage',
  'target',
  '.next',
  '.nuxt',
  '.output',
  '.tmp',
  '.cache',
  '.turbo',
  '.vercel',
  '.parcel-cache',
];

/**
 * File names treated as lockfiles and skipped (case-insensitive).
 * @type {string[]}
 */
export const SKIP_LOCKFILE_NAMES = [
  'package-lock.json',
  'npm-shrinkwrap.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lock',
  'bun.lockb',
  'cargo.lock',
  'composer.lock',
  'gemfile.lock',
  'poetry.lock',
  'pipfile.lock',
  'flake.lock',
];

/**
 * File suffixes skipped as pack or archive artifacts (case-insensitive).
 * @type {string[]}
 */
export const SKIP_FILE_SUFFIXES = ['.tgz', '.tar.gz', '.tar', '.zip'];

export const SKIP_FILE_NAMES = ['.ds_store', 'thumbs.db'];

/** Canonical target file names (matched case-insensitively). */
export const TARGET_ADS = 'ads.txt';
export const TARGET_APP_ADS = 'app-ads.txt';
export const TARGET_SELLERS = 'sellers.json';

export const FINDING_PARSE = 'parse-error';
export const FINDING_TOO_LARGE = 'file-too-large';
export const FINDING_EMPTY_DOMAIN = 'empty-domain';
export const FINDING_INVALID_DOMAIN = 'invalid-domain';
export const FINDING_EMPTY_ACCOUNT = 'empty-account-id';
export const FINDING_INVALID_RELATIONSHIP = 'invalid-relationship';
export const FINDING_NONCANONICAL_RELATIONSHIP = 'noncanonical-relationship';
export const FINDING_TOO_FEW_FIELDS = 'too-few-fields';
export const FINDING_TOO_MANY_FIELDS = 'too-many-fields';
export const FINDING_MISSING_CERT = 'missing-cert-authority';
export const FINDING_DUAL_RELATIONSHIP = 'dual-relationship';
export const FINDING_INVALID_VARIABLE = 'invalid-variable';
export const FINDING_UNKNOWN_VARIABLE = 'unknown-variable';
export const FINDING_MISSING_VERSION = 'missing-version';
export const FINDING_INVALID_VERSION = 'invalid-version';
export const FINDING_UNKNOWN_VERSION = 'unknown-version';
export const FINDING_MISSING_SELLERS = 'missing-sellers';
export const FINDING_INVALID_SELLERS = 'invalid-sellers';
export const FINDING_INVALID_SELLER = 'invalid-seller';
export const FINDING_MISSING_SELLER_ID = 'missing-seller-id';
export const FINDING_EMPTY_SELLER_ID = 'empty-seller-id';
export const FINDING_DUPLICATE_SELLER_ID = 'duplicate-seller-id';
export const FINDING_MISSING_SELLER_TYPE = 'missing-seller-type';
export const FINDING_INVALID_SELLER_TYPE = 'invalid-seller-type';
export const FINDING_INVALID_SELLER_DOMAIN = 'invalid-seller-domain';
export const FINDING_INVALID_CONFIDENTIAL = 'invalid-confidential';
export const FINDING_SELLER_NOT_FOUND = 'seller-not-found';
export const FINDING_SELLER_TYPE_MISMATCH = 'seller-type-mismatch';

export const KNOWN_VARIABLES = [
  'CONTACT',
  'SUBDOMAIN',
  'OWNERDOMAIN',
  'MANAGERDOMAIN',
  'INVENTORYPARTNERDOMAIN',
];

export const DOMAIN_VARIABLES = [
  'SUBDOMAIN',
  'OWNERDOMAIN',
  'MANAGERDOMAIN',
  'INVENTORYPARTNERDOMAIN',
];

export const RELATIONSHIPS = ['DIRECT', 'RESELLER'];
export const SELLER_TYPES = ['PUBLISHER', 'INTERMEDIARY', 'BOTH'];
export const SELLERS_JSON_VERSION = '1.0';
