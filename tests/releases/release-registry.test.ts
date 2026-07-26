import assert from "node:assert/strict";
import test from "node:test";
import type { BuildItem } from "../../src/types";
import { getReleaseRegistry, resetReleaseRegistryCache } from "../../src/lib/releases/registry";

const validBuild: BuildItem = {
    id: "release-source",
    deviceName: "Xiaomi 11",
    codename: "venus",
    romVersion: "OS2.0.1.0.EUXM",
    deadZoneVersion: "v1.10",
    androidVersion: "15",
    hyperOsVersion: "OS2",
    region: "EEAStable",
    filename: "DeadZone-venus.zip",
    fileSize: "2.4 GB",
    sha256: "a".repeat(64),
    downloadUrl: "https://drive.google.com/file/d/example/view",
    updatedAt: "2026-07-20T12:00:00.000Z",
    style: "Lite",
    status: "Available",
};

test("fresh manifest uses schema v1 and records sync metadata", async () => {
    resetReleaseRegistryCache();
    const result = await getReleaseRegistry({
        now: () => new Date("2026-07-22T00:00:00.000Z"),
        loader: async () => ({ ok: true, builds: [validBuild], source: "remote", rejectedCount: 2 }),
    });
    assert.equal(result.ok, true);
    assert.equal(result.manifest.schemaVersion, "1.0.0");
    assert.equal(result.manifest.freshness.state, "fresh");
    assert.equal(result.manifest.stats.total, 1);
    assert.equal(result.manifest.stats.rejectedBuilds, 2);
    assert.equal(result.manifest.releases[0].recommended, true);
});

test("upstream failure serves explicit last-known-good stale manifest", async () => {
    resetReleaseRegistryCache();
    await getReleaseRegistry({
        now: () => new Date("2026-07-22T00:00:00.000Z"),
        loader: async () => ({ ok: true, builds: [validBuild], source: "remote", rejectedCount: 0 }),
    });
    const stale = await getReleaseRegistry({
        forceRefresh: true,
        now: () => new Date("2026-07-22T00:10:00.000Z"),
        loader: async () => ({ ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "upstream_unavailable" }),
    });
    assert.equal(stale.ok, false);
    assert.equal(stale.manifest.source, "last-known-good");
    assert.equal(stale.manifest.freshness.state, "stale");
    assert.equal(stale.manifest.freshness.ageSeconds, 600);
    assert.equal(stale.manifest.releases.length, 1);
});

test("no cache and source failure returns unavailable without invented releases", async () => {
    resetReleaseRegistryCache();
    const result = await getReleaseRegistry({
        bypassCache: true,
        now: () => new Date("2026-07-22T00:00:00.000Z"),
        loader: async () => ({ ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "invalid_response" }),
    });
    assert.equal(result.manifest.freshness.state, "unavailable");
    assert.equal(result.manifest.releases.length, 0);
    assert.equal(result.manifest.freshness.reason, "invalid_response");
});
