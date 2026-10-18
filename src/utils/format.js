export function timeAgo(date, now = Date.now()) {
    if (!date) return "—";
    const seconds = Math.max(0, (now - new Date(date)) / 1000);
    if (seconds < 10) return "just now";
    if (seconds < 60) return `${Math.floor(seconds)}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}

export function formatDateTime(date) {
    return new Date(date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export function formatNumber(value, unit) {
    if (value === null || value === undefined || value === "" || Number.isNaN(Number(value))) return "—";
    const suffix = !unit ? "" : unit === "°" ? unit : `\u00a0${unit}`;
    return `${Number(value).toLocaleString()}${suffix}`;
}
