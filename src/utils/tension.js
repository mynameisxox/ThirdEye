export const TENSION_LEVELS = [
    { min: 60, color: "#f48a64", label: "Critical" },
    { min: 40, color: "#db6143", label: "High" },
    { min: 20, color: "#ad4e37", label: "Elevated" },
    { min: 10, color: "#7c3e2f", label: "Guarded" },
];

export const TENSION_FLOOR = TENSION_LEVELS[TENSION_LEVELS.length - 1].min;

export function tensionLevel(index) {
    return TENSION_LEVELS.find((level) => index >= level.min) ?? null;
}

export function tensionFillExpression(property) {
    const value = ["coalesce", ["feature-state", property], 0];
    return [
        "case",
        ...TENSION_LEVELS.flatMap(({ min, color }) => [[">=", value, min], color]),
        "rgba(0,0,0,0)",
    ];
}
