import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DownloadDeviceDetailClient } from "@/components/download-device-detail-client";
import { ReleaseCard } from "@/components/releases/release-card";
import { SectionHeader } from "@/components/ui/deadzone";
import { findSupportedDeviceRecord, supportedDevices } from "@/data/supported-devices";
import { getDeadZoneVersion } from "@/lib/deadzone-version";
import { resolveWebsiteBuilds } from "@/lib/builds";
import { filterReleases } from "@/lib/releases/query";
import { getReleaseRegistry } from "@/lib/releases/registry";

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

    const [buildResponse, registry] = await Promise.all([resolveWebsiteBuilds(codename), getReleaseRegistry()]);
    const builds = buildResponse.builds.filter((build) => build.codename === codename);
    const releases = filterReleases(registry.manifest.releases, { codename, sort: "newest" });
    const releaseHistory = releases.length ? (
        <section className="mt-10">
            <SectionHeader eyebrow="Release History" title="Versioned DeadZone release records" description="Latest, superseded, processing, and historical records for this exact codename." />
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{releases.slice(0, 12).map((release) => <ReleaseCard key={release.releaseId} release={release} />)}</div>
        </section>
    ) : null;

    return (
        <DownloadDeviceDetailClient
            releaseHistory={releaseHistory}
            device={device}
            builds={builds}
            deadZoneVersion={getDeadZoneVersion()}
            catalogAvailable={buildResponse.ok}
            rejectedCount={buildResponse.rejectedCount}
        />
    );
}
