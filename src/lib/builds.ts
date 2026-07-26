import { findSupportedDeviceRecord } from "@/data/supported-devices";
import type { BuildItem } from "@/types";

export const publicBuilds: BuildItem[] = [];

const BUILD_API_TIMEOUT_MS = 8_000;
const MAX_BUILD_PAYLOAD_BYTES = 1_000_000;
const DEFAULT_DEADZONE_VERSION = "v1.06";
const DEFAULT_DOWNLOAD_HOSTS = ["drive.google.com"];
const DEFAULT_CHANGELOG_HOSTS = ["drive.google.com", "t.me"];

const validStyles = new Set<BuildItem["style"]>(["Lite", "GamingPlus", "Legend", "Ninja"]);
const validStatuses = new Set<BuildItem["status"]>([
    "Available",
    "Coming Soon",
    "Building",
    "Failed",
    "Processing Metadata",
    "Upload Pending",
    "Metadata Incomplete",
    "ROM Link Available",
]);

export type PublicBuildsResponse = {
    ok: boolean;
    builds: BuildItem[];
    source: "remote" | "fallback" | "unavailable";
    rejectedCount: number;
    error?: "unconfigured" | "upstream_unavailable" | "invalid_response";
};

type RawBuild = Record<string, unknown>;

type NormalizedCollection = {
    builds: BuildItem[];
    rejectedCount: number;
};

function readString(input: RawBuild, keys: string[]) {
    for (const key of keys) {
        const value = input[key];
        if (typeof value === "string" && value.trim()) return value.trim();
        if (typeof value === "number" && Number.isFinite(value)) return String(value);
    }
    return "";
}

function configuredHosts(envName: string, defaults: string[]) {
    const configured = String(process.env[envName] || "")
        .split(",")
        .map((host) => host.trim().toLowerCase())
        .filter(Boolean);
    return new Set([...defaults, ...configured]);
}

function isTrustedHost(hostname: string, allowedHosts: Set<string>) {
    const normalized = hostname.toLowerCase().replace(/\.$/, "");
    return Array.from(allowedHosts).some((allowed) => normalized === allowed || normalized.endsWith(`.${allowed}`));
}

function sanitizeTrustedUrl(value: unknown, allowedHosts: Set<string>) {
    const raw = typeof value === "string" ? value.trim() : "";
    if (!raw || raw.length > 2_048) return "";

    try {
        const parsed = new URL(raw);
        if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
        if (!isTrustedHost(parsed.hostname, allowedHosts)) return "";
        parsed.hash = "";
        return parsed.toString();
    } catch {
        return "";
    }
}

function normalizeCodename(value: unknown) {
    const codename = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(codename)) return "";
    return findSupportedDeviceRecord(codename) ? codename : "";
}

function normalizeStyle(value: unknown): BuildItem["style"] | null {
    const normalized = typeof value === "string" ? value.trim().toLowerCase().replace(/[\s_-]+/g, "") : "";
    const mapped = normalized === "deadzonelite" || normalized === "lite"
        ? "Lite"
        : normalized === "gamingplus"
            ? "GamingPlus"
            : normalized === "legend"
                ? "Legend"
                : normalized === "ninja"
                    ? "Ninja"
                    : null;
    return mapped && validStyles.has(mapped) ? mapped : null;
}

function normalizeStatus(value: unknown, fields: { downloadUrl: string; filename: string; sha256: string; fileSize: string }) {
    const normalized = typeof value === "string"
        ? value.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ")
        : "";

    const mapped: BuildItem["status"] | null = normalized === "available" || normalized === "ready"
        ? "Available"
        : normalized === "coming soon" || normalized === "planned"
            ? "Coming Soon"
            : normalized === "building" || normalized === "in progress"
                ? "Building"
                : normalized === "failed" || normalized === "broken"
                    ? "Failed"
                    : normalized === "processing metadata"
                        ? "Processing Metadata"
                        : normalized === "upload pending"
                            ? "Upload Pending"
                            : normalized === "rom link available"
                                ? "ROM Link Available"
                                : normalized === "metadata incomplete" || normalized === "uploaded, verifying metadata"
                                    ? "Metadata Incomplete"
                                    : null;

    if (normalized && (!mapped || !validStatuses.has(mapped))) return null;
    if (mapped) return mapped;
    if (fields.downloadUrl && fields.filename && (!fields.sha256 || !fields.fileSize)) return "Metadata Incomplete";
    if (fields.downloadUrl) return "ROM Link Available";
    if (fields.filename) return "Upload Pending";
    return "Coming Soon";
}

