import { NextResponse } from "next/server";
import { releaseApiError, releaseApiHeaders } from "@/lib/releases/api";
import { isValidReleaseId } from "@/lib/releases/release-id";
import { getReleaseRegistry } from "@/lib/releases/registry";

export const revalidate = 300;

export async function GET(_request: Request, { params }: { params: Promise<{ releaseId: string }> }) {
    const { releaseId } = await params;
    if (!isValidReleaseId(releaseId)) return releaseApiError(400, "INVALID_RELEASE_ID", "The releaseId format is invalid.");
    const registry = await getReleaseRegistry();
    if (registry.manifest.freshness.state === "unavailable") return releaseApiError(503, "RELEASE_REGISTRY_UNAVAILABLE", "No validated release manifest is currently available.");
    const release = registry.manifest.releases.find((entry) => entry.releaseId === releaseId);
    if (!release) return releaseApiError(404, "RELEASE_NOT_FOUND", "No release exists for this releaseId.");
    return NextResponse.json(
        { ok: true, data: release, meta: { schemaVersion: registry.manifest.schemaVersion, freshness: registry.manifest.freshness } },
        { headers: releaseApiHeaders(registry.manifest.freshness.state === "stale") },
    );
}
