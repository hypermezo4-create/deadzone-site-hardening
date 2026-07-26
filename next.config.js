/** @type {import('next').NextConfig} */
const workerOrigin = (() => {
    try {
        return new URL(process.env.DEADZONE_WORKER_API_BASE || "https://medo-lite-bot.mezo-deadzone-lite.workers.dev").origin;
    } catch {
        return "https://medo-lite-bot.mezo-deadzone-lite.workers.dev";
    }
})();

const contentSecurityPolicy = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://drive.google.com",
    "font-src 'self' data:",
    `connect-src 'self' ${workerOrigin}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig = {
    poweredByHeader: false,
    reactStrictMode: true,
    async headers() {
        return [
            { source: "/:path*", headers: securityHeaders },
            {
                source: "/devices/:path*",
                headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
        ];
    },
    async redirects() {
        return [
            {
                source: "/downloadscodename=:codename",
                destination: "/downloads?codename=:codename",
                permanent: false,
            },
            {
                source: "/downloadsstyle=:style",
                destination: "/downloads?style=:style",
                permanent: false,
            },
            {
                source: "/downloadscodename=:codename&style=:style",
                destination: "/downloads?codename=:codename&style=:style",
                permanent: false,
            },
        ];
    },
};

module.exports = nextConfig;
