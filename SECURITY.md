# Security Policy

## Supported versions

This project is maintained from the default branch. Security fixes target the latest commit on `main`; historical snapshots and private forks are not supported release lines.

## Reporting a vulnerability

Please do **not** disclose a suspected vulnerability in a public issue, discussion, pull request, screenshot, or demo environment.

1. Open a private report through [GitHub Security Advisories](https://github.com/computersciencefreshmen/International_Chinese_Platform/security/advisories/new).
2. If private reporting is unavailable, open a public issue that contains only a request for a private contact channel. Do not include exploit details, credentials, personal data, or affected URLs.
3. Include the affected commit or deployment version, prerequisites, reproducible steps, impact, and any suggested mitigation. Use synthetic data only.

We aim to acknowledge a report within 72 hours, complete initial triage within 7 days, and provide an update at least every 7 days until resolution. These targets are best-effort for a community project and are not a service-level agreement.

Please allow time for a fix and coordinated disclosure. After remediation, the project may publish an advisory crediting the reporter, unless anonymity is requested. This repository does not currently operate a paid bug-bounty program.

## Security expectations for operators

- Serve the application only through HTTPS/WSS in production (`SECURE_COOKIES=true`, `https://` `APP_ORIGINS`, `wss://` `PUBLIC_WEBSOCKET_ORIGIN`, and `https://` `S3_ENDPOINT` / `S3_PUBLIC_ENDPOINT` outside loopback), keeping `/api/v1/*` same-origin behind the frontend proxy for first-party HttpOnly `icp_session` cookies.
- Enforce origin-based CSRF and WebSocket protections: cookie-authenticated state-changing requests validate `Origin` (falling back to `Referer` origin when `Origin` is absent), `/ws/classroom` WebSocket upgrades validate `Origin` before consuming single-use tickets, and both Vercel edge headers and Fastify Helmet enforce strict CSP (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`, and explicit S3/WS origins).
- Validate external media references and uploads: `avatarUrl` accepts only relative `/api/v1/files/<uuid>/content` paths or `https:` URLs in production (rejecting `javascript:`, `data:`, `vbscript:`, `file:`, and `//`), and uploaded files undergo size, magic-byte, and SHA-256 verification before ETag-conditional promotion from `tmp/`.
- Never enable demo seeding (`SEED_ON_START=false`) or bearer auth (`ALLOW_BEARER_AUTH=false`) in production, never bake administrator credentials into an image or Compose file, and rely on fail-fast startup validation for required secrets (`VERIFICATION_CODE_SECRET`, paired `MAIL_RELAY_URL`/`MAIL_RELAY_SECRET`), explicit integer `TRUST_PROXY` hop counts, and complete S3 configurations.
- Store `VERIFICATION_CODE_SECRET`, `MAIL_RELAY_SECRET`, `BACKUP_ENCRYPTION_KEY`, SMTP, AI, and TURN credentials outside version control; grant access only to deployment operators and rotate them after suspected exposure.
- Back up PostgreSQL data, encrypt backup dumps (`AES-256-GCM`), test restores (`CONFIRM_RESTORE=RESTORE` in an isolated environment), and restrict access to both the private object bucket and the backup bucket.
- Rebuild frequently from the lockfile and review dependency/security alerts (`pnpm audit --prod --audit-level=high`) before deploying.

Deployment hardening, backup, restore, migration, and secret-handling procedures are documented in [docs/operations.md](docs/operations.md).

## Scope and safe research

Good-faith reports about authentication, authorization, sensitive-data exposure, injection, file upload/download controls, session handling, WebSocket isolation, or deployment defaults are welcome. Do not access another person's data, degrade a service, send unsolicited messages, or retain data obtained during testing. Stop testing and report immediately if real personal data or credentials are encountered.
