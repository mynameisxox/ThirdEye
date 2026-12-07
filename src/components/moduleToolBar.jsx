import { useRef, useState } from "react";
import { Tv, ChartNoAxesColumn, Plane, Ship, Cctv, Bell } from "lucide-react";
import LiveModule from "./modules/liveModule.jsx";
import StatsModule from "./modules/statsModule.jsx";
import CameraModule from "./modules/cameraModule.jsx";
import ComingSoon from "./modules/comingSoonModule.jsx";
import { Spinner } from "./ui.jsx";

const PANELS = [
    { id: "live",   icon: Tv,                label: "Live TV",  body: "Six news channels, live" },
    { id: "stats",  icon: ChartNoAxesColumn, label: "Stats",    body: "Most tense countries and their history" },
    { id: "camera", icon: Cctv,              label: "Cameras",  body: "Live cameras in conflict zones" },
    { id: "alerts", icon: Bell,              label: "Alerts",   body: "Coming soon" },
];

const LAYERS = [
    { id: "aircraft", icon: Plane, label: "Military aircraft", body: "On the map, refreshed every 15 s" },
    { id: "naval",    icon: Ship,  label: "Naval vessels",     body: "On the map, refreshed every minute" },
];

function ToolButton({ icon, label, body, pressed, expanded, busy, onClick, tabIndex, onFocus }) {
    const Icon = icon;
    const active = pressed ?? expanded;
    return (
        <div className="group relative">
            <button
                type="button"
                aria-label={label}
                aria-description={body}
                aria-pressed={pressed}
                aria-expanded={expanded}
                aria-busy={busy || undefined}
                tabIndex={tabIndex}
                onFocus={onFocus}
                onClick={onClick}
                className={`press grid size-8 place-items-center rounded-lg ${
                    active ? "bg-selected text-fg" : "text-fg-muted hover:bg-hover hover:text-fg"
                }`}
            >
                {busy ? <Spinner className="size-4" /> : <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />}
            </button>
            <span
                role="tooltip"
                className="pointer-events-none invisible absolute top-1/2 left-full z-50 ms-2.5 w-max max-w-60 -translate-y-1/2 rounded-md bg-raised px-2 py-1.5 text-caption text-fg-muted opacity-0 shadow-overlay transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-hover:delay-300 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100"
            >
                <b className="block font-semibold text-fg">
                    {label}
                    {pressed !== undefined ? <span className="ms-1.5 font-normal text-fg-subtle">{pressed ? "On" : "Off"}</span> : null}
                </b>
                {body}
            </span>
        </div>
    );
}

export default function ModuleToolbar({ selectedCountry, aircraftActive, navalActive, onAircraftToggle, onNavalToggle, navalLoading }) {
    const [activeOverlay, setActiveOverlay] = useState(null);
    const [current, setCurrent] = useState(0);
    const toolbar = useRef(null);
    const layerState = { aircraft: aircraftActive, naval: navalActive };
    const layerToggle = { aircraft: onAircraftToggle, naval: onNavalToggle };
    const close = () => setActiveOverlay(null);

    const onKeyDown = (e) => {
        const buttons = [...toolbar.current.querySelectorAll("button")];
        const index = buttons.indexOf(document.activeElement);
        const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: buttons.length - 1 }[e.key];
        if (next === undefined || index === -1) return;
        e.preventDefault();
        buttons[(next + buttons.length) % buttons.length].focus();
    };

    const rove = (i) => ({ tabIndex: i === current ? 0 : -1, onFocus: () => setCurrent(i) });

    return (
        <>
            <div
                ref={toolbar}
                onKeyDown={onKeyDown}
                role="toolbar"
                aria-label="Modules"
                aria-orientation="vertical"
                className="absolute start-3 top-3 z-30 flex flex-col gap-0.5 rounded-xl bg-raised p-1 shadow-raised"
            >
                {PANELS.map((panel, i) => (
                    <ToolButton
                        key={panel.id}
                        {...panel}
                        {...rove(i)}
                        expanded={activeOverlay === panel.id}
                        onClick={() => setActiveOverlay((prev) => (prev === panel.id ? null : panel.id))}
                    />
                ))}
                <div aria-hidden="true" className="mx-1.5 my-1 h-px bg-line" />
                {LAYERS.map((layer, i) => (
                    <ToolButton
                        key={layer.id}
                        {...layer}
                        {...rove(PANELS.length + i)}
                        pressed={layerState[layer.id]}
                        busy={layer.id === "naval" && navalActive && navalLoading}
                        onClick={() => layerToggle[layer.id](!layerState[layer.id])}
                    />
                ))}
            </div>

            {activeOverlay === "live" && <LiveModule onClose={close} />}
            {activeOverlay === "stats" && <StatsModule selectedCountry={selectedCountry} onClose={close} />}
            {activeOverlay === "camera" && <CameraModule onClose={close} />}
            {activeOverlay === "alerts" && <ComingSoon title="Alerts" icon={Bell} onClose={close} />}
        </>
    );
}