function stableHash(value: string) {
    let hash = 2_166_136_261;
    for (let index = 0; index < value.length; index += 1) {
        hash ^= value.charCodeAt(index);
        hash = Math.imul(hash, 16_777_619);
    }
    return (hash >>> 0).toString(36);
}

function sanitizeId(value: unknown) {
    const raw = typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
    return /^[a-zA-Z0-9._:-]{1,100}$/.test(raw) ? raw : "";
}

export function deriveHyperOsVersion(value: string | undefined) {
    const text = String(value || "").trim();
    if (!text) return "";
    const osMatch = text.match(/^(OS[1-9])(?:[.\s]|$)/i);
    if (osMatch?.[1]) return osMatch[1].toUpperCase();
    if (/^V14/i.test(text)) return "MIUI 14";
    return "";
}

export function deriveRegion(value: string | undefined, romVersion?: string | undefined) {
    const knownRegions = new Set([
        "ChinaStable", "EEAStable", "GlobalStable", "IndiaStable", "RussiaStable", "TurkeyStable", "TaiwanStable", "IndonesiaStable", "Unknown",
    ]);
    const direct = String(value || "").trim();
    if (knownRegions.has(direct)) return direct;

    const normalizedRom = String(romVersion || "").trim().toUpperCase();
    if (normalizedRom.endsWith("CNXM")) return "ChinaStable";
    if (normalizedRom.endsWith("EUXM")) return "EEAStable";
    if (normalizedRom.endsWith("MIXM")) return "GlobalStable";
    if (normalizedRom.endsWith("INXM")) return "IndiaStable";
    if (normalizedRom.endsWith("RUXM")) return "RussiaStable";
    if (normalizedRom.endsWith("TRXM")) return "TurkeyStable";
    if (normalizedRom.endsWith("TWXM")) return "TaiwanStable";
    if (normalizedRom.endsWith("IDXM")) return "IndonesiaStable";
    return "Unknown";
}

export function sanitizePublicDownloadUrl(value: string | undefined) {
    return sanitizeTrustedUrl(value, configuredHosts("DEADZONE_DOWNLOAD_ALLOWED_HOSTS", DEFAULT_DOWNLOAD_HOSTS));
}

export function sanitizePublicChangelogUrl(value: string | undefined) {
    return sanitizeTrustedUrl(value, configuredHosts("DEADZONE_CHANGELOG_ALLOWED_HOSTS", DEFAULT_CHANGELOG_HOSTS));
}

export function sanitizePublicFilename(value: string | undefined) {
    const filename = String(value || "").trim();
    if (!filename || filename.length > 255 || /[\\/\0-\x1f\x7f]/.test(filename)) return "";
    return filename.toLowerCase().endsWith(".zip") ? filename : "";
}

export function sanitizePublicSha256(value: string | undefined) {
    const normalized = String(value || "").trim().toLowerCase();
    return /^[a-f0-9]{64}$/.test(normalized) ? normalized : "";
}

export function sanitizePublicFileSize(value: string | number | undefined) {
    if (typeof value === "number") {
        return Number.isSafeInteger(value) && value > 0 ? `${value} B` : "";
    }
    const normalized = String(value || "").trim().replace(/\s+/g, " ");
    return /^(?:\d{1,12})(?:\.\d{1,3})? (?:B|KB|MB|GB|TB|KiB|MiB|GiB|TiB)$/.test(normalized) ? normalized : "";
}

function sanitizeTimestamp(value: unknown) {
    const raw = typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
    if (!raw) return "";
    const timestamp = new Date(raw);
    return Number.isNaN(timestamp.getTime()) ? "" : timestamp.toISOString();
}

