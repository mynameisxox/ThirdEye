const TONES = {
    live:   { text: "text-live",   dot: "bg-live" },
    signal: { text: "text-signal", dot: "bg-signal" },
};

export default function LiveBadge({ label = "Live", tone = "live" }) {
    const { text, dot } = TONES[tone];

    return (
        <span className={`inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-wider ${text}`}>
            <span className="relative flex size-2" aria-hidden="true">
                <span className={`absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping ${dot}`} />
                <span className={`relative inline-flex size-2 rounded-full ${dot}`} />
            </span>
            {label}
        </span>
    );
}
