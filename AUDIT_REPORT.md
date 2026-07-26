# DeadZone production platform audit

## Baseline

Baseline commit: `6d754072d8b481994af14086d1339f367d0b7343`.

The original application passed lint, type checking, static device validation, production build, and eight integration scripts. Its dependency audit reported 15 known vulnerabilities, including 14 high-severity findings. The hardened production dependency graph now reports zero vulnerabilities with `npm audit --omit=dev`.

## P0 findings addressed

- Upgraded Next.js 14 / React 18 to Next.js 16 / React 19 and migrated async route parameters and proxy conventions.
- Unknown build styles and statuses are rejected instead of silently becoming `Lite` or `Available`.
- Build identifiers are deterministic.
- Codenames must exist in the supported-device source of truth.
- Public URLs require HTTPS and an explicit hostname allowlist; deceptive subdomains are rejected.
- Filename, SHA256, file size, timestamp, payload size, content type, and upstream timeout are validated.
- Download publication requires trusted URL, `.zip` filename, SHA256, and file size together.
- Upstream failure is shown as unavailable/degraded instead of an empty trustworthy catalog.
- Unknown device routes return a real HTTP 404.
- Removed unsubstantiated “Verified Download” and static “Online” service claims.
- Removed fabricated active-user statistics.
- Added CSP, HSTS, clickjacking, MIME-sniffing, referrer, permissions, opener, and resource-policy headers.

## P1 improvements

- Removed the blocking splash delay.
- Reduced starfield density, capped DPR, throttled animation, paused hidden tabs, and honored reduced motion.
- Added skip navigation, dynamic device metadata, canonical production origin, device sitemap entries, preview noindex behavior, and a generated Open Graph image.
- Added checksum copy and platform verification commands.
- Added unit tests for build trust boundaries, live integration security-header verification, CI, Dependabot, environment documentation, and rollback instructions.

## P2 follow-ups

- Add a signed or authenticated health endpoint for the build worker and Telegram automation before exposing live service-state claims.
- Generate SHA256 and normalized file-size metadata at build time, then require both before publishing a ROM as available.
- Add Playwright accessibility, keyboard-navigation, and visual-regression coverage for desktop and mobile breakpoints.
- Review and archive the legacy admin/database scaffolding separately; it is excluded from the public runtime but still increases repository maintenance surface.

## Verification evidence

- Clean dependency install: PASS (`npm ci`).
- ESLint and TypeScript: PASS with zero warnings/errors.
- Build trust-boundary unit tests: 8/8 PASS.
- Static device/image validation: 1777/1777 PASS.
- Next.js production build: PASS; 205 routes/pages generated.
- Production integration suite: 9/9 PASS, including a real invalid-device HTTP 404 and live security-header checks.
- Production dependency audit: PASS; zero vulnerabilities (`npm audit --omit=dev --audit-level=high`).
- Manual secret-pattern scan of source and delivery files: zero matches.

## Remaining risks

- The public worker payload currently lacks SHA256 and file-size fields. Its records are therefore displayed as metadata-incomplete and are not promoted as fully published downloads.
- Telegram/build-worker health cannot be verified from the public website without a dedicated authenticated or signed health endpoint.
- The full development-tool audit still reports high-severity findings through ESLint 9 / legacy minimatch consumers. ESLint 10.8.0 was tested but is not yet compatible with the React plugin bundled by the latest `eslint-config-next`; production dependencies report zero vulnerabilities.
- Automated browser accessibility and visual-regression suites remain recommended as a follow-up; current coverage is lint, unit, static, production integration, and manual preview review.
