# Security Policy

## Scope

Nameless is an early-stage image-preparation platform. This policy describes how security issues should be reported and the baseline practices used to improve the project as it develops.

Please do not publish suspected vulnerabilities, credentials, private data, or exploit instructions in public issues. Use GitHub's private vulnerability reporting for this repository when available. If private reporting is unavailable, open a minimal issue asking the maintainers to enable a private channel; do not include sensitive details.

## Current security baseline

The project uses a public-facing README that describes the product without listing internal service details. Environment files and local credentials are excluded from version control. Automated checks are configured for dependency advisories, accidental secrets, static analysis, type checking, tests, and production builds.

Security-sensitive changes receive explicit review, especially changes involving identity, authorization, file handling, external URLs, persistence, deployment workflows, or third-party services.

## Product security principles

Nameless follows least privilege, server-side handling of private values, explicit validation of uploaded content, and deny-by-default authorization for future account-owned assets. Any future object identifier must be checked against the requesting user's ownership before it can be read, changed, or deleted.

Images and derived assets should be retained only for a documented product purpose. Deletion workflows must cover active storage, derived artifacts, indexes, logs, backups, and analytics records before the platform claims a complete erasure capability.

## Reporting expectations

A useful report includes the affected behavior, impact, reproduction steps that do not destroy data, and any relevant timestamps or repository references. Please allow reasonable time for triage and remediation before public disclosure.

This document is a project security policy, not a guarantee that every planned control is already implemented. Controls are tracked in `SECURITY_CHECKLIST.md` and should be reviewed before any production launch.
