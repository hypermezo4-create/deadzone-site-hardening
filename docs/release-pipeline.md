# Release lifecycle and publishing pipeline

## Data flow

1. Fetch Phase 1 validated build data through the existing trusted adapter.
2. Reject malformed build records before release transformation.
3. Generate deterministic release IDs from semantic identity.
4. Map the build into an explicit release lifecycle state.
5. Apply latest, supersession, lineage, and recommendation rules.
6. Store the last known-good manifest in the process cache.
7. Expose the same manifest to website pages, versioned API, RSS, sitemap, and status.

## Publication gate

A source link alone is not a published release. Publication requires:

- supported device codename;
- recognized DeadZone style and status;
- trusted HTTPS download hostname;
- `.zip` filename;
- normalized file size;
- 64-character SHA256;
- valid release timestamp.

Missing integrity metadata creates a blocking warning and keeps the release in `processing`.

## Freshness and failure modes

- Fresh upstream success: return a new manifest and update last-known-good.
- Upstream failure with cache: return cached records as `stale`, including age and failure reason.
- Upstream failure without cache: return `unavailable`; do not present an empty catalog as healthy.

## Observability

The registry emits structured diagnostics containing event, outcome, duration, counts, source type, and a bounded reason. It never logs download URLs, credentials, tokens, user data, or raw upstream payloads.

## Rollback

Task 2 is additive and does not migrate a database. Roll back by reverting the Task 2 pull request. Phase 1 build APIs and device pages remain intact. After rollback, verify `/`, `/downloads`, `/downloads/<codename>`, `/status`, and the Phase 1 integration suite.
