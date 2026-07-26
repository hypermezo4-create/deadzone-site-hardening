import type { Metadata } from "next";
import { DownloadsPageClient } from "@/components/downloads-page-client";
import { resolveWebsiteBuilds } from "@/lib/builds";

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
    searchParams: Promise<{ codename?: string | string[]; style?: string | string[] }>;
}) {
    const resolved = await searchParams;
    const rawCodename = Array.isArray(resolved.codename) ? resolved.codename[0] : resolved.codename;
    const rawStyle = Array.isArray(resolved.style) ? resolved.style[0] : resolved.style;
    const initialCodename = String(rawCodename || "").trim().toLowerCase();
    const style = String(rawStyle || "").trim();
    const initialStyle = style === "Lite" || style === "GamingPlus" || style === "Legend" || style === "Ninja" ? style : "All";
    const buildResponse = await resolveWebsiteBuilds();

    return (
        <DownloadsPageClient
            initialCodename={initialCodename}
            initialStyle={initialStyle}
            builds={buildResponse.builds}
            catalogAvailable={buildResponse.ok}
            rejectedCount={buildResponse.rejectedCount}
        />
    );
}
