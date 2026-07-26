import { NextResponse } from "next/server";
import { findSupportedDevice } from "@/data/devices";
import { hasPublishedFile, resolveWebsiteBuilds } from "@/lib/builds";
import { getDeadZoneVersion } from "@/lib/deadzone-version";

export const revalidate = 300;

export async function GET(_request: Request, { params }: { params: Promise<{ codename: string }> }) {
    const { codename: rawCodename } = await params;
    const codename = rawCodename.trim().toLowerCase();
    if (!findSupportedDevice(codename)) return NextResponse.json({ error: "Device not found" }, { status: 404 });

    const result = await resolveWebsiteBuilds(codename);
    const deadZoneVersion = getDeadZoneVersion();
    const roms = result.builds.map((build) => ({
        id: build.id,
        flavor: build.style,
        version: build.romVersion,
        deadZoneVersion: build.deadZoneVersion || deadZoneVersion,
        androidVersion: build.androidVersion,
        hyperOsVersion: build.hyperOsVersion,
        status: build.status,
        downloadUrl: hasPublishedFile(build) ? build.downloadUrl : undefined,
        fileName: hasPublishedFile(build) ? build.filename : undefined,
        sha256: hasPublishedFile(build) ? build.sha256 : undefined,
        fileSize: hasPublishedFile(build) ? build.fileSize : undefined,
        releaseDate: build.updatedAt,
    }));

    return NextResponse.json({ ok: result.ok, source: result.source, roms }, { status: result.ok ? 200 : 503 });
}
