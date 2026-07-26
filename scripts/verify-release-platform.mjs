const baseUrl = (process.argv[2] || process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");

async function timed(path, options) {
    const started = performance.now();
    const response = await fetch(`${baseUrl}${path}`, options);
    const elapsed = performance.now() - started;
    const text = await response.text();
    if (elapsed > 5000) throw new Error(`${path} exceeded the 5s response budget: ${elapsed.toFixed(1)}ms`);
    if (text.length > 1_500_000) throw new Error(`${path} exceeded the 1.5MB response budget`);
    return { response, text, elapsed };
}

function json(text, path) {
    try { return JSON.parse(text); } catch { throw new Error(`${path} did not return valid JSON`); }
}

async function main() {
    const manifestResult = await timed("/api/v1/releases");
    if (manifestResult.response.status !== 200) throw new Error(`/api/v1/releases returned ${manifestResult.response.status}`);
    if (!manifestResult.response.headers.get("cache-control")) throw new Error("release API cache semantics are missing");
    const manifest = json(manifestResult.text, "/api/v1/releases");
    if (manifest?.data?.schemaVersion !== "1.0.0" || !Array.isArray(manifest?.data?.releases)) throw new Error("release manifest v1 contract is invalid");
    const ids = manifest.data.releases.map((release) => release.releaseId);
    if (new Set(ids).size !== ids.length) throw new Error("releaseId values are not unique");
    console.log(`PASS /api/v1/releases (${manifest.meta.count} records, ${manifestResult.elapsed.toFixed(1)}ms, ${manifestResult.text.length} bytes)`);

    const first = manifest.data.releases[0];
    if (first) {
        const filterResult = await timed(`/api/v1/releases?codename=${encodeURIComponent(first.device.codename)}&style=${encodeURIComponent(first.style)}`);
        const filtered = json(filterResult.text, "release filter");
        if (!filtered.data.releases.every((release) => release.device.codename === first.device.codename && release.style === first.style)) throw new Error("release filters leaked mismatched records");
        console.log("PASS release filters");

        const singleResult = await timed(`/api/v1/releases/${first.releaseId}`);
        if (singleResult.response.status !== 200 || json(singleResult.text, "single release").data.releaseId !== first.releaseId) throw new Error("single release endpoint failed");
        console.log("PASS single release endpoint");

        const pageResult = await timed(`/releases/${first.releaseId}`);
        if (pageResult.response.status !== 200 || !pageResult.text.includes("Versioned Release Record") || !pageResult.text.includes(first.releaseId)) throw new Error("release permalink failed");
        console.log("PASS release permalink");

        const deviceResult = await timed(`/downloads/${first.device.codename}`);
        if (deviceResult.response.status !== 200 || !deviceResult.text.includes("Release History")) throw new Error("device release history failed");
        console.log("PASS device release history");
    }

    const invalidFilter = await timed("/api/v1/releases?style=Experimental");
    if (invalidFilter.response.status !== 400 || json(invalidFilter.text, "invalid filter").error.code !== "INVALID_STYLE") throw new Error("invalid release filter contract failed");
    const malformedId = await timed("/api/v1/releases/bad");
    if (malformedId.response.status !== 400) throw new Error("malformed releaseId must return 400");
    const unknownId = await timed("/api/v1/releases/unknown-release-identifier-that-does-not-exist-1234567890");
    if (unknownId.response.status !== 404) throw new Error("unknown valid releaseId must return 404");
    console.log("PASS API error contracts");

    const downloads = await timed("/downloads?search=venus&sort=newest");
    if (downloads.response.status !== 200 || !downloads.text.includes("Release Intelligence") || !downloads.text.includes("Latest DeadZone releases")) throw new Error("release-first downloads UX failed");
    console.log("PASS release-first download center");

    const healthResult = await timed("/api/health");
    if (![200, 503].includes(healthResult.response.status)) throw new Error(`/api/health returned ${healthResult.response.status}`);
    const health = json(healthResult.text, "/api/health");
    if (!Array.isArray(health.services) || !health.releaseRegistry?.freshness) throw new Error("health contract is invalid");
    if (/https?:\/\//.test(JSON.stringify(health.services))) throw new Error("health response leaked a private service URL");
    console.log("PASS public health contract");

    const feed = await timed("/releases.xml");
    if (feed.response.status !== 200 || !String(feed.response.headers.get("content-type")).includes("application/rss+xml") || !feed.text.startsWith("<?xml")) throw new Error("release RSS feed contract failed");
    console.log("PASS release RSS feed");

    for (const path of ["/", "/devices", "/status", "/sitemap.xml", "/robots.txt"]) {
        const result = await timed(path);
        if (result.response.status !== 200) throw new Error(`${path} returned ${result.response.status}`);
        console.log(`PASS ${path}`);
    }
}

main().catch((error) => { console.error(`FAIL ${error.message}`); process.exit(1); });
