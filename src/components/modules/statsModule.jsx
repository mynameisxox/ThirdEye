import { useId, useState } from "react";
import { BarChart2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import FloatingPanel from "../ui/floatingPanel.jsx";
import { EmptyState, ErrorState, LoadingState } from "../ui/stateMessage.jsx";
import { usePolling } from "../../hooks/usePolling.js";
import { getJSON } from "../../utils/api.js";
import { iso3ToName, nameToIso3 } from "../../utils/iso3Converter.jsx";
import { tensionLevel, TENSION_PERIODS } from "../../utils/tension.js";
import { COUNTRY_NAMES } from "../../utils/world.js";

const HISTORY_PERIODS = [
    { value: "1h", label: "1h", description: "Last hour" },
    { value: "1d", label: "1d", description: "Last 24 hours" },
    { value: "1w", label: "1w", description: "Last 7 days" },
    { value: "1m", label: "1m", description: "Last 30 days" },
];

const TABS = [
    { id: "top",     label: "Top 10" },
    { id: "history", label: "History" },
];

const AXIS_TICK = { fill: "#8b8b94", fontSize: 12 };
const GRID_STROKE = "#1f1f24";
const COUNTRIES_WITH_CODE = COUNTRY_NAMES.filter(name => nameToIso3(name));

function formatTimestamp(iso, period) {
    const d = new Date(iso);
    return period === "1h" || period === "1d"
        ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    const value = payload[0].value;
    const level = tensionLevel(value);
    return (
        <div className="rounded-md border border-line bg-elevated px-2.5 py-1.5 text-xs shadow-lg">
            <p className="text-fg-muted">{payload[0].payload.name ?? label}</p>
            <p className="font-mono text-fg tabular-nums">
                {value.toFixed(1)}{level ? ` · ${level.label}` : ""}
            </p>
        </div>
    );
}

function PeriodPicker({ periods, value, onChange }) {
    return (
        <div role="group" aria-label="Time window" className="flex gap-1 rounded-lg bg-canvas p-1">
            {periods.map(p => (
                <button
                    key={p.value}
                    type="button"
                    aria-pressed={p.value === value}
                    title={p.description}
                    onClick={() => onChange(p.value)}
                    className={`rounded-md px-2.5 py-0.5 font-mono text-xs font-medium transition-colors duration-150 ${p.value === value
                        ? "bg-accent text-accent-fg"
                        : "text-fg-muted hover:text-fg"}`}
                >
                    {p.label}
                    <span className="sr-only">, {p.description}</span>
                </button>
            ))}
        </div>
    );
}

function ChartState({ query, isEmpty, emptyTitle, emptyDescription, children }) {
    if (query.loading) return <LoadingState label="Loading data…" />;
    if (query.error) return <ErrorState title="Unable to load statistics" onRetry={query.retry} />;
    if (isEmpty) return <EmptyState title={emptyTitle} description={emptyDescription} />;
    return children;
}

function TopCountries() {
    const [period, setPeriod] = useState("1d");
    const path = `/stats/top?period=${period}&limit=10`;
    const query = usePolling(path, signal => getJSON(path, { signal }), { interval: 5 * 60 * 1000 });
    const data = (query.data ?? []).map(d => ({ ...d, name: iso3ToName(d.country) ?? d.country }));

    return (
        <>
            <PeriodPicker periods={TENSION_PERIODS} value={period} onChange={setPeriod} />
            <div className="min-h-0 flex-1">
                <ChartState query={query} isEmpty={!data.length} emptyTitle="No index data for this window" emptyDescription="Try a longer time window.">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
                            <CartesianGrid horizontal={false} stroke={GRID_STROKE} />
                            <XAxis type="number" domain={[0, 100]} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                            <YAxis type="category" dataKey="country" tick={{ ...AXIS_TICK, fill: "#a3a3ab" }} axisLine={false} tickLine={false} width={40} />
                            <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                            <Bar dataKey="index" radius={[0, 3, 3, 0]} maxBarSize={16} isAnimationActive={false}>
                                {data.map(entry => (
                                    <Cell key={entry.country} fill={tensionLevel(entry.index)?.color ?? "#34343c"} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartState>
            </div>
        </>
    );
}

function CountryHistory({ selectedCountry }) {
    const [period, setPeriod] = useState("1w");
    const [country, setCountry] = useState(selectedCountry ?? "");
    const [synced, setSynced] = useState(selectedCountry);
    const selectId = useId();

    if (selectedCountry !== synced) {
        setSynced(selectedCountry);
        if (selectedCountry) setCountry(selectedCountry);
    }

    const iso3 = nameToIso3(country);
    const path = `/stats/history?country=${iso3}&period=${period}`;
    const query = usePolling(path, signal => getJSON(path, { signal }), { interval: 5 * 60 * 1000, enabled: Boolean(iso3) });
    const data = (query.data ?? []).map(d => ({ ...d, label: formatTimestamp(d.timestamp, period) }));

    return (
        <>
            <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={selectId} className="sr-only">Country</label>
                <select
                    id={selectId}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="h-8 min-w-0 flex-1 rounded-md border border-line bg-canvas px-2 text-base text-fg sm:text-sm"
                >
                    <option value="">Choose a country</option>
                    {COUNTRIES_WITH_CODE.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
                <PeriodPicker periods={HISTORY_PERIODS} value={period} onChange={setPeriod} />
            </div>
            <div className="min-h-0 flex-1">
                {!iso3 ? (
                    <EmptyState title="Choose a country" description="Pick a country above or click one on the map to see how its index evolved." />
                ) : (
                    <ChartState query={query} isEmpty={!data.length} emptyTitle={`No history for ${country}`} emptyDescription="Try a longer time window.">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                                <CartesianGrid vertical={false} stroke={GRID_STROKE} />
                                <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                                <YAxis domain={[0, 100]} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#34343c" }} />
                                <Line type="monotone" dataKey="index" stroke="#ffba00" strokeWidth={1.75} dot={false} activeDot={{ r: 3, fill: "#ffba00", strokeWidth: 0 }} isAnimationActive={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartState>
                )}
            </div>
        </>
    );
}

export default function StatsModule({ selectedCountry, onClose }) {
    const [tab, setTab] = useState(selectedCountry ? "history" : "top");
    const tabsId = useId();

    const onTabKeyDown = (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const next = TABS[(TABS.findIndex(t => t.id === tab) + 1) % TABS.length].id;
        setTab(next);
        document.getElementById(`${tabsId}-${next}`)?.focus();
    };

    return (
        <FloatingPanel
            title="Stats"
            icon={BarChart2}
            onClose={onClose}
            defaultRect={{ x: 64, y: 12, width: 560, height: 420 }}
            minSize={{ width: 340, height: 320 }}
        >
            <div className="flex h-full flex-col">
                <div role="tablist" aria-label="Statistics views" className="flex shrink-0 border-b border-line px-2" onKeyDown={onTabKeyDown}>
                    {TABS.map(t => (
                        <button
                            key={t.id}
                            id={`${tabsId}-${t.id}`}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.id}
                            aria-controls={`${tabsId}-panel`}
                            tabIndex={tab === t.id ? 0 : -1}
                            onClick={() => setTab(t.id)}
                            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors duration-150 ${tab === t.id
                                ? "border-accent text-fg"
                                : "border-transparent text-fg-muted hover:text-fg"}`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <div
                    id={`${tabsId}-panel`}
                    role="tabpanel"
                    aria-labelledby={`${tabsId}-${tab}`}
                    className="flex min-h-0 flex-1 flex-col gap-3 p-3"
                >
                    {tab === "top" ? <TopCountries /> : <CountryHistory selectedCountry={selectedCountry} />}
                </div>
            </div>
        </FloatingPanel>
    );
}
