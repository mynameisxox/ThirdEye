import { useNow } from "./hooks/useNow.js";

function Clock({ label, date, timeZone }) {
    const time = date.toLocaleTimeString("en-GB", { timeZone, hour12: false });
    return (
        <div className="flex items-baseline gap-2">
            <span className="text-xs text-fg-subtle">{label}</span>
            <time dateTime={date.toISOString()} className="font-mono text-sm font-medium text-fg tabular-nums">
                {time}
            </time>
        </div>
    );
}

export default function Header() {
    const now = new Date(useNow(1000));

    return (
        <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4">
            <div className="flex items-center gap-3">
                <img src="/ORAwhite.svg" alt="" className="size-5" />
                <h1 className="font-display text-lg font-semibold uppercase tracking-[0.18em] text-accent">
                    ThirdEye
                </h1>
                <span className="hidden text-sm text-fg-subtle sm:inline">Live OSINT monitor</span>
            </div>
            <div className="flex items-center gap-5">
                <Clock label="UTC" date={now} timeZone="UTC" />
                <div className="hidden md:block">
                    <Clock label="Local" date={now} />
                </div>
            </div>
        </header>
    );
}
