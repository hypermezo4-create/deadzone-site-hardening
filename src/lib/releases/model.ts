import type { BuildItem } from "@/types";

export const RELEASE_SCHEMA_VERSION = "1.0.0" as const;
export const releaseStyles = ["Lite", "GamingPlus", "Legend", "Ninja"] as const;
export const releaseStates = ["draft", "processing", "published", "superseded", "withdrawn", "failed"] as const;
export const releaseFreshnessStates = ["fresh", "stale", "unavailable"] as const;

export type ReleaseStyle = (typeof releaseStyles)[number];
export type ReleaseState = (typeof releaseStates)[number];
export type ReleaseFreshnessState = (typeof releaseFreshnessStates)[number];

export type ReleaseFile = {
    filename: string;
    size: string;
    sha256: string;
    downloadUrl: string;
};

export type ReleaseWarning = {
    code: string;
    severity: "info" | "warning" | "blocking";
    message: string;
};

export type ReleaseChangelog = {
    summary: string;
    highlights: string[];
    knownIssues: string[];
    sourceUrl?: string;
};

export type DeadZoneRelease = {
    releaseId: string;
    sourceBuildId: string;
    device: {
        name: string;
        codename: string;
    };
    style: ReleaseStyle;
    channel: "public" | "premium";
    region: string;
    versions: {
        deadZone: string;
        rom?: string;
        android?: string;
        hyperOs?: string;
    };
    state: ReleaseState;
    releasedAt?: string;
    observedAt: string;
    updatedAt: string;
    file?: ReleaseFile;
    changelog: ReleaseChangelog;
    warnings: ReleaseWarning[];
    recommended: boolean;
    latest: boolean;
    supersedes?: string;
    supersededBy?: string;
};

export type ReleaseManifest = {
    schemaVersion: typeof RELEASE_SCHEMA_VERSION;
    generatedAt: string;
    checkedAt: string;
    source: "remote" | "fallback" | "last-known-good" | "unavailable";
    freshness: {
        state: ReleaseFreshnessState;
        ageSeconds: number | null;
        staleAfterSeconds: number;
        lastSuccessfulSyncAt?: string;
        reason?: string;
    };
    stats: {
        total: number;
        published: number;
        processing: number;
        withdrawn: number;
        recommended: number;
        rejectedBuilds: number;
    };
    releases: DeadZoneRelease[];
};

export type ReleaseQuery = {
    codename?: string;
    style?: ReleaseStyle;
    region?: string;
    state?: ReleaseState;
    search?: string;
    latest?: boolean;
    recommended?: boolean;
    sort?: "newest" | "oldest" | "device";
    limit?: number;
};

export type ReleaseRegistryResult = {
    ok: boolean;
    manifest: ReleaseManifest;
    error?: "unconfigured" | "upstream_unavailable" | "invalid_response";
};

export type ReleaseBuildSource = {
    ok: boolean;
    builds: BuildItem[];
    source: "remote" | "fallback" | "unavailable";
    rejectedCount: number;
    error?: "unconfigured" | "upstream_unavailable" | "invalid_response";
};
