import { useEffect, useRef } from "react";
import { Anchor, Plane, X } from "lucide-react";
import IconButton from "./ui/iconButton.jsx";
import { formatNumber, timeAgo } from "../utils/format.js";

const VESSEL_STATUS = {
    underway:         "Under way",
    underway_sailing: "Under way (sailing)",
    anchored:         "At anchor",
    moored:           "Moored",
};

function aircraftRows(e) {
    return [
        ["Model", e.model],
        ["Type", e.type],
        ["Registration", e.registration],
        ["Operator", e.operator],
        ["ICAO hex", e.id?.toUpperCase()],
        ["Altitude", e.altitude === "ground" ? "On ground" : formatNumber(e.altitude, "ft")],
        ["Ground speed", formatNumber(e.speed, "kt")],
        ["Track", formatNumber(Math.round(e.bearing), "°")],
        ["Squawk", e.squawk],
        ["Source", e.source],
    ];
}

function vesselRows(e) {
    return [
        ["Category", e.category === "law_enforcement" ? "Law enforcement" : "Military"],
        ["Identified by", e.match === "ais_type" ? "Declared AIS ship type" : "Hull prefix in name"],
        ["Status", VESSEL_STATUS[e.status]],
        ["MMSI", e.id],
        ["Call sign", e.callsign],
        ["Destination", e.destination],
        ["Speed", formatNumber(e.speed, "kt")],
        ["Heading", formatNumber(Math.round(e.heading), "°")],
        ["Last report", e.seenAt ? timeAgo(e.seenAt) : null],
    ];
}

export default function EntityCard({ entity, onClose }) {
    const ref = useRef(null);
    const isAircraft = entity.kind === "aircraft";
    const Icon = isAircraft ? Plane : Anchor;
    const title = isAircraft ? entity.callsign || entity.registration || "Unknown callsign" : entity.name || "Unnamed vessel";
    const rows = (isAircraft ? aircraftRows(entity) : vesselRows(entity))
        .filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== "—");

    useEffect(() => {
        ref.current?.focus({ preventScroll: true });
    }, [entity.id]);

    return (
        <section
            ref={ref}
            tabIndex={-1}
            aria-label={`${isAircraft ? "Aircraft" : "Vessel"} ${title}`}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            className="absolute end-3 top-3 z-30 w-72 max-w-[calc(100%-1.5rem)] rounded-xl border border-line bg-surface/95 shadow-2xl shadow-black/60 backdrop-blur-xl focus-visible:outline-none"
        >
            <header className="flex items-center gap-2 border-b border-line py-2 ps-3 pe-1.5">
                <Icon size={15} strokeWidth={1.75} className={isAircraft ? "text-accent" : "text-naval"} aria-hidden="true" />
                <h2 className="min-w-0 flex-1 truncate font-mono text-sm font-semibold uppercase tracking-wide text-fg" title={title}>
                    {title}
                </h2>
                {isAircraft && entity.stale && (
                    <span className="rounded border border-line-strong px-1.5 py-0.5 text-xs text-fg-muted">Last known</span>
                )}
                <IconButton label="Close details" icon={X} onClick={onClose} />
            </header>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 px-3 py-3 text-sm">
                {rows.map(([label, value]) => (
                    <div key={label} className="contents">
                        <dt className="text-fg-subtle">{label}</dt>
                        <dd className="min-w-0 text-end font-mono text-fg tabular-nums break-words">{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
