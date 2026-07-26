import { resolveWebsiteBuilds } from "@/lib/builds";
import type { ReleaseBuildSource, ReleaseManifest, ReleaseRegistryResult } from "./model";
import { RELEASE_SCHEMA_VERSION } from "./model";
import { applyReleaseLifecycle, buildToRelease } from "./transform";
import { logReleaseDiagnostic } from "./diagnostics";

const DEFAULT_STALE_AFTER_SECONDS = 15 * 60;

type CacheEntry = {
    manifest: ReleaseManifest;
    storedAt: number;
};

type RegistryOptions = {
    loader?: () => Promise<ReleaseBuildSource>;
    now?: () => Date;
    staleAfterSeconds?: number;
    bypassCache?: boolean;
    forceRefresh?: boolean;
};

declare global {
    var __deadzoneReleaseManifestCache: CacheEntry | undefined;
}

function calculateStats(releases: ReleaseManifest["releases"], rejectedBuilds: number) {
    return {
        total: releases.length,
        published: releases.filter((release) => release.state === "published" || release.state === "superseded").length,
        processing: releases.filter((release) => release.state === "processing").length,
        withdrawn: releases.filter((release) => release.state === "withdrawn").length,
        recommended: releases.filter((release) => release.recommended).length,
        rejectedBuilds,
    };
}

function createManifest(source: ReleaseBuildSource, checkedAt: string, staleAfterSeconds: number): ReleaseManifest {
    const releases = applyReleaseLifecycle(source.builds.map((build) => buildToRelease(build, checkedAt)));
    return {
        schemaVersion: RELEASE_SCHEMA_VERSION,
        generatedAt: checkedAt,
        checkedAt,
        source: source.source,
        freshness: {
            state: "fresh",
            ageSeconds: 0,
            staleAfterSeconds,
            lastSuccessfulSyncAt: checkedAt,
        },
        stats: calculateStats(releases, source.rejectedCount),
        releases,
    };
}

function unavailableManifest(checkedAt: string, staleAfterSeconds: number, reason: string): ReleaseManifest {
    return {
        schemaVersion: RELEASE_SCHEMA_VERSION,
        generatedAt: checkedAt,
        checkedAt,
        source: "unavailable",
        freshness: { state: "unavailable", ageSeconds: null, staleAfterSeconds, reason },
        stats: calculateStats([], 0),
        releases: [],
    };
}


function freshCachedManifest(cache: CacheEntry, checkedAt: string, nowMs: number, staleAfterSeconds: number): ReleaseManifest {
    const ageSeconds = Math.max(0, Math.floor((nowMs - cache.storedAt) / 1000));
    return {
        ...cache.manifest,
        checkedAt,
        freshness: {
            state: "fresh",
            ageSeconds,
            staleAfterSeconds,
            lastSuccessfulSyncAt: cache.manifest.freshness.lastSuccessfulSyncAt || cache.manifest.generatedAt,
        },
    };
}

function staleManifest(cache: CacheEntry, checkedAt: string, nowMs: number, staleAfterSeconds: number, reason: string): ReleaseManifest {
    const ageSeconds = Math.max(0, Math.floor((nowMs - cache.storedAt) / 1000));
    return {
        ...cache.manifest,
        checkedAt,
        source: "last-known-good",
        freshness: {
            state: "stale",
            ageSeconds,
            staleAfterSeconds,
            lastSuccessfulSyncAt: cache.manifest.freshness.lastSuccessfulSyncAt || cache.manifest.generatedAt,
            reason,
        },
    };
}

export async function getReleaseRegistry(options: RegistryOptions = {}): Promise<ReleaseRegistryResult> {
    const startedAt = performance.now();
    const loader = options.loader || (() => resolveWebsiteBuilds());
    const now = options.now?.() || new Date();
    const checkedAt = now.toISOString();
    const staleAfterSeconds = options.staleAfterSeconds ?? DEFAULT_STALE_AFTER_SECONDS;
    const cached = globalThis.__deadzoneReleaseManifestCache;
    const cachedAgeSeconds = cached ? Math.max(0, Math.floor((now.getTime() - cached.storedAt) / 1000)) : null;
    if (cached && !options.bypassCache && !options.forceRefresh && cachedAgeSeconds !== null && cachedAgeSeconds < staleAfterSeconds) {
        return { ok: true, manifest: freshCachedManifest(cached, checkedAt, now.getTime(), staleAfterSeconds) };
    }

    try {
        const source = await loader();
        if (source.ok) {
            const manifest = createManifest(source, checkedAt, staleAfterSeconds);
            globalThis.__deadzoneReleaseManifestCache = { manifest, storedAt: now.getTime() };
            logReleaseDiagnostic({ event: "release_registry_sync", outcome: "success", durationMs: Math.round((performance.now() - startedAt) * 100) / 100, releaseCount: manifest.stats.total, rejectedBuildCount: manifest.stats.rejectedBuilds, source: manifest.source });
            return { ok: true, manifest };
        }

        const cache = globalThis.__deadzoneReleaseManifestCache;
        if (cache && !options.bypassCache) {
            const manifest = staleManifest(cache, checkedAt, now.getTime(), staleAfterSeconds, source.error || "upstream_unavailable");
            logReleaseDiagnostic({ event: "release_registry_fallback", outcome: "stale", durationMs: Math.round((performance.now() - startedAt) * 100) / 100, releaseCount: manifest.stats.total, rejectedBuildCount: manifest.stats.rejectedBuilds, source: manifest.source, reason: source.error });
            return { ok: false, manifest, error: source.error };
        }
        const manifest = unavailableManifest(checkedAt, staleAfterSeconds, source.error || "upstream_unavailable");
        logReleaseDiagnostic({ event: "release_registry_unavailable", outcome: "failure", durationMs: Math.round((performance.now() - startedAt) * 100) / 100, releaseCount: 0, rejectedBuildCount: source.rejectedCount, source: manifest.source, reason: source.error });
        return { ok: false, manifest, error: source.error };
    } catch (error) {
        const reason = error instanceof Error ? error.name : "upstream_unavailable";
        const cache = globalThis.__deadzoneReleaseManifestCache;
        if (cache && !options.bypassCache) {
            const manifest = staleManifest(cache, checkedAt, now.getTime(), staleAfterSeconds, reason);
            logReleaseDiagnostic({ event: "release_registry_fallback", outcome: "stale", durationMs: Math.round((performance.now() - startedAt) * 100) / 100, releaseCount: manifest.stats.total, rejectedBuildCount: manifest.stats.rejectedBuilds, source: manifest.source, reason });
            return { ok: false, manifest, error: "upstream_unavailable" };
        }
        const manifest = unavailableManifest(checkedAt, staleAfterSeconds, reason);
        logReleaseDiagnostic({ event: "release_registry_unavailable", outcome: "failure", durationMs: Math.round((performance.now() - startedAt) * 100) / 100, releaseCount: 0, rejectedBuildCount: 0, source: manifest.source, reason });
        return { ok: false, manifest, error: "upstream_unavailable" };
    }
}

export function resetReleaseRegistryCache() {
    globalThis.__deadzoneReleaseManifestCache = undefined;
}
