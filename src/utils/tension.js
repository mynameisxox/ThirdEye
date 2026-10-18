export const TENSION_LEVELS = [
    { min: 60, label: "Critical", color: "#c41e1e" },
    { min: 40, label: "High",     color: "#b43c0a" },
    { min: 20, label: "Elevated", color: "#b46400" },
    { min: 10, label: "Guarded",  color: "#a08c00" },
];

export const MIN_DISPLAYED_INDEX = 10;

export const TENSION_PERIODS = [
    { value: "15min", label: "15m", description: "Last 15 minutes" },
    { value: "1h",    label: "1h",  description: "Last hour" },
    { value: "1d",    label: "1d",  description: "Last 24 hours" },
    { value: "1w",    label: "1w",  description: "Last 7 days" },
];

export function tensionLevel(index) {
    return TENSION_LEVELS.find(level => index >= level.min) ?? null;
}

export function tensionFillExpression(opacity) {
    const value = ["coalesce", ["feature-state", "index"], 0];
    return [
        "case",
        ...TENSION_LEVELS.flatMap(({ min, color }) => [[">=", value, min], hexToRgba(color, opacity)]),
        "rgba(0,0,0,0)",
    ];
}

function hexToRgba(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
