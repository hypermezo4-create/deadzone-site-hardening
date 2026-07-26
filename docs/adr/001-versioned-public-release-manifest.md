# ADR 001: Versioned public release manifest

Status: Accepted

## Context

The original website exposed build attempts directly. Build attempts can be incomplete, retried, mutable, or unsuitable for public download. The public platform needs stable permalinks, history, automation, and trustworthy latest/recommended semantics.

## Decision

Introduce a separate Release domain and a versioned public manifest (`1.0.0`). Builds remain execution records. Releases are deterministic public records with explicit lifecycle, lineage, integrity warnings, freshness, and recommendation rules.

The implementation reuses the hardened Phase 1 build adapter rather than bypassing it. All public surfaces consume the same release registry.

## Consequences

Positive:

- stable release permalinks and API identifiers;
- no false publication when integrity metadata is incomplete;
- consistent website/API/RSS/status behavior;
- explicit stale and unavailable states;
- future schema evolution is governed.

Trade-offs:

- in-memory last-known-good cache is process-local;
- current upstream data produces processing records until SHA256 and normalized size are supplied;
- durable release history should eventually move to persistent signed storage.
