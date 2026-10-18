import { Anchor, BarChart2, Bell, PlaneTakeoff, Tv, Video } from "lucide-react";

const LAYERS = [
    { id: "aircraft", icon: PlaneTakeoff, label: "Military aircraft" },
    { id: "naval",    icon: Anchor,       label: "Naval vessels" },
];

const PANELS = [
    { id: "live",   icon: Tv,        label: "Live TV" },
    { id: "camera", icon: Video,     label: "World cams" },
    { id: "stats",  icon: BarChart2, label: "Stats" },
    { id: "alerts", icon: Bell,      label: "Alerts" },
];

function ToolButton({ icon: Icon, label, active, badge, ...props }) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-pressed={active}
            className={`group relative flex size-10 items-center justify-center rounded-lg border transition-colors duration-150 ${active
                ? "border-accent/60 bg-accent/15 text-accent"
                : "border-line bg-surface/90 text-fg-muted hover:border-line-strong hover:text-fg"}`}
            {...props}
        >
            <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
            {badge}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute start-0 top-12 whitespace-nowrap sm:start-12 sm:top-auto rounded-md border border-line bg-elevated px-2 py-1 text-xs text-fg opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
                {label}
            </span>
        </button>
    );
}

function LayerBadge({ status }) {
    if (status.error) {
        return <span className="absolute -end-1 -top-1 size-2.5 rounded-full border border-canvas bg-danger" />;
    }
    if (status.loading) {
        return <span className="absolute -end-1 -top-1 size-2.5 rounded-full border-2 border-accent border-t-transparent motion-safe:animate-spin" />;
    }
    if (status.count == null) return null;
    return (
        <span className="absolute -end-2 -top-2 min-w-5 rounded-full border border-canvas bg-accent px-1 font-mono text-xs leading-4 font-semibold text-accent-fg tabular-nums">
            {status.count > 999 ? "999+" : status.count}
        </span>
    );
}

function layerLabel(label, status) {
    if (status.error) return `${label}, feed unavailable`;
    if (status.loading) return `${label}, loading`;
    if (status.count != null) return `${label}, ${status.count} on map`;
    return label;
}

export default function ModuleToolbar({ layers, layerStatus, onToggleLayer, activePanel, onTogglePanel }) {
    return (
        <nav aria-label="Map tools" className="absolute start-3 top-3 z-30 flex gap-3 sm:flex-col sm:gap-4">
            <div role="group" aria-label="Layers" className="flex gap-2 sm:flex-col">
                {LAYERS.map(({ id, icon, label }) => (
                    <ToolButton
                        key={id}
                        icon={icon}
                        label={layers[id] ? layerLabel(label, layerStatus[id]) : label}
                        active={layers[id]}
                        badge={layers[id] && <LayerBadge status={layerStatus[id]} />}
                        onClick={() => onToggleLayer(id)}
                    />
                ))}
            </div>
            <div role="group" aria-label="Panels" className="flex gap-2 sm:flex-col">
                {PANELS.map(({ id, icon, label }) => (
                    <ToolButton
                        key={id}
                        icon={icon}
                        label={label}
                        active={activePanel === id}
                        data-panel-trigger={id}
                        onClick={() => onTogglePanel(id)}
                    />
                ))}
            </div>
        </nav>
    );
}
