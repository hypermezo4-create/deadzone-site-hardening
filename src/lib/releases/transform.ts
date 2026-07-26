import { hasPublishedFile } from "@/lib/builds";
import type { BuildItem } from "@/types";
import type { DeadZoneRelease, ReleaseState, ReleaseWarning } from "./model";
import { createReleaseId } from "./release-id";
import { compareIsoDates, compareVersions } from "./version";

function buildState(build: BuildItem): ReleaseState {
    if (build.status === "Failed") return "failed";
    if (hasPublishedFile(build) && build.status === "Available") return "published";
    if (build.status === "Coming Soon") return "draft";
    return "processing";
}

function buildWarnings(build: BuildItem): ReleaseWarning[] {
    const warnings: ReleaseWarning[] = [];
    if (!build.romVersion) warnings.push({ code: "ROM_VERSION_MISSING", severity: "warning", message: "ROM version is not available from the release source." });
    if (!build.updatedAt) warnings.push({ code: "RELEASE_DATE_MISSING", severity: "warning", message: "Release date is not available from the release source." });
    if (build.downloadUrl && !hasPublishedFile(build)) {
        warnings.push({
            code: "INTEGRITY_METADATA_INCOMPLETE",
            severity: "blocking",
            message: "The source provides a ROM link but not the complete filename, size, and SHA256 integrity metadata required for publication.",
        });
    }
    if (!build.downloadUrl) warnings.push({ code: "DOWNLOAD_NOT_PUBLISHED", severity: "info", message: "No public download file has been published." });
    return warnings;
}

export function buildToRelease(build: BuildItem, observedAt: string): DeadZoneRelease {
    const state = buildState(build);
    const file = hasPublishedFile(build)
        ? {
            filename: build.filename!,
            size: build.fileSize!,
            sha256: build.sha256!,
            downloadUrl: build.downloadUrl!,
        }
        : undefined;
    const warnings = buildWarnings(build);
    const updatedAt = build.updatedAt || observedAt;

    return {
        releaseId: createReleaseId(build),
        sourceBuildId: build.id,
        device: { name: build.deviceName, codename: build.codename },
        style: build.style,
        channel: build.style === "Lite" ? "public" : "premium",
        region: build.region || "Unknown",
        versions: {
            deadZone: build.deadZoneVersion || "Unknown",
            rom: build.romVersion,
            android: build.androidVersion,
            hyperOs: build.hyperOsVersion,
        },
        state,
        releasedAt: build.updatedAt,
        observedAt,
        updatedAt,
        file,
        changelog: {
            summary: build.changelogUrl ? "An official changelog source is available." : "No structured changelog has been published for this release record.",
            highlights: [],
            knownIssues: warnings.filter((warning) => warning.severity === "blocking").map((warning) => warning.message),
            sourceUrl: build.changelogUrl,
        },
        warnings,
        recommended: false,
        latest: false,
    };
}

function releaseGroupKey(release: DeadZoneRelease) {
    return [release.device.codename, release.style, release.region].join("|");
}

export function compareReleaseRecency(left: DeadZoneRelease, right: DeadZoneRelease) {
    const deadZoneVersion = compareVersions(left.versions.deadZone, right.versions.deadZone);
    if (deadZoneVersion !== 0) return deadZoneVersion;
    const releaseDate = compareIsoDates(left.releasedAt, right.releasedAt);
    if (releaseDate !== 0) return releaseDate;
    const romVersion = compareVersions(left.versions.rom, right.versions.rom);
    if (romVersion !== 0) return romVersion;
    return left.releaseId.localeCompare(right.releaseId);
}

export function applyReleaseLifecycle(input: DeadZoneRelease[]) {
    const releases = input.map((release) => ({ ...release, warnings: [...release.warnings] }));
    const groups = new Map<string, DeadZoneRelease[]>();
    for (const release of releases) {
        const key = releaseGroupKey(release);
        groups.set(key, [...(groups.get(key) || []), release]);
    }

    for (const group of groups.values()) {
        const eligible = group
            .filter((release) => release.state !== "withdrawn" && release.state !== "failed")
            .sort(compareReleaseRecency)
            .reverse();
        const latest = eligible[0];
        if (!latest) continue;
        latest.latest = true;
        latest.recommended = latest.state === "published"
            && Boolean(latest.file)
            && !latest.warnings.some((warning) => warning.severity === "blocking")
            && latest.changelog.knownIssues.length === 0;

        for (let index = 1; index < eligible.length; index += 1) {
            const older = eligible[index];
            const newer = eligible[index - 1];
            if (older.state === "published") older.state = "superseded";
            older.supersededBy = newer.releaseId;
            newer.supersedes = older.releaseId;
        }
    }

    return releases.sort(compareReleaseRecency).reverse();
}
