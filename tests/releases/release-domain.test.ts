import assert from "node:assert/strict";
import test from "node:test";
import type { BuildItem } from "../../src/types";
import { createReleaseId } from "../../src/lib/releases/release-id";
import { compareVersions } from "../../src/lib/releases/version";
import { applyReleaseLifecycle, buildToRelease } from "../../src/lib/releases/transform";
import { filterReleases, parseReleaseQuery } from "../../src/lib/releases/query";

function build(overrides: Partial<BuildItem> = {}): BuildItem {
    return {
        id: "source-1",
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
        ...overrides,
    };
}

test("releaseId is deterministic and ignores mutable metadata updates", () => {
    const first = createReleaseId(build());
    const second = createReleaseId(build({ fileSize: "2.5 GB", sha256: "b".repeat(64), updatedAt: "2026-07-21T12:00:00.000Z" }));
    assert.equal(first, second);
    assert.match(first, /^venus-lite-/);
});

test("releaseId changes for a different source release identity", () => {
    assert.notEqual(createReleaseId(build()), createReleaseId(build({ id: "source-2", romVersion: "OS2.0.2.0.EUXM" })));
});

test("version comparison handles v1.10 as newer than v1.9", () => {
    assert.ok(compareVersions("v1.10", "v1.9") > 0);
    assert.equal(compareVersions("v1.06", "v1.6"), 0);
});

test("incomplete integrity metadata stays processing and is not recommended", () => {
    const release = buildToRelease(build({ sha256: undefined, fileSize: undefined, status: "Metadata Incomplete" }), "2026-07-22T00:00:00.000Z");
    assert.equal(release.state, "processing");
    assert.equal(release.file, undefined);
    assert.equal(release.warnings.some((warning) => warning.severity === "blocking"), true);
    assert.equal(applyReleaseLifecycle([release])[0].recommended, false);
});

test("latest, supersession, and recommendation are deterministic", () => {
    const older = buildToRelease(build({ id: "old", deadZoneVersion: "v1.9", updatedAt: "2026-06-01T00:00:00.000Z" }), "2026-07-22T00:00:00.000Z");
    const newer = buildToRelease(build({ id: "new", deadZoneVersion: "v1.10", updatedAt: "2026-07-01T00:00:00.000Z" }), "2026-07-22T00:00:00.000Z");
    const releases = applyReleaseLifecycle([older, newer]);
    const latest = releases.find((release) => release.latest)!;
    const previous = releases.find((release) => !release.latest)!;
    assert.equal(latest.sourceBuildId, "new");
    assert.equal(latest.recommended, true);
    assert.equal(latest.supersedes, previous.releaseId);
    assert.equal(previous.state, "superseded");
    assert.equal(previous.supersededBy, latest.releaseId);
});

test("release date breaks ties before platform-specific ROM numbering", () => {
    const olderMiui = buildToRelease(build({ id: "miui", romVersion: "V14.0.9.0.EUXM", updatedAt: "2026-06-01T00:00:00.000Z" }), "2026-07-22T00:00:00.000Z");
    const newerHyperOs = buildToRelease(build({ id: "hyperos", romVersion: "OS2.0.1.0.EUXM", updatedAt: "2026-07-01T00:00:00.000Z" }), "2026-07-22T00:00:00.000Z");
    const latest = applyReleaseLifecycle([olderMiui, newerHyperOs]).find((release) => release.latest)!;
    assert.equal(latest.sourceBuildId, "hyperos");
});

test("withdrawn releases never become latest or recommended", () => {
    const published = buildToRelease(build({ id: "published" }), "2026-07-22T00:00:00.000Z");
    const withdrawn = { ...buildToRelease(build({ id: "withdrawn", updatedAt: "2026-07-25T00:00:00.000Z" }), "2026-07-25T00:00:00.000Z"), state: "withdrawn" as const };
    const releases = applyReleaseLifecycle([published, withdrawn]);
    assert.equal(releases.find((release) => release.sourceBuildId === "withdrawn")?.latest, false);
    assert.equal(releases.find((release) => release.sourceBuildId === "withdrawn")?.recommended, false);
});

test("query parser rejects malformed filters and supports versioned filters", () => {
    assert.deepEqual(parseReleaseQuery({ style: "Experimental" }), { ok: false, code: "INVALID_STYLE", message: "style must be one of: Lite, GamingPlus, Legend, Ninja." });
    assert.equal(parseReleaseQuery({ latest: "maybe" }).ok, false);
    const parsed = parseReleaseQuery({ codename: "VENUS", style: "Lite", latest: "1", limit: "10" });
    assert.equal(parsed.ok, true);
    if (parsed.ok) assert.deepEqual(parsed.query, { codename: "venus", style: "Lite", latest: true, limit: 10 });
});

test("filtering searches versions and preserves deterministic sort", () => {
    const older = buildToRelease(build({ id: "a", deadZoneVersion: "v1.9", updatedAt: "2026-06-01T00:00:00.000Z" }), "2026-07-22T00:00:00.000Z");
    const newer = buildToRelease(build({ id: "b", deadZoneVersion: "v1.10", updatedAt: "2026-07-01T00:00:00.000Z" }), "2026-07-22T00:00:00.000Z");
    const releases = applyReleaseLifecycle([older, newer]);
    const result = filterReleases(releases, { search: "v1.10", sort: "newest" });
    assert.equal(result.length, 1);
    assert.equal(result[0].sourceBuildId, "b");
});
