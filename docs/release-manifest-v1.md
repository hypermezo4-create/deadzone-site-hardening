# DeadZone Release Manifest v1

Schema version: `1.0.0`

## Purpose

The release manifest is the stable public contract for website pages, automation, RSS, status reporting, and future clients. A build is an execution attempt. A release is a versioned public record derived from a validated build and retained through publication, supersession, withdrawal, or failure.

## Top-level contract

```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-07-26T00:00:00.000Z",
  "checkedAt": "2026-07-26T00:00:00.000Z",
  "source": "remote",
  "freshness": {
    "state": "fresh",
    "ageSeconds": 0,
    "staleAfterSeconds": 900,
    "lastSuccessfulSyncAt": "2026-07-26T00:00:00.000Z"
  },
  "stats": {},
  "releases": []
}
```

`freshness.state` is one of `fresh`, `stale`, or `unavailable`. Stale responses are explicitly marked as `last-known-good`; unavailable responses never invent release records.

## Release identity

`releaseId` is deterministic and based on semantic release identity:

- device codename
- DeadZone style
- DeadZone version
- region
- ROM version
- Android version
- HyperOS version
- immutable upstream build/source identifier

Mutable integrity or presentation fields such as file size, SHA256, filename, timestamps, changelog text, and download URL do not change the release identifier.

## Lifecycle

- `draft`: planned, without a public file.
- `processing`: upstream work exists, but publication requirements are incomplete.
- `published`: trusted HTTPS URL, ZIP filename, normalized size, and SHA256 are all available.
- `superseded`: a newer eligible release exists for the same codename, style, and region.
- `withdrawn`: deliberately removed from recommendation/latest eligibility while preserving history.
- `failed`: upstream execution failed.

## Recommendation rule

A release is recommended only when it is:

1. the latest eligible release in its codename/style/region group;
2. published;
3. backed by complete integrity metadata;
4. free of blocking warnings and known issues.

## API endpoints

- `GET /api/v1/releases`
- `GET /api/v1/releases/:releaseId`
- `GET /api/health`
- `GET /releases.xml`

List filters: `codename`, `style`, `region`, `state`, `search`, `latest`, `recommended`, `sort`, and `limit`.

## Error contract

```json
{
  "ok": false,
  "error": {
    "code": "RELEASE_NOT_FOUND",
    "message": "No release exists for this releaseId."
  }
}
```

Malformed parameters return HTTP 400, unknown valid release IDs return HTTP 404, and no validated live/cached manifest returns HTTP 503.

## Compatibility policy

Additive optional fields are allowed within v1. Removing fields, changing meanings, or changing enum semantics requires a new schema major version and a compatibility period.
