import type { DeadZoneRelease, ReleaseQuery, ReleaseState, ReleaseStyle } from "./model";
import { releaseStates, releaseStyles } from "./model";
import { compareReleaseRecency } from "./transform";

export type QueryParseResult = { ok: true; query: ReleaseQuery } | { ok: false; code: string; message: string };

function first(value: string | string[] | undefined) {
    return Array.isArray(value) ? value[0] : value;
}

function booleanValue(value: string | undefined) {
    if (value === undefined || value === "") return undefined;
    if (value === "true" || value === "1") return true;
    if (value === "false" || value === "0") return false;
    return null;
}

export function parseReleaseQuery(input: Record<string, string | string[] | undefined>): QueryParseResult {
    const codename = first(input.codename)?.trim().toLowerCase();
    const styleRaw = first(input.style)?.trim();
    const region = first(input.region)?.trim();
    const stateRaw = first(input.state)?.trim();
    const search = first(input.search)?.trim().slice(0, 120);
    const sortRaw = first(input.sort)?.trim();
    const latest = booleanValue(first(input.latest));
    const recommended = booleanValue(first(input.recommended));
    const limitRaw = first(input.limit)?.trim();

    if (codename && !/^[a-z0-9][a-z0-9_-]{1,39}$/.test(codename)) return { ok: false, code: "INVALID_CODENAME", message: "codename must use 2-40 lowercase letters, numbers, underscores, or hyphens." };
    if (styleRaw && !releaseStyles.includes(styleRaw as ReleaseStyle)) return { ok: false, code: "INVALID_STYLE", message: `style must be one of: ${releaseStyles.join(", ")}.` };
    if (stateRaw && !releaseStates.includes(stateRaw as ReleaseState)) return { ok: false, code: "INVALID_STATE", message: `state must be one of: ${releaseStates.join(", ")}.` };
    if (sortRaw && !["newest", "oldest", "device"].includes(sortRaw)) return { ok: false, code: "INVALID_SORT", message: "sort must be newest, oldest, or device." };
    if (latest === null || recommended === null) return { ok: false, code: "INVALID_BOOLEAN", message: "latest and recommended must be true/false or 1/0." };

    const limit = limitRaw ? Number.parseInt(limitRaw, 10) : undefined;
    if (limitRaw && (!Number.isInteger(limit) || limit! < 1 || limit! > 500)) return { ok: false, code: "INVALID_LIMIT", message: "limit must be an integer from 1 to 500." };

    const query: ReleaseQuery = {};
    if (codename) query.codename = codename;
    if (styleRaw) query.style = styleRaw as ReleaseStyle;
    if (region) query.region = region;
    if (stateRaw) query.state = stateRaw as ReleaseState;
    if (search) query.search = search;
    if (sortRaw) query.sort = sortRaw as ReleaseQuery["sort"];
    if (latest !== undefined) query.latest = latest;
    if (recommended !== undefined) query.recommended = recommended;
    if (limit !== undefined) query.limit = limit;
    return { ok: true, query };
}

export function filterReleases(releases: DeadZoneRelease[], query: ReleaseQuery) {
    const needle = query.search?.toLowerCase();
    const filtered = releases.filter((release) => {
        if (query.codename && release.device.codename !== query.codename) return false;
        if (query.style && release.style !== query.style) return false;
        if (query.region && release.region.toLowerCase() !== query.region.toLowerCase()) return false;
        if (query.state && release.state !== query.state) return false;
        if (query.latest !== undefined && release.latest !== query.latest) return false;
        if (query.recommended !== undefined && release.recommended !== query.recommended) return false;
        if (needle) {
            const haystack = [
                release.releaseId,
                release.device.name,
                release.device.codename,
                release.style,
                release.region,
                release.versions.deadZone,
                release.versions.rom,
                release.versions.android,
                release.versions.hyperOs,
            ].filter(Boolean).join(" ").toLowerCase();
            if (!haystack.includes(needle)) return false;
        }
        return true;
    });

    filtered.sort((left, right) => {
        if (query.sort === "oldest") return compareReleaseRecency(left, right);
        if (query.sort === "device") return left.device.name.localeCompare(right.device.name) || compareReleaseRecency(right, left);
        return compareReleaseRecency(right, left);
    });
    return query.limit ? filtered.slice(0, query.limit) : filtered;
}
