function versionParts(value: string | undefined) {
    const normalized = String(value || "")
        .trim()
        .replace(/^v/i, "")
        .match(/\d+/g);
    return normalized?.map((part) => Number.parseInt(part, 10)) ?? [];
}

export function compareVersions(left: string | undefined, right: string | undefined) {
    const a = versionParts(left);
    const b = versionParts(right);
    const length = Math.max(a.length, b.length);
    for (let index = 0; index < length; index += 1) {
        const difference = (a[index] ?? 0) - (b[index] ?? 0);
        if (difference !== 0) return difference;
    }
    return String(left || "").localeCompare(String(right || ""), "en", { numeric: true, sensitivity: "base" });
}

export function compareIsoDates(left: string | undefined, right: string | undefined) {
    const a = left ? Date.parse(left) : 0;
    const b = right ? Date.parse(right) : 0;
    return a - b;
}
