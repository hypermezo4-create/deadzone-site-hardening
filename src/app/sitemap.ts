import type { MetadataRoute } from "next";
import { supportedDevices } from "@/data/supported-devices";
import { productionSiteUrl } from "@/lib/site-url";

const routes = [
    "",
    "/downloads",
    "/devices",
    "/gallery",
    "/premium",
    "/community",
    "/contact",
    "/about",
    "/faq",
    "/guide",
    "/status",
    "/privacy-policy",
    "/terms-of-service",
];

export default function sitemap(): MetadataRoute.Sitemap {
    const generatedAt = new Date();
    const staticRoutes = routes.map((route) => ({
        url: new URL(route || "/", productionSiteUrl).toString(),
        lastModified: generatedAt,
        changeFrequency: route === "" ? ("weekly" as const) : ("monthly" as const),
        priority: route === "" ? 1 : route === "/downloads" ? 0.9 : 0.7,
    }));
    const deviceRoutes = supportedDevices.map((device) => ({
        url: new URL(`/downloads/${device.codename}`, productionSiteUrl).toString(),
        lastModified: generatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
    }));
    return [...staticRoutes, ...deviceRoutes];
}
