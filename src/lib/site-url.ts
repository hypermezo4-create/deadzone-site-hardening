export const productionSiteUrl = new URL("https://deadzone.web.id");

function normalizeUrl(rawUrl?: string | null) {
    if (!rawUrl) return null;
    const value = rawUrl.trim();
    if (!value) return null;
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;

    try {
        const parsed = new URL(withProtocol);
        if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") return null;
        return parsed;
    } catch {
        return null;
    }
}

export function resolveSiteUrl() {
    return normalizeUrl(process.env.NEXT_PUBLIC_SITE_URL) ?? productionSiteUrl;
}

export function isProductionSite() {
    return resolveSiteUrl().origin === productionSiteUrl.origin && process.env.VERCEL_ENV !== "preview";
}
