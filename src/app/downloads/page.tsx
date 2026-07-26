import type { Metadata } from "next";
import { DownloadsPageClient } from "@/components/downloads-page-client";
import { ReleaseCatalog } from "@/components/releases/release-catalog";
import { resolveWebsiteBuilds } from "@/lib/builds";
import { filterReleases, parseReleaseQuery } from "@/lib/releases/query";
import { getReleaseRegistry } from "@/lib/releases/registry";

export const revalidate = 300;

export const metadata: Metadata = {
    title: "Download Center",
    description:
        "Browse DeadZone supported devices by name, codename, category, and style. Open a device page to view build status and ROM metadata.",
    alternates: { canonical: "/downloads" },
};

export default async function DownloadsPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const resolved = await searchParams;
    const rawCodename = Array.isArray(resolved.codename) ? resolved.codename[0] : resolved.codename;
    const rawStyle = Array.isArray(resolved.style) ? resolved.style[0] : resolved.style;
    const initialCodename = String(rawCodename || "").trim().toLowerCase();
    const style = String(rawStyle || "").trim();
    const initialStyle = style === "Lite" || style === "GamingPlus" || style === "Legend" || style === "Ninja" ? style : "All";
    const [buildResponse, registry] = await Promise.all([resolveWebsiteBuilds(), getReleaseRegistry()]);
    const parsedReleaseQuery = parseReleaseQuery(resolved);
    const releaseQuery = parsedReleaseQuery.ok ? parsedReleaseQuery.query : {};
    const releases = filterReleases(registry.manifest.releases, releaseQuery);

    return (
        <DownloadsPageClient
            releaseCatalog={<ReleaseCatalog manifest={registry.manifest} releases={releases} query={releaseQuery} />}
            initialCodename={initialCodename}
            initialStyle={initialStyle}
            builds={buildResponse.builds}
            catalogAvailable={buildResponse.ok}
            rejectedCount={buildResponse.rejectedCount}
        />
    );
}
