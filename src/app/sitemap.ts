import type { MetadataRoute } from "next";
import { supportedDevices } from "@/data/supported-devices";
import { getReleaseRegistry } from "@/lib/releases/registry";
import { productionSiteUrl } from "@/lib/site-url";

const routes = ["", "/downloads", "/devices", "/gallery", "/premium", "/community", "/contact", "/about", "/faq", "/guide", "/status", "/privacy-policy", "/terms-of-service"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const registry = await getReleaseRegistry();
    const staticRoutes = routes.map((route) => ({
        url: new URL(route || "/", productionSiteUrl).toString(),
        changeFrequency: route === "" ? ("weekly" as const) : ("monthly" as const),
        priority: route === "" ? 1 : route === "/downloads" ? 0.9 : 0.7,
    }));
    const deviceRoutes = supportedDevices.map((device) => {
        const latest = registry.manifest.releases.find((release) => release.device.codename === device.codename && release.latest);
        return {
            url: new URL(`/downloads/${device.codename}`, productionSiteUrl).toString(),
            ...(latest?.updatedAt ? { lastModified: new Date(latest.updatedAt) } : {}),
            changeFrequency: "weekly" as const,
            priority: 0.6,
        };
    });
    const releaseRoutes = registry.manifest.releases
        .filter((release) => release.state === "published" || release.state === "superseded")
        .map((release) => ({
            url: new URL(`/releases/${release.releaseId}`, productionSiteUrl).toString(),
            lastModified: new Date(release.updatedAt),
            changeFrequency: "monthly" as const,
            priority: release.recommended ? 0.8 : 0.55,
        }));
    return [...staticRoutes, ...deviceRoutes, ...releaseRoutes];
}
