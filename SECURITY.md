# Security Policy

adstxtguard is MIT-licensed software that you run on your own machine. It reads local ads.txt, app-ads.txt, and sellers.json files and reports IAB syntax problems, missing required fields, and same-tree cross-consistency issues. It does not rewrite the scanned files, crawl the web, fetch a remote sellers.json, open listening ports, make network requests, call a registry, or invoke Git. It is not an escrow or on-chain custody tool, not an advertising crawler, not an OpenRTB bid inspector, and not a general secret scanner. This document describes the intended security boundary and how to report problems. It is not a guarantee that the software is free of defects, and the software is provided without warranty as stated in the LICENSE.

## Supported versions

The current release is 1.0.0. Security reports against this version are accepted.

## Threat model

adstxtguard is a local, report-only inventory and sellers.json checker. It is not a network client, a file rewriter, a crawler, or a registry client.

- **Local inputs only.** The target is a directory you pass to `adstxtguard check`. The checker never sends file contents anywhere and does not call a package registry or any other network service as part of the core path.
- **No ports and no downloads.** The tool does not bind a port, fetch `https://{exchange}/sellers.json`, or download a certification-authority list. Cross-checks use only sellers.json files already present in the scanned tree.
- **Parse failures are failures.** Unreadable or unparsable target files are reported as errors. They are not silently skipped in a way that could hide invalid records.
- **What a pass means.** A passing check means that, at that moment, every scanned local ads.txt, app-ads.txt, and sellers.json in the tree either had no error-level findings, or only raised documented warnings (for example a missing optional certification authority ID, a dual DIRECT/RESELLER listing, or a local seller_id that was not found). It is not a proof that an account exists at a remote advertising system, that a certification ID is genuine, or that skipped paths (including `node_modules` and lockfiles) are clean.
- **Temporary files.** `--demo` may reconstruct bundled fixtures in a temporary directory when `examples/` is absent from a packed install, and deletes that directory afterwards.
- **No privileged install.** adstxtguard does not install certificates, drivers, or background services.

## Reporting a vulnerability

Please report security issues privately to ApexHive Labs at apexhive.hq@proton.me.

- Prefer a redacted fixture that still reproduces the issue.
- Do not assume a public issue tracker exists for this package.
- Include the adstxtguard version (`adstxtguard --version`), the Node.js version, and enough context to reproduce the problem.

We will try to acknowledge reports and to fix confirmed issues in a subsequent release of this source tree.
