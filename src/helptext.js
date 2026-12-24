import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function packageRoot() {
  return join(dirname(fileURLToPath(import.meta.url)), '..');
}

export function packageInfo() {
  const pkgPath = join(packageRoot(), 'package.json');
  return JSON.parse(readFileSync(pkgPath, 'utf8'));
}

export function helpText() {
  const { version } = packageInfo();
  return `adstxtguard ${version}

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
`;
}

export function versionText() {
  return packageInfo().version;
}