export function normalizeBuildRecord(input: unknown): BuildItem | null {
    if (!input || typeof input !== "object" || Array.isArray(input)) return null;
    const raw = input as RawBuild;
    const codename = normalizeCodename(readString(raw, ["codename", "device_codename"]));
    const style = normalizeStyle(raw.style);
    if (!codename || !style) return null;

    const device = findSupportedDeviceRecord(codename);
    if (!device) return null;

    const romVersion = readString(raw, ["romVersion", "rom", "rom_version"]) || undefined;
    const filename = sanitizePublicFilename(readString(raw, ["filename", "final_zip"]));
    const downloadUrl = sanitizePublicDownloadUrl(readString(raw, ["downloadUrl", "download", "drive_link"]));
    const changelogUrl = sanitizePublicChangelogUrl(readString(raw, ["changelogUrl", "changelog", "changelog_link"]));
    const sha256 = sanitizePublicSha256(readString(raw, ["sha256", "hash", "checksum"]));
    const fileSize = sanitizePublicFileSize(raw.fileSize as string | number | undefined)
        || sanitizePublicFileSize(raw.file_size as string | number | undefined)
        || sanitizePublicFileSize(raw.size as string | number | undefined);
    const updatedAt = sanitizeTimestamp(raw.updatedAt ?? raw.updated_at);
    const status = normalizeStatus(raw.status, { downloadUrl, filename, sha256, fileSize });
    if (!status) return null;

    const providedId = sanitizeId(raw.id);
    const identity = [codename, style, romVersion || "", filename, updatedAt].join("|");

    return {
        id: providedId || `build-${stableHash(identity)}`,
        deviceName: device.name,
        codename,
        romVersion,
        deadZoneVersion: readString(raw, ["deadZoneVersion", "deadzone_version", "version"]) || DEFAULT_DEADZONE_VERSION,
        androidVersion: readString(raw, ["androidVersion", "android_version", "android"]) || "Unknown",
        hyperOsVersion: readString(raw, ["hyperOsVersion", "hyperosVersion", "hyperOSVersion", "hyperos"]) || deriveHyperOsVersion(romVersion) || undefined,
        region: deriveRegion(readString(raw, ["region"]), romVersion),
        fileSize: fileSize || undefined,
        filename: filename || undefined,
        downloadUrl: downloadUrl || undefined,
        changelogUrl: changelogUrl || undefined,
        sha256: sha256 || undefined,
        updatedAt: updatedAt || undefined,
        style,
        status,
    };
}

export function normalizeBuildRecords(input: unknown): NormalizedCollection {
    if (!Array.isArray(input)) return { builds: [], rejectedCount: 0 };
    const builds: BuildItem[] = [];
    let rejectedCount = 0;
    for (const record of input) {
        const normalized = normalizeBuildRecord(record);
        if (normalized) builds.push(normalized);
        else rejectedCount += 1;
    }
    return { builds, rejectedCount };
}

export function getPublicBuilds(input: unknown) {
    return normalizeBuildRecords(input).builds;
}

export function hasPublishedFile(build: BuildItem) {
    return Boolean(
        sanitizePublicDownloadUrl(build.downloadUrl)
        && sanitizePublicFilename(build.filename)
        && sanitizePublicSha256(build.sha256)
        && sanitizePublicFileSize(build.fileSize),
    );
}

export function getBuildAvailabilityStatus(build: BuildItem): BuildItem["status"] {
    if (hasPublishedFile(build)) return build.status === "Available" ? "Available" : build.status;
    const downloadUrl = sanitizePublicDownloadUrl(build.downloadUrl);
    const filename = sanitizePublicFilename(build.filename);
    const sha256 = sanitizePublicSha256(build.sha256);
    const fileSize = sanitizePublicFileSize(build.fileSize);
    if (downloadUrl && filename && (!sha256 || !fileSize)) return "Metadata Incomplete";
    if (downloadUrl) return "ROM Link Available";
    if (filename) return "Upload Pending";
    return build.status === "Available" ? "Coming Soon" : build.status;
}

