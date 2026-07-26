export function formatReleaseDate(value: string | undefined) {
    if (!value) return { absolute: "Unknown", relative: "Unknown" };
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return { absolute: "Unknown", relative: "Unknown" };
    const absolute = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(date);
    const differenceDays = Math.round((date.getTime() - Date.now()) / 86_400_000);
    const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(differenceDays, "day");
    return { absolute, relative };
}

export function isNewRelease(value: string | undefined, now = new Date(), days = 7) {
    if (!value) return false;
    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp)) return false;
    const age = now.getTime() - timestamp;
    return age >= 0 && age <= days * 86_400_000;
}
