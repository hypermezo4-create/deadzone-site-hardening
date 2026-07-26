# DeadZone deployment and rollback

## Required environment

- Node.js 22 LTS or any version satisfying `package.json#engines`.
- `NEXT_PUBLIC_SITE_URL=https://deadzone.web.id` in production.
- `DEADZONE_WORKER_API_BASE` must be an HTTPS origin exposing read-only JSON at `/api/builds`.
- Download hosts are denied by default except `drive.google.com`. Extend the allowlist only through `DEADZONE_DOWNLOAD_ALLOWED_HOSTS` after review.

## Release gate

Run from a clean checkout:

```bash
npm ci
npm run verify
npm audit --omit=dev --audit-level=high
```

A release is blocked when lint, type checking, unit tests, static tests, production build, integration checks, security-header checks, or the production dependency audit fails.

## Preview verification

1. Deploy the pull-request branch to a preview environment.
2. Confirm preview `robots.txt` disallows crawling.
3. Verify `/`, `/downloads`, one valid `/downloads/<codename>`, an invalid codename returning HTTP 404, `/status`, `/sitemap.xml`, and `/api/builds`.
4. Check desktop and mobile navigation, keyboard focus, reduced-motion behavior, copy-SHA action, and error messages with the worker API unavailable.
5. Confirm production only after the preview evidence is attached to the pull request.

## Rollback

1. Re-deploy the last known-good commit or revert the release pull request.
2. Do not roll back data schemas automatically; this website release does not introduce a database migration.
3. Verify the root page, download catalog, security headers, and 404 route after rollback.
4. Record the failed release SHA, symptom, and rollback SHA in the incident notes.
