# Nameless release summary

**Release:** 0.1.0 editor and security baseline

**Review date:** 20 December 2026

**Repository:** `TumisangSebatane/Nameless`

## Release scope

This release contains the first usable Nameless image workspace: local image intake, automatic cut-out preview for clean backgrounds, before-and-after comparison, manual erase and restore tools, undo and redo, zoom and pan, replacement background options, and PNG export.

It also adds the public security policy, pre-launch checklist, pinned GitHub security workflow, measured test coverage support, a non-root production container with a process health check, security headers, bounded request bodies, and API/OAuth rate limits.

## Verification completed

- TypeScript validation: passed.
- Existing test suite: 114 tests passed across 6 test files.
- Production build: passed.
- Production dependency audit: passed with zero production vulnerabilities after upgrading `streamdown` and pinning `mdast-util-to-hast` to patched version 13.2.2 through the pnpm workspace override.
- Coverage reporting: enabled through `@vitest/coverage-v8` and the `test:coverage` script. The measured totals are 69.13% statements, 62.95% branches, 64.34% functions, and 71.56% lines. No minimum threshold is enforced yet.
- Docker image build: not run in this sandbox because the Docker CLI is unavailable; run it in CI or the deployment environment before staging approval.
- Whitespace validation: passed.

## Launch decision

This is a stronger staging-ready release candidate, not a production approval. Production launch remains blocked until the open checklist items for image/SBOM evidence, shared rate-limit storage for multi-instance deployment, staging dynamic testing, account-level authorization, input and remote-fetch hardening, retention and deletion, operational recovery, and legal review have owners and evidence.

The current editor's local cut-out path is intentionally limited to clean, high-contrast backgrounds. Production-grade model inference and the account, API, credit, batch, and asset-history product phases are not included in this release.

## Dependency status

The final `pnpm audit --prod --audit-level=high` gate is clean. The patched `mdast-util-to-hast` override is recorded in `pnpm-workspace.yaml` and is reproducible with `pnpm install --frozen-lockfile`.

## Rollback position

Keep the previous successful deployment and its tested commit available for rollback. Do not treat a health-check success as proof that all application paths are healthy; use the staging smoke test and production post-deploy checks in `DEPLOYMENT.md`.
