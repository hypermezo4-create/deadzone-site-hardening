import { NextRequest, NextResponse } from "next/server";
import { resolveWebsiteBuilds, type PublicBuildsResponse } from "@/lib/builds";

export const revalidate = 300;

function unavailableResponse(): PublicBuildsResponse {
    return {
        ok: false,
        builds: [],
        source: "unavailable",
        rejectedCount: 0,
        error: "upstream_unavailable",
    };
}

export async function GET(request: NextRequest) {
    const codename = request.nextUrl.searchParams.get("codename")?.trim().toLowerCase() || null;

    try {
        const result = await resolveWebsiteBuilds(codename);
        return NextResponse.json(result, {
            status: result.ok || result.source === "fallback" ? 200 : 503,
            headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
        });
    } catch {
        return NextResponse.json(unavailableResponse(), { status: 503 });
    }
}
