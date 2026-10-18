import { useState } from "react";
import { ChevronDown, RotateCw } from "lucide-react";
import { TENSION_LEVELS, TENSION_PERIODS as PERIODS } from "../utils/tension.js";
import { MAP_ICONS } from "../utils/mapIcons.js";
import { timeAgo } from "../utils/format.js";

function iconUrl(id) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(MAP_ICONS[id])}`;
}

function LayerKey({ showAircraft, showNaval }) {
    const items = [
        showAircraft && ["plane", "Military aircraft"],
        showAircraft && ["plane-stale", "Last known position"],
        showNaval && ["ship-military", "Naval vessel"],
        showNaval && ["ship-enforcement", "Law enforcement"],
    ].filter(Boolean);

    if (!items.length) return null;

    return (
        <ul className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3">
            {items.map(([id, label]) => (
                <li key={id} className="flex items-center gap-2 text-xs text-fg-muted">
                    <img src={iconUrl(id)} alt="" className="size-3.5" />
                    {label}
                </li>
            ))}
        </ul>
    );
}

export default function TensionLegend({ period, onPeriodChange, status, now, showAircraft, showNaval }) {
    const current = PERIODS.find(p => p.value === period);
    const [open, setOpen] = useState(() => window.matchMedia("(min-width: 640px) and (min-height: 600px)").matches);

    return (
        <details
            open={open}
            onToggle={(e) => setOpen(e.currentTarget.open)}
            className="group w-64 rounded-xl border border-line bg-surface/90 shadow-2xl shadow-black/50 backdrop-blur-xl"
        >
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl p-3 [&::-webkit-details-marker]:hidden">
                <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-fg">Tension index</h2>
                <span className="ms-auto text-xs text-fg-subtle">{current?.description}</span>
                <ChevronDown size={14} strokeWidth={1.75} className="text-fg-subtle transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="px-3 pb-3">

            <div role="group" aria-label="Time window" className="grid grid-cols-4 gap-1 rounded-lg bg-canvas p-1">
                {PERIODS.map(p => {
                    const active = p.value === period;
                    return (
                        <button
                            key={p.value}
                            type="button"
                            aria-pressed={active}
                            title={p.description}
                            onClick={() => onPeriodChange(p.value)}
                            className={`rounded-md py-1 font-mono text-xs font-medium transition-colors duration-150 ${active
                                ? "bg-accent text-accent-fg"
                                : "text-fg-muted hover:bg-white/5 hover:text-fg"}`}
                        >
                            {p.label}
                            <span className="sr-only">, {p.description}</span>
                        </button>
                    );
                })}
            </div>

            <ol className="mt-3 flex gap-1" aria-label="Scale">
                {[...TENSION_LEVELS].reverse().map(level => (
                    <li key={level.label} className="flex-1">
                        <span className="block h-1.5 rounded-full" style={{ backgroundColor: level.color }} />
                        <span className="mt-1.5 block text-xs text-fg-muted">{level.label}</span>
                        <span className="block font-mono text-xs text-fg-subtle tabular-nums">≥{level.min}</span>
                    </li>
                ))}
            </ol>

            <div className="mt-3 flex min-h-5 items-center justify-between gap-2 text-xs" aria-live="polite">
                {status.error ? (
                    <>
                        <span className="text-danger">Index unavailable</span>
                        <button type="button" onClick={status.retry} className="inline-flex items-center gap-1 text-fg-muted hover:text-fg">
                            <RotateCw size={12} strokeWidth={1.75} aria-hidden="true" />
                            Try again
                        </button>
                    </>
                ) : (
                    <span className="text-fg-subtle">
                        {status.loading ? "Loading index…" : `Updated ${timeAgo(status.updatedAt, now)}`}
                    </span>
                )}
            </div>

            <LayerKey showAircraft={showAircraft} showNaval={showNaval} />
            </div>
        </details>
    );
}
