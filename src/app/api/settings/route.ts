import { NextResponse } from "next/server";
import dataClient from "@/lib/data-client";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const configs = await dataClient.siteConfig.findMany();
        const configMap = configs.reduce<Record<string, unknown>>((accumulator, current) => {
            const key = typeof current.key === "string" ? current.key : "";
            if (key) accumulator[key] = current.value;
            return accumulator;
        }, {});
        return NextResponse.json(configMap);
    } catch {
        return NextResponse.json({ error: "Private settings are unavailable in the public website build." }, { status: 503 });
    }
}
