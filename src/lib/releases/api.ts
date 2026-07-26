import { NextResponse } from "next/server";

export function releaseApiError(status: number, code: string, message: string, details?: Record<string, unknown>) {
    return NextResponse.json(
        { ok: false, error: { code, message, ...(details ? { details } : {}) } },
        { status, headers: { "Cache-Control": "no-store" } },
    );
}

export function releaseApiHeaders(stale: boolean) {
    return {
        "Cache-Control": stale
            ? "public, s-maxage=60, stale-while-revalidate=300"
            : "public, s-maxage=300, stale-while-revalidate=600",
        "X-DeadZone-Data-State": stale ? "stale" : "fresh",
    };
}
