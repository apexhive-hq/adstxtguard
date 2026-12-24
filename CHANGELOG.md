# Changelog

## 1.0.0 — 2026-12-25

Initial release of adstxtguard.

- Offline CLI: `adstxtguard check [dir]`, `--json`, `--demo`, `--help`, `--version`.
- Scans local files named `ads.txt`, `app-ads.txt`, and `sellers.json` for IAB syntax and required fields.
- Cross-checks inventory account IDs against local sellers.json only when both are present in the same scan. Never fetches a remote sellers.json.
- Errors for empty or invalid domains, invalid relationships, sellers.json schema problems, and DIRECT/RESELLER versus seller_type mismatches.
- Warnings for a missing optional certification authority ID, the same account listed as both DIRECT and RESELLER, unknown variables, and a local seller_id that was not found. Warnings alone do not cause exit code 1.
- Skips `node_modules`, VCS and build directories, lockfiles, and archives. Does not rewrite files, crawl the web, open ports, call a registry, or invoke Git.
- MIT license. Contact: ApexHive Labs (apexhive.hq@proton.me).
