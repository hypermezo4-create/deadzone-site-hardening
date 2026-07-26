type ReleaseDiagnostic = {
    event: "release_registry_sync" | "release_registry_fallback" | "release_registry_unavailable";
    outcome: "success" | "stale" | "failure";
    durationMs: number;
    releaseCount: number;
    rejectedBuildCount: number;
    source: string;
    reason?: string;
};

export function logReleaseDiagnostic(diagnostic: ReleaseDiagnostic) {
    const payload = { component: "release-registry", ...diagnostic };
    if (diagnostic.outcome === "failure") console.error(payload);
    else console.info(payload);
}
