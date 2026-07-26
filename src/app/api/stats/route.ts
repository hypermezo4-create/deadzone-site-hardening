import { NextResponse } from "next/server";
import { supportedDevices } from "@/data/supported-devices";

export const revalidate = 3600;

export async function GET() {
    return NextResponse.json({
        devices: supportedDevices.length,
        activeUsers: null,
        note: "Active-user analytics are not publicly measured by this website.",
    });
}
