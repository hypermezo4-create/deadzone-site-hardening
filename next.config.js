/** @type {import('next').NextConfig} */
const securityHeaders = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
    poweredByHeader: false,
    async headers() {
        return [
            {
                source: "/:path*",
                headers: securityHeaders,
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
