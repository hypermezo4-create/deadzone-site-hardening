const baseUrl = (process.argv[2] || process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
const forbiddenDemoValues = [
    "https://drive.google.com/file/d/api/view",
    "https://example.com/changelog/api",
    "2222222222222222222222222222222222222222222222222222222222222222",
    "OS3.0.123.0",
    "DeadZoneLite_v1.06_ZIRCON_OS3.0.123.0_Global-A16.zip",
    "DeadZone-zircon-Lite-v3.2.zip",
];

const checks = [
    {
        path: "/downloads",
        status: 200,
        includes: ["DeadZone Download Center", "Supported Devices", "Active Devices", "Premium Styles", "Search by device name, alias, or codename", "Copy Command", "Open Details"],
    },
    { path: "/downloads?codename=zircon", status: 200, includes: ["zircon", "Redmi Note 13 Pro+ 5G"] },
    { path: "/downloads?style=Lite", status: 200, includes: ["Lite", "Copy Command"] },
    { path: "/downloads?codename=venus", status: 200, includes: ["venus", "Xiaomi 11"] },
    { path: "/downloads/zircon", status: 200, includes: ["Redmi Note 13 Pro+ 5G", "zircon", "Available DeadZone Builds", "Copy Command", "Back to Download Center", "v1.06", "Request on Telegram"] },
    { path: "/downloads/dada", status: 200, includes: ["Xiaomi 15", "dada", "Request on Telegram", "v1.06"] },
    { path: "/downloads/not-a-real-device", status: 404, includes: [] },
];

function assertPublicBuild(build) {
    const allowedStyles = new Set(["Lite", "GamingPlus", "Legend", "Ninja"]);
    const allowedStatuses = new Set(["Available", "Coming Soon", "Building", "Failed", "Processing Metadata", "Upload Pending", "Metadata Incomplete", "ROM Link Available"]);
    if (!allowedStyles.has(build.style)) throw new Error(`unexpected build style: ${build.style}`);
    if (!allowedStatuses.has(build.status)) throw new Error(`unexpected build status: ${build.status}`);
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(build.codename || "")) throw new Error(`invalid codename: ${build.codename}`);
    if (build.downloadUrl) {
        const url = new URL(build.downloadUrl);
        if (url.protocol !== "https:" || (url.hostname !== "drive.google.com" && !url.hostname.endsWith(".drive.google.com"))) {
            throw new Error(`untrusted public download URL: ${build.downloadUrl}`);
        }
    }
    const complete = Boolean(build.downloadUrl && build.filename && build.sha256 && build.fileSize);
    if (build.status === "Available" && !complete) throw new Error(`Available build lacks complete metadata: ${build.id}`);
    if (build.sha256 && !/^[a-f0-9]{64}$/.test(build.sha256)) throw new Error(`invalid SHA256: ${build.id}`);
}

async function verifyRoute({ path, status, includes }) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
    if (response.status !== status) throw new Error(`${path} returned ${response.status}; expected ${status}`);
    const html = await response.text();
    for (const expected of includes) {
        if (!html.includes(expected)) throw new Error(`${path} is missing expected content: ${expected}`);
    }
    for (const forbidden of forbiddenDemoValues) {
        if (html.includes(forbidden)) throw new Error(`${path} contains forbidden demo metadata: ${forbidden}`);
    }
    if (html.includes('href="/downloadscodename=') || html.includes('href="/downloadsstyle=')) {
        throw new Error(`${path} contains malformed download routes`);
    }
    if ((path === "/downloads/zircon" || path === "/downloads/dada") && !html.includes('href="https://t.me/MohamedMezo1"')) {
        throw new Error(`${path} is missing the centralized official request link`);
    }
    console.log(`PASS ${path} (${status})`);
}

async function main() {
    const apiResponse = await fetch(`${baseUrl}/api/builds`);
    if (![200, 503].includes(apiResponse.status)) throw new Error(`/api/builds returned ${apiResponse.status}`);
    const apiPayload = await apiResponse.json();
    if (typeof apiPayload?.ok !== "boolean" || !Array.isArray(apiPayload?.builds)) {
        throw new Error("/api/builds response contract is invalid");
    }
    if (!Number.isInteger(apiPayload.rejectedCount) || apiPayload.rejectedCount < 0) {
        throw new Error("/api/builds rejectedCount contract is invalid");
    }
    for (const build of apiPayload.builds) assertPublicBuild(build);
    const serializedPayload = JSON.stringify(apiPayload);
    for (const forbidden of forbiddenDemoValues) {
        if (serializedPayload.includes(forbidden)) throw new Error(`/api/builds contains forbidden demo metadata: ${forbidden}`);
    }
    console.log(`PASS /api/builds (${apiResponse.status}, ${apiPayload.builds.length} validated records)`);

    for (const check of checks) await verifyRoute(check);
}

main().catch((error) => {
    console.error(`FAIL ${error.message}`);
    process.exit(1);
});
