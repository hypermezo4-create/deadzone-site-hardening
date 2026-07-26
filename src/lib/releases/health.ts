import { getReleaseRegistry } from "./registry";

export type PublicServiceState = "operational" | "degraded" | "unavailable" | "not-monitored";

export async function getPublicHealth() {
    const startedAt = performance.now();
    const registry = await getReleaseRegistry();
    const releaseState: PublicServiceState = registry.manifest.freshness.state === "fresh"
        ? "operational"
        : registry.manifest.freshness.state === "stale"
            ? "degraded"
            : "unavailable";
    const generatedAt = new Date().toISOString();
    return {
        status: releaseState === "operational" ? "operational" : releaseState === "degraded" ? "degraded" : "unavailable",
        generatedAt,
        durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
        services: [
            { id: "website", label: "Public website", state: "operational" as const, detail: "The health endpoint executed successfully." },
            {
                id: "release-registry",
                label: "Release registry",
                state: releaseState,
                detail: registry.manifest.freshness.state === "fresh"
                    ? `${registry.manifest.stats.total} validated release records are available.`
                    : registry.manifest.freshness.state === "stale"
                        ? "Serving the last known-good validated release manifest while the upstream source is unavailable."
                        : "No validated release manifest is currently available.",
            },
            { id: "telegram-automation", label: "Telegram automation", state: "not-monitored" as const, detail: "No trusted public health endpoint is exposed." },
        ],
        releaseRegistry: {
            schemaVersion: registry.manifest.schemaVersion,
            freshness: registry.manifest.freshness,
            stats: registry.manifest.stats,
        },
    };
}
