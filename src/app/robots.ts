import type { MetadataRoute } from "next";
import { isProductionSite, productionSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
    if (!isProductionSite()) {
        return { rules: { userAgent: "*", disallow: "/" } };
    }

    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: ["/api/", "/login", "/admin/"],
        },
        sitemap: new URL("/sitemap.xml", productionSiteUrl).toString(),
        host: productionSiteUrl.origin,
    };
}
