import { NextRequest, NextResponse } from "next/server";
import { releaseApiError, releaseApiHeaders } from "@/lib/releases/api";
import { filterReleases, parseReleaseQuery } from "@/lib/releases/query";
import { getReleaseRegistry } from "@/lib/releases/registry";

export const revalidate = 300;

export async function GET(request: NextRequest) {
    const rawQuery = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = parseReleaseQuery(rawQuery);
    if (!parsed.ok) return releaseApiError(400, parsed.code, parsed.message);

    const registry = await getReleaseRegistry();
    if (registry.manifest.freshness.state === "unavailable") {
        return releaseApiError(503, "RELEASE_REGISTRY_UNAVAILABLE", "No validated release manifest is currently available.", { freshness: registry.manifest.freshness });
    }
    const releases = filterReleases(registry.manifest.releases, parsed.query);
    return NextResponse.json(
        {
            ok: true,
            data: { ...registry.manifest, releases, stats: { ...registry.manifest.stats, filtered: releases.length } },
            meta: { query: parsed.query, count: releases.length },
        },
        { headers: releaseApiHeaders(registry.manifest.freshness.state === "stale") },
    );
}
