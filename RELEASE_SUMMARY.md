# Nameless release summary

**Release:** 0.1.0 editor and security baseline

**Review date:** 20 December 2026

**Repository:** `TumisangSebatane/Nameless`

## Release scope

This release contains the first usable Nameless image workspace: local image intake, automatic cut-out preview for clean backgrounds, before-and-after comparison, manual erase and restore tools, undo and redo, zoom and pan, replacement background options, and PNG export.

It also adds the public security policy, pre-launch checklist, GitHub security workflow, measured test coverage support, and a non-root production container with a process health check.

## Verification completed

- TypeScript validation: passed.
- Existing test suite: 114 tests passed across 6 test files.
- Production build: passed.
- Production dependency audit: completed; 4 vulnerabilities remain in the dependency tree, consisting of 2 moderate and 2 low findings. No high or critical production advisory was reported by the final audit.
- Coverage reporting: enabled through `@vitest/coverage-v8` and the `test:coverage` script. The measured totals are 69.13% statements, 62.95% branches, 64.34% functions, and 71.56% lines. No minimum threshold is enforced yet.
- Docker image build: not run in this sandbox because the Docker CLI is unavailable; run it in CI or the deployment environment before staging approval.
- Whitespace validation: passed; the documentation and hardening changes are pending commit.

## Launch decision

This is a staging-ready release candidate, not a production approval. Production launch remains blocked until the open checklist items for dependency remediation or acceptance, staging dynamic testing, account-level authorization, input and remote-fetch hardening, retention and deletion, operational recovery, legal review, and CI action pinning have owners and evidence.

The current editor's local cut-out path is intentionally limited to clean, high-contrast backgrounds. Production-grade model inference and the account, API, credit, batch, and asset-history product phases are not included in this release.

## Known dependency findings

The audit reported advisory IDs 1113048 and 1119441 at moderate severity, and 1241206 at low severity, affecting `mdast-util-to-hast`, `uuid`, and `katex` through the production dependency tree. The four-vulnerability total reflects the affected dependency paths. The release owner should inspect the full `pnpm audit --prod` output, determine whether each finding is reachable in the deployed path, upgrade or replace affected packages where possible, and record any accepted residual risk before production.

## Rollback position

Keep the previous successful deployment and its tested commit available for rollback. Do not treat a health-check success as proof that all application paths are healthy; use the staging smoke test and production post-deploy checks in `DEPLOYMENT.md`.
