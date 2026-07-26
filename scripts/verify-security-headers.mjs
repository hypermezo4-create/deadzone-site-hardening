import assert from "node:assert/strict";
import nextConfig from "../next.config.js";

const requiredHeaders = [
    "content-security-policy",
    "strict-transport-security",
    "x-content-type-options",
    "x-frame-options",
    "referrer-policy",
    "permissions-policy",
];

async function verifyConfiguredHeaders() {
    const entries = await nextConfig.headers();
    const root = entries.find((entry) => entry.source === "/:path*");
    assert.ok(root, "global security header rule is missing");
    const names = new Set(root.headers.map((header) => header.key.toLowerCase()));
    for (const name of requiredHeaders) assert.ok(names.has(name), `configured header missing: ${name}`);
    const csp = root.headers.find((header) => header.key.toLowerCase() === "content-security-policy")?.value || "";
    for (const directive of ["default-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'"]) {
        assert.ok(csp.includes(directive), `CSP directive missing: ${directive}`);
    }
}

async function verifyLiveHeaders(baseUrl) {
    const response = await fetch(baseUrl, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 200, `unexpected root status: ${response.status}`);
    for (const name of requiredHeaders) assert.ok(response.headers.get(name), `live header missing: ${name}`);
    assert.equal(response.headers.get("x-powered-by"), null, "X-Powered-By must be disabled");
}

await verifyConfiguredHeaders();
const baseUrl = process.argv[2] || process.env.BASE_URL;
if (baseUrl) await verifyLiveHeaders(baseUrl);
console.log(baseUrl ? "Security header configuration and live response verified." : "Security header configuration verified.");
