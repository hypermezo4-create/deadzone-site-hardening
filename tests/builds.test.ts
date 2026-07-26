import assert from "node:assert/strict";
import test from "node:test";
import {
    hasPublishedFile,
    normalizeBuildRecord,
    normalizeBuildRecords,
    sanitizeBuildForPublicResponse,
    sanitizePublicDownloadUrl,
} from "../src/lib/builds";

const baseRecord = {
    device_name: "Xiaomi Mi 11",
    device_codename: "venus",
    rom_version: "OS2.0.1.0.EUXM",
    android: "15",
    style: "Lite",
    final_zip: "DeadZone-venus.zip",
    drive_link: "https://drive.google.com/file/d/example/view",
    sha256: "a".repeat(64),
    file_size: "2.4 GB",
    updated_at: "2026-07-20T12:00:00Z",
    status: "available",
};

test("accepts a complete record from a supported device", () => {
    const build = normalizeBuildRecord(baseRecord);
    assert.ok(build);
    assert.equal(build.codename, "venus");
    assert.equal(build.style, "Lite");
    assert.equal(build.region, "EEAStable");
    assert.equal(hasPublishedFile(build), true);
});

test("rejects unknown styles instead of silently mapping them to Lite", () => {
    assert.equal(normalizeBuildRecord({ ...baseRecord, style: "Experimental" }), null);
});

test("rejects unknown explicit statuses instead of silently mapping them to Available", () => {
    assert.equal(normalizeBuildRecord({ ...baseRecord, status: "probably-ready" }), null);
});

test("rejects unsupported codenames", () => {
    assert.equal(normalizeBuildRecord({ ...baseRecord, device_codename: "definitely-not-supported" }), null);
});

test("uses deterministic fallback identifiers", () => {
    const first = normalizeBuildRecord({ ...baseRecord, id: undefined });
    const second = normalizeBuildRecord({ ...baseRecord, id: undefined });
    assert.ok(first && second);
    assert.equal(first.id, second.id);
    assert.match(first.id, /^build-/);
});

test("allows HTTPS only and rejects deceptive or untrusted hosts", () => {
    assert.equal(sanitizePublicDownloadUrl("http://drive.google.com/file/test"), "");
    assert.equal(sanitizePublicDownloadUrl("https://drive.google.com.evil.example/file/test"), "");
    assert.equal(sanitizePublicDownloadUrl("javascript:alert(1)"), "");
    assert.match(sanitizePublicDownloadUrl("https://drive.google.com/file/test"), /^https:\/\/drive\.google\.com\//);
});

test("does not publish incomplete metadata even when upstream says Available", () => {
    const build = normalizeBuildRecord({ ...baseRecord, sha256: undefined, file_size: undefined });
    assert.ok(build);
    const publicBuild = sanitizeBuildForPublicResponse(build);
    assert.equal(publicBuild.status, "Metadata Incomplete");
    assert.equal(publicBuild.sha256, undefined);
    assert.equal(publicBuild.fileSize, undefined);
    assert.equal(hasPublishedFile(publicBuild), false);
});

test("reports rejected upstream records", () => {
    const result = normalizeBuildRecords([baseRecord, { ...baseRecord, style: "Unknown" }, null]);
    assert.equal(result.builds.length, 1);
    assert.equal(result.rejectedCount, 2);
});
