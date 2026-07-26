import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DownloadDeviceDetailClient } from "@/components/download-device-detail-client";
import { findSupportedDeviceRecord, supportedDevices } from "@/data/supported-devices";
import { getDeadZoneVersion } from "@/lib/deadzone-version";
import { resolveWebsiteBuilds } from "@/lib/builds";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
    return supportedDevices.map((device) => ({ codename: device.codename }));
}

export async function generateMetadata({ params }: { params: Promise<{ codename: string }> }): Promise<Metadata> {
    const { codename: rawCodename } = await params;
    const codename = rawCodename.trim().toLowerCase();
    const device = findSupportedDeviceRecord(codename);

    if (!device) {
        return {
            title: "Device Not Found",
            robots: { index: false, follow: false },
        };
    }

    return {
        title: `${device.name} Downloads`,
        description: `View DeadZone build status, ROM metadata, checksums, and request options for ${device.name} (${device.codename}).`,
        alternates: { canonical: `/downloads/${device.codename}` },
        openGraph: {
            title: `${device.name} | DeadZone Downloads`,
            description: `DeadZone ROM catalog for ${device.name} (${device.codename}).`,
            url: `/downloads/${device.codename}`,
        },
    };
}

export default async function DownloadDeviceDetailPage({ params }: { params: Promise<{ codename: string }> }) {
    const { codename: rawCodename } = await params;
    const codename = rawCodename.trim().toLowerCase();
    const device = findSupportedDeviceRecord(codename);
    if (!device) notFound();

    const buildResponse = await resolveWebsiteBuilds(codename);
    const builds = buildResponse.builds.filter((build) => build.codename === codename);

    return (
        <DownloadDeviceDetailClient
            device={device}
            builds={builds}
            deadZoneVersion={getDeadZoneVersion()}
            catalogAvailable={buildResponse.ok}
            rejectedCount={buildResponse.rejectedCount}
        />
    );
}
