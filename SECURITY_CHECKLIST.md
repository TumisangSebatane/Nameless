# Nameless pre-launch security checklist

Use this checklist before a production launch or a material change to identity, asset handling, billing, or deployment. A checked item needs evidence in the repository, CI result, configuration review, or an approved security record.

## Repository and supply chain

- [ ] Secret scanning runs before merges and on the repository history; remediate findings instead of suppressing them casually.
- [x] Dependency installation uses the committed lockfile and a reviewed package manager version.
- [x] Dependency advisories are reviewed and the production audit is currently clean.
- [ ] Static analysis covers client and server code, unsafe sinks, input validation, and authorization boundaries.
- [ ] New packages are verified to exist, are maintained, and have a license compatible with commercial use.
- [x] Third-party actions in CI are reviewed and pinned before production use.
- [ ] Build provenance and an SBOM are generated or their platform-equivalent evidence is recorded.
- [ ] The release image is built from the reviewed commit and lockfile, has no build-time secrets, runs as non-root, and is scanned for OS and application vulnerabilities.

## Environment and deployment controls

- [ ] Staging and production have separate protected environments, credentials, databases, storage, domains, monitoring, and approval rules.
- [ ] Main-branch protection requires review and passing security checks before a release can be promoted.
- [x] The service honors the platform `PORT`, exposes only the intended port, and has an unauthenticated health/readiness endpoint returning an expected 2xx–3xx response.
- [ ] Runtime secrets come from protected secret storage and are absent from images, client bundles, source, build logs, and ordinary application logs.
- [ ] CPU, memory, request size, request time, concurrency, and log-volume limits are configured for the production workload.
- [ ] A staging smoke test and non-production dynamic scan have named owners and retained evidence.
- [ ] Post-deploy checks cover health, version, logs, authentication, core writes/reads, exports, latency, and alert routing.

## Identity and authorization

- [ ] Every protected operation requires an authenticated session or service credential appropriate to its purpose.
- [ ] Every object read, update, export, and delete checks ownership or an explicit permission; never trust a client-supplied object ID alone.
- [ ] Roles and team permissions are enforced on the server, not only by hiding UI controls.
- [ ] Login, session renewal, logout, password or provider changes, and API-key rotation are covered by tests.
- [ ] Rate limits and abuse controls exist for authentication, image processing, URL fetching, exports, and public API routes.

## Image and input handling

- [ ] File type, size, dimensions, decompression cost, and image metadata are validated before processing.
- [ ] Remote image URLs are fetched through one controlled service with protocol, redirect, DNS, private-network, and response-size protections.
- [ ] Image processing runs with bounded CPU, memory, time, and concurrency limits.
- [ ] Uploaded images and derived assets cannot execute as active content when served back to users.
- [ ] EXIF and other metadata handling is intentional and documented.

## Privacy and data lifecycle

- [ ] The product has a documented retention period for originals, masks, exports, logs, analytics, and backups.
- [ ] User deletion removes or cryptographically renders unreadable personal data across active and backup systems according to the approved retention design.
- [ ] Any cross-border data transfer has a documented legal and vendor basis before launch.
- [ ] Logs avoid image contents, credentials, tokens, and unnecessary personal data.
- [ ] Privacy requests have an owner, audit trail, and completion evidence.

## Runtime and incident response

- [ ] Production secrets are supplied through protected secret storage and are never bundled into client assets.
- [ ] Production configuration uses least privilege and separate development, test, and production credentials.
- [x] Security headers, request-size limits, secure cookies, CSRF protections where applicable, and safe error responses are reviewed in the server baseline.
- [ ] Dynamic scanning is run against a non-production environment before launch and after major changes.
- [ ] Incident roles, isolation steps, evidence preservation, communication, and notification decisions are documented and rehearsed.
- [ ] The public terms, privacy notice, and limitation-of-liability language are reviewed for the jurisdictions served.

## Data, migration, and recovery

- [ ] Database migrations are reviewed, forward-compatible with overlapping versions, and run deliberately rather than as an unbounded startup side effect.
- [ ] A backup or recovery point exists before destructive changes, and restore evidence is current for the production database and durable object storage.
- [ ] Rollback or forward-repair steps are documented and tested against the actual deployment mechanism.
- [ ] Ephemeral container storage is not the source of truth for user data, derived assets, jobs, or deletion state.

## Current status

The repository currently has the documentation and CI baseline for repository hygiene, dependency review, a clean production audit, pinned actions, static checks, tests, coverage, builds, a non-root image, a health check, security headers, bounded request bodies, and process-local rate limits. Image/SBOM evidence, shared rate-limit storage for multi-instance production, complete account-level authorization, production remote-fetch protections, formal retention, crypto-shredding, dynamic scanning, recovery exercises, and incident exercises remain launch gates for the later platform phases.
