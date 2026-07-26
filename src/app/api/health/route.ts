import { NextResponse } from "next/server";
import { getPublicHealth } from "@/lib/releases/health";

export const revalidate = 60;

export async function GET() {
    const health = await getPublicHealth();
    return NextResponse.json(health, {
        status: health.status === "unavailable" ? 503 : 200,
        headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
}
