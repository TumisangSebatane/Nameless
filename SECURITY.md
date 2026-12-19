# Security Policy

## Scope

Nameless is an early-stage image-preparation platform. This policy describes how security issues should be reported and the baseline practices used to improve the project as it develops.

Please do not publish suspected vulnerabilities, credentials, private data, or exploit instructions in public issues. Use GitHub's private vulnerability reporting for this repository when available. If private reporting is unavailable, open a minimal issue asking the maintainers to enable a private channel; do not include sensitive details.

## Current security baseline

The project uses a public-facing README that describes the product without listing internal service details. Environment files and local credentials are excluded from version control. Automated checks are configured for dependency advisories, accidental secrets, static analysis, type checking, tests, coverage, and production builds. The current production dependency audit is clean.

Security-sensitive changes receive explicit review, especially changes involving identity, authorization, file handling, external URLs, persistence, deployment workflows, or third-party services.

## Deployment hardening baseline

Staging and production must be separate protected environments with separate credentials, databases, storage, domains, monitoring, and approval records. Production promotion must use the exact commit or immutable image digest that passed staging; branch protection, required reviews, and deployment approvals must be enabled before launch.

The production image is built from the committed lockfile with the pinned pnpm and Node toolchain. CI must review and pin third-party actions to approved commit SHAs, retain dependency and secret-scan results, and produce or record build provenance and an SBOM where the deployment platform supports them. The image must run as a non-root user, avoid build-time secrets, set production mode explicitly, and define resource and logging limits.

Runtime secrets belong in protected secret storage and must not be copied into the image, client bundle, source repository, or ordinary logs. The service must honor the platform-provided `PORT`, expose only the intended service port, provide an unauthenticated health/readiness response, and keep durable data in managed database or object storage rather than the ephemeral container filesystem.

Every release needs a deliberate migration plan, backup or recovery point where destructive changes are possible, a tested rollback or forward-repair path, post-deploy health and smoke checks, monitoring and alert routing, and an owner for incident response. Rolling deployments may overlap, so schema and job changes must remain compatible until old instances stop.

## Product security principles

Nameless follows least privilege, server-side handling of private values, explicit validation of uploaded content, and deny-by-default authorization for future account-owned assets. Any future object identifier must be checked against the requesting user's ownership before it can be read, changed, or deleted.

Images and derived assets should be retained only for a documented product purpose. Deletion workflows must cover active storage, derived artifacts, indexes, logs, backups, and analytics records before the platform claims a complete erasure capability.

## Reporting expectations

A useful report includes the affected behavior, impact, reproduction steps that do not destroy data, and any relevant timestamps or repository references. Please allow reasonable time for triage and remediation before public disclosure.

This document is a project security policy, not a guarantee that every planned control is already implemented. Controls are tracked in `SECURITY_CHECKLIST.md` and should be reviewed before any production launch. The current repository has a non-root container, health check, pinned CI actions, security headers, bounded request bodies, and process-local rate limits. SBOM/provenance evidence, shared rate-limit storage for multi-instance production, dynamic testing, formal data lifecycle controls, and incident exercises remain release gates unless separately evidenced.
