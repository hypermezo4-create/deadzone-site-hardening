import { createHash } from "node:crypto";
import type { BuildItem } from "@/types";

function slug(value: string | undefined, fallback: string) {
    const normalized = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/^v(?=\d)/, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48);
    return normalized || fallback;
}

export function releaseIdentityTuple(build: BuildItem) {
    return [
        build.codename.trim().toLowerCase(),
        build.style,
        build.deadZoneVersion || "unknown",
        build.region || "Unknown",
        build.romVersion || "unknown",
        build.androidVersion || "unknown",
        build.hyperOsVersion || "unknown",
        build.id || "no-source-id",
    ].join("|");
}

export function createReleaseId(build: BuildItem) {
    const digest = createHash("sha256").update(releaseIdentityTuple(build)).digest("hex").slice(0, 12);
    return [
        slug(build.codename, "device"),
        slug(build.style, "style"),
        slug(build.deadZoneVersion, "version"),
        slug(build.region, "region"),
        slug(build.romVersion, "rom"),
        digest,
    ].join("-");
}

export function isValidReleaseId(value: string) {
    return /^[a-z0-9](?:[a-z0-9-]{10,238})[a-z0-9]$/.test(value);
}
