import { getReleaseRegistry } from "@/lib/releases/registry";
import { productionSiteUrl } from "@/lib/site-url";

export const revalidate = 300;

function escapeXml(value: string) {
    return value.replace(/[<>&'\"]/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[character]!));
}

export async function GET() {
    const registry = await getReleaseRegistry();
    const releases = registry.manifest.releases.filter((release) => release.state === "published" || release.state === "superseded").slice(0, 50);
    const items = releases.map((release) => {
        const url = new URL(`/releases/${release.releaseId}`, productionSiteUrl).toString();
        const title = `${release.device.name} ${release.style} ${release.versions.deadZone}`;
        return `<item><title>${escapeXml(title)}</title><link>${escapeXml(url)}</link><guid isPermaLink="true">${escapeXml(url)}</guid><pubDate>${new Date(release.releasedAt || release.updatedAt).toUTCString()}</pubDate><description>${escapeXml(`${release.device.codename} • ${release.region} • ${release.state}`)}</description></item>`;
    }).join("");
    const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>DeadZone Releases</title><link>${escapeXml(productionSiteUrl.toString())}</link><description>Validated DeadZone release records with stable permalinks.</description><lastBuildDate>${new Date(registry.manifest.generatedAt).toUTCString()}</lastBuildDate>${items}</channel></rss>`;
    return new Response(xml, { status: 200, headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
