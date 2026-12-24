# adstxtguard

> **English | [繁體中文](README.zh-TW.md)**

[![CI](https://github.com/apexhive-hq/adstxtguard/actions/workflows/ci.yml/badge.svg)](https://github.com/apexhive-hq/adstxtguard/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/adstxtguard)](https://www.npmjs.com/package/adstxtguard)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Offline CLI that checks local `ads.txt`, `app-ads.txt`, and `sellers.json` files for IAB syntax, required fields, and same-tree cross-consistency when both are present in the same scan. It only reads local directories and prints a report: it does not rewrite scanned files, crawl the web, fetch a remote `sellers.json`, open listening ports, query a package registry or registry service such as OpenSincera, invoke Git, or download IAB certification-authority lists to verify whether an ID exists externally.

adstxtguard is **not** an escrow or on-chain custody tool, **not** an advertising crawler, **not** an OpenRTB bid inspector, and **not** a general secret scanner. Its scope is limited to syntax, required fields, and same-tree cross-checks for local inventory lists and local `sellers.json` files.

License: MIT. Contact: ApexHive Labs (`apexhive.hq@proton.me`).

## Requirements

- Node.js 24 or later (development and CI pin Node v24.20.0)
- pnpm 12.5.1 (development, tests, `build:prod`, and CI)
- Zero runtime npm dependencies; uses only Node.js built-in modules. No network access or `.git` directory is required.

## Installation

Run directly with `npx` (no global install required):

```bash
npx -y adstxtguard --demo
npx -y adstxtguard check .
```

Or install globally from npm:

```bash
npm install -g adstxtguard
adstxtguard --help
```

From this package's source directory:

```bash
pnpm install --frozen-lockfile --ignore-scripts
node bin/adstxtguard.js --help
```

To install globally:

- From the parent directory of the `adstxtguard` package folder: `npm install -g ./adstxtguard`
- Or from the package root: `npm install -g .`

You can also run `node bin/adstxtguard.js` directly without installing.

## CLI

```
adstxtguard 1.0.0

Offline checker for local ads.txt, app-ads.txt, and sellers.json files.
It validates IAB record syntax and required fields, and cross-checks
inventory against sellers.json only when both are present in the same
local scan. It does not rewrite files, crawl the web, fetch a remote
sellers.json, open ports, call a registry, or invoke Git. It is not an
escrow or on-chain custody tool, not an advertising crawler, not an
OpenRTB bid inspector, and not a general secret scanner.

Usage:
  adstxtguard <command> [options]
  adstxtguard --demo
  adstxtguard --help
  adstxtguard --version

Commands:
  check [dir]        Scan ads.txt, app-ads.txt, and sellers.json under [dir] (default: current directory)

Options:
  --json             Print the report as JSON
  --help, -h         Show this help
  --version, -v      Show the version
  --demo             Run the built-in good / bad fixture walkthrough

Exit codes:
  0   No specification errors (warnings are allowed), including an empty
      tree with scanned=0, or --help / --version / --demo succeeded
  1   One or more specification errors or unreadable target files,
      or --demo did not observe the expected good pass and bad failures
  2   Usage error (missing command, missing path, unknown option, or
      conflicting arguments)

Examples:
  adstxtguard check
  adstxtguard check .
  adstxtguard check ./examples/good
  adstxtguard check ./examples/bad --json
  adstxtguard --demo
```

The fenced block above matches the output of `adstxtguard --help` (and `node bin/adstxtguard.js --help`) 1:1, including usage, flags, and exit codes.

`--json` applies to both `check` and `--demo`. Running `adstxtguard` with no command writes a usage error to stderr and exits with exit code 2 instead of silently scanning the current working directory. If the target path does not exist or is not a directory, the CLI also exits with exit code 2.

## Scan Scope and Skip Rules

`check [dir]` recursively walks `[dir]` and scans only files named `ads.txt`, `app-ads.txt`, or `sellers.json` (case-insensitive). Other filenames are ignored.

A `sellers.json` file that cannot be decoded as UTF-8, contains NUL bytes, or is not valid JSON is recorded as a `parse-error` and causes exit code 1; it is never silently skipped. Files larger than 32 MiB are reported as `file-too-large` (also an error). `ads.txt` and `app-ads.txt` are line-oriented: a malformed data row produces a row-level finding rather than failing the whole file as unparsable.

The following paths are skipped by default (case-insensitive; defined in `src/constants.js`):

- Directory segments: `node_modules`, `.git`, `.hg`, `.svn`, `dist`, `build`, `out`, `coverage`, `target`, `.next`, `.nuxt`, `.output`, `.tmp`, `.cache`, `.turbo`, `.vercel`, `.parcel-cache`
- Lockfile names: `package-lock.json`, `npm-shrinkwrap.json`, `yarn.lock`, `pnpm-lock.yaml`, `bun.lock`, `bun.lockb`, `cargo.lock`, `composer.lock`, `gemfile.lock`, `poetry.lock`, `pipfile.lock`, `flake.lock`
- Archive/pack suffixes: `.tgz`, `.tar.gz`, `.tar`, `.zip`
- OS metadata files: `.ds_store`, `thumbs.db`

Symbolic links are not followed. Invalid `ads.txt` files inside skipped directories are not inspected.

An empty directory (or a directory with no matching target files) exits with code 0, reports `scanned=0`, and leaves no new files behind.

## Rules

**`ads.txt` / `app-ads.txt` data rows** follow `exchange-domain, account-id, DIRECT|RESELLER[, cert-authority-id]`. Domain and account ID must be non-empty. Domains undergo basic hostname validation (rejects URLs, paths, ports, and IP literals, and requires at least two labels). Relationship must be `DIRECT` or `RESELLER` (case-insensitive; non-uppercase forms emit a warning). The fourth field (certification authority ID) is optional; omitting it emits a warning. Listing the same account (case-insensitive domain + account ID) as both `DIRECT` and `RESELLER` emits a warning. Warnings alone do not trigger exit code 1.

**Variable rows** (`CONTACT=`, `OWNERDOMAIN=`, `MANAGERDOMAIN=`, `SUBDOMAIN=`, `INVENTORYPARTNERDOMAIN=`) are syntax-checked: values must be non-empty, and domain-valued variables (`SUBDOMAIN`, `OWNERDOMAIN`, `MANAGERDOMAIN`, `INVENTORYPARTNERDOMAIN`) use the same basic hostname validation as exchange domains. Unrecognized variable names emit a warning and are not treated as data rows.

**`sellers.json`** must be a strict JSON object with a non-empty string `version` and a `sellers` array. `seller_id` must be a unique non-empty string. `seller_type` must be `PUBLISHER`, `INTERMEDIARY`, or `BOTH`. If `domain` is present, it undergoes basic hostname validation. A `version` other than `"1.0"` emits a warning. If `is_confidential` is present, it must be `0` or `1`.

**Cross-checks** run only when the same scan contains at least one readable inventory file (`ads.txt` or `app-ads.txt`) and at least one valid `sellers.json`. No remote `https://{exchange}/sellers.json` fetch is ever performed. Rules:

- Builds a `seller_id` index from all successfully parsed local `sellers.json` files and matches inventory account IDs by exact string.
- Not found: warning `seller-not-found` (the local file may belong to a different ad system, so a missing ID is not an error).
- Found with incompatible `seller_type`: error `seller-type-mismatch`. `DIRECT` is compatible only with `PUBLISHER` or `BOTH`; `RESELLER` is compatible only with `INTERMEDIARY` or `BOTH`.
- When only inventory lists or only `sellers.json` files are present, cross-checking is skipped.

Exit code 0 means no error-level findings (warnings may be present); exit code 1 means at least one error-level finding or unreadable target file.

## Local Examples

The source tree includes:

- `examples/good` — expected to pass: valid `ads.txt`, `app-ads.txt`, and `sellers.json` with a consistent local cross-check, plus a `node_modules` directory and lockfile that must be skipped.
- `examples/bad` — expected to fail: empty/invalid domains, invalid relationship, missing `sellers.json` `version`, duplicate `seller_id`, invalid `seller_type`, and a `DIRECT` vs `INTERMEDIARY` mismatch.
- `examples/corrupt` — expected to fail with a parse error.
- `examples/skip` — contains only non-target files and a skipped `node_modules` directory; expected `scanned=0` and exit 0.
- `examples/warning` — missing certification authority ID, dual `DIRECT`/`RESELLER` listing, unknown variable, and missing local seller; expected exit 0.

Run them with:

```bash
node bin/adstxtguard.js check ./examples/good
node bin/adstxtguard.js check ./examples/bad
node bin/adstxtguard.js check ./examples/corrupt
node bin/adstxtguard.js check ./examples/skip
node bin/adstxtguard.js check ./examples/warning
node bin/adstxtguard.js --demo
```

`examples/` is intentionally excluded from `package.json` `files`. In a packed install without `examples/`, `--demo` writes the good/bad fixtures into a temporary directory, runs the checks, and deletes the temporary directory without leaving `adstxtguard-demo-*` leftovers. Public demo output uses `examples/good` and `examples/bad` labels instead of printing host absolute paths. Checks never modify target files.

Running `adstxtguard check <empty-dir>` exits with code 0, reports `scanned=0`, and leaves no new files in `<empty-dir>`.

Running `adstxtguard check` (defaulting to the current directory) at the package root may exit with code 1 because the source tree contains `examples/bad` and `examples/corrupt`. Use `examples/*` for individual walkthroughs.

## Package Hygiene

`adstxtguard`'s `files` field includes only `bin`, `src`, `LICENSE`, `README.md`, `SECURITY.md`, and `CHANGELOG.md`. Tests, examples, CI, lockfiles, and build scripts remain in the source tree and are excluded from npm packs. `--demo` relies on embedded fixtures in `src/example-fixtures.js`, which is included in the pack. This tool does not claim bit-for-bit reproducible tarballs. Verify the pack list with:

```bash
pnpm pack --dry-run
```

Confirm the list excludes `dist`, `test`/`tests`, `examples`, and `node_modules`. Do not run `npm publish` from this package path. This package has no Cloudflare Worker surface.

## Development and Verification

From the package root:

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm run typecheck
pnpm run build:prod
pnpm test
pnpm run test:e2e
```

`typecheck` runs `tsc --noEmit -p tsconfig.json` (`allowJs`/`checkJs`, with `noImplicitAny` and `strictNullChecks` enabled). `build:prod` writes a runnable copy and local tarball under `dist/` (using `pnpm pack`, falling back to local `npm pack`) and checks that the tarball list is clean. Remove `dist/` and `node_modules/` before shipping clean source trees. `pnpm test` runs unit tests and `pnpm run test:e2e` runs end-to-end CLI tests against `examples/`; both use `node --test` and are run separately.

`.github/workflows/ci.yml` pins Node 24.20.0 and pnpm 12.5.1 and runs `pnpm install --frozen-lockfile --ignore-scripts`, `typecheck`, `build:prod`, `test`, and `test:e2e`, with no publish step.

## License

MIT. See [LICENSE](LICENSE) for full terms.