export function sanitizeBuildForPublicResponse(build: BuildItem): BuildItem {
    const downloadUrl = sanitizePublicDownloadUrl(build.downloadUrl);
    const filename = sanitizePublicFilename(build.filename);
    const sha256 = sanitizePublicSha256(build.sha256);
    const fileSize = sanitizePublicFileSize(build.fileSize);
    const published = Boolean(downloadUrl && filename && sha256 && fileSize);
    return {
        ...build,
        status: published ? build.status : getBuildAvailabilityStatus({ ...build, downloadUrl, filename, sha256, fileSize }),
        downloadUrl: downloadUrl || undefined,
        filename: filename || undefined,
        sha256: published ? sha256 : undefined,
        fileSize: published ? fileSize : undefined,
        changelogUrl: sanitizePublicChangelogUrl(build.changelogUrl) || undefined,
        updatedAt: sanitizeTimestamp(build.updatedAt) || undefined,
        region: deriveRegion(build.region, build.romVersion),
    };
}

export function sanitizeBuildsForPublicResponse(builds: BuildItem[]) {
    return builds.map(sanitizeBuildForPublicResponse);
}

function validateApiBase(base: string) {
    try {
        const parsed = new URL(base);
        return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.toString().replace(/\/$/, "") : "";
    } catch {
        return "";
    }
}

export async function fetchRemoteBuilds(base: string, codename?: string | null): Promise<PublicBuildsResponse> {
    const workerBase = validateApiBase(base);
    if (!workerBase) return { ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "invalid_response" };
    const endpoint = codename
        ? `${workerBase}/api/builds?codename=${encodeURIComponent(codename)}`
        : `${workerBase}/api/builds`;

    try {
        const response = await fetch(endpoint, {
            headers: { Accept: "application/json" },
            next: { revalidate: 300 },
            signal: AbortSignal.timeout(BUILD_API_TIMEOUT_MS),
        });
        const contentType = response.headers.get("content-type") || "";
        const contentLength = Number(response.headers.get("content-length") || 0);
        if (!response.ok || !contentType.toLowerCase().includes("application/json") || contentLength > MAX_BUILD_PAYLOAD_BYTES) {
            console.error("DeadZone build API rejected response", { status: response.status, contentType, contentLength });
            return { ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "upstream_unavailable" };
        }

        const text = await response.text();
        if (Buffer.byteLength(text, "utf8") > MAX_BUILD_PAYLOAD_BYTES) {
            return { ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "invalid_response" };
        }
        const payload: unknown = JSON.parse(text);
        const source = Array.isArray(payload)
            ? payload
            : payload && typeof payload === "object" && "builds" in payload
                ? (payload as { builds?: unknown }).builds
                : null;
        if (!Array.isArray(source)) {
            return { ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "invalid_response" };
        }

        const normalized = normalizeBuildRecords(source);
        const builds = sanitizeBuildsForPublicResponse(normalized.builds);
        if (source.length > 0 && builds.length === 0) {
            return { ok: false, builds: [], source: "unavailable", rejectedCount: normalized.rejectedCount, error: "invalid_response" };
        }
        return { ok: true, builds, source: "remote", rejectedCount: normalized.rejectedCount };
    } catch (error) {
        console.error("DeadZone build API unavailable", { name: error instanceof Error ? error.name : "UnknownError" });
        return { ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "upstream_unavailable" };
    }
}

export async function resolveWebsiteBuilds(codename?: string | null): Promise<PublicBuildsResponse> {
    const fallback = sanitizeBuildsForPublicResponse(
        codename ? publicBuilds.filter((build) => build.codename === codename) : publicBuilds,
    );
    const base = process.env.DEADZONE_WORKER_API_BASE?.trim();
    if (!base) {
        return fallback.length
            ? { ok: true, builds: fallback, source: "fallback", rejectedCount: 0 }
            : { ok: false, builds: [], source: "unavailable", rejectedCount: 0, error: "unconfigured" };
    }

    const remote = await fetchRemoteBuilds(base, codename);
    if (remote.ok) return remote;
    return fallback.length
        ? { ok: false, builds: fallback, source: "fallback", rejectedCount: remote.rejectedCount, error: remote.error }
        : remote;
}
