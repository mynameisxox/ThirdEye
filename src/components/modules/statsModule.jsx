import { useState, useEffect, useCallback, useId } from "react";
import { ChartNoAxesColumn, RotateCw } from "lucide-react";
import { LineChart, Line, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import FloatingPanel from "../floatingPanel.jsx";
import { Button, EmptyState, Segmented } from "../ui.jsx";
import { iso3ToName, nameToIso3 } from "../../utils/iso3Converter.jsx";
import { tensionLevel } from "../../utils/tension.js";

const API_URL = import.meta.env.VITE_API_URL;

const MARK = "#b1b1b1";
const GRID = "rgba(255,255,255,0.06)";
const CURSOR = "rgba(255,255,255,0.04)";

const TABS = [
    { value: "top", label: "Top 10" },
    { value: "history", label: "History" },
];
const PERIODS_TOP = [
    { value: "15min", label: "15m", title: "Last 15 minutes" },
    { value: "1h", label: "1h", title: "Last hour" },
    { value: "1d", label: "1d", title: "Last 24 hours" },
    { value: "1w", label: "1w", title: "Last 7 days" },
];
const PERIODS_HISTORY = [
    { value: "1h", label: "1h", title: "Last hour" },
    { value: "1d", label: "1d", title: "Last 24 hours" },
    { value: "1w", label: "1w", title: "Last 7 days" },
    { value: "1m", label: "1m", title: "Last 30 days" },
];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TICK_STEPS = [15 * MINUTE, HOUR, 4 * HOUR, 12 * HOUR, DAY, 2 * DAY, 7 * DAY];
const MAX_TICKS = 7;

function formatTick(time, step) {
    const d = new Date(time);
    if (step < DAY) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function formatFull(time) {
    return new Date(time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function timeAxis(data) {
    if (data.length < 2) return { ticks: undefined, step: DAY };
    const first = data[0].time;
    const last = data[data.length - 1].time;
    const step = TICK_STEPS.find((s) => (last - first) / s <= MAX_TICKS) ?? TICK_STEPS[TICK_STEPS.length - 1];
    const origin = new Date(first);
    origin.setHours(0, 0, 0, 0);
    const ticks = [];
    for (let t = origin.getTime(); t <= last; t += step) {
        if (t >= first) ticks.push(t);
    }
    return { ticks, step };
}

function countryName(iso3) {
    return iso3ToName(iso3) || iso3;
}

function ChartTooltip({ active, payload, label, formatLabel }) {
    if (!active || !payload?.length) return null;
    const value = payload[0].value;
    const level = tensionLevel(value);
    return (
        <div className="rounded-md bg-raised px-2 py-1.5 text-caption shadow-overlay">
            <div className="font-semibold text-fg">{formatLabel ? formatLabel(label) : label}</div>
            <div className="tabular text-fg-muted">
                {value.toFixed(1)}
                {level ? <span className="text-fg-subtle"> · {level.label}</span> : null}
            </div>
        </div>
    );
}

function useFetch(url) {
    const [state, setState] = useState({ data: [], loading: false, failed: false });

    const load = useCallback(async () => {
        if (!url) return;
        setState((s) => ({ ...s, loading: true }));
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setState({ data: Array.isArray(data) ? data : [], loading: false, failed: false });
        } catch (e) {
            console.error("Failed to fetch stats:", e);
            setState({ data: [], loading: false, failed: true });
        }
    }, [url]);

    useEffect(() => {
        load();
    }, [load]);

    return { ...state, reload: load };
}

function ChartState({ query, empty, children }) {
    if (query.loading && query.data.length === 0) return <EmptyState busy title="Loading" />;
    if (query.failed) {
        return (
            <EmptyState
                title="Unable to load the stats"
                body="The ThirdEye API did not answer. Check your connection, then try again."
                action={<Button icon={RotateCw} onClick={query.reload}>Try again</Button>}
            />
        );
    }
    if (query.data.length === 0) return empty;
    return children;
}

function TopCountries() {
    const [period, setPeriod] = useState("1d");
    const query = useFetch(`${API_URL}/stats/top?period=${period}&limit=10`);
    const data = query.data.map((d) => ({ ...d, name: countryName(d.country) }));

    return (
        <>
            <div className="flex shrink-0 items-center gap-3">
                <span className="text-caption text-fg-subtle">Average tension index</span>
                <div className="ms-auto">
                    <Segmented label="Period" options={PERIODS_TOP} value={period} onChange={setPeriod} size="sm" />
                </div>
            </div>
            <div className="min-h-0 flex-1">
                <ChartState query={query} empty={<EmptyState title="No data for this period" body="Try a longer period." />}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                            <CartesianGrid horizontal={false} stroke={GRID} />
                            <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} />
                            <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={112} />
                            <Tooltip content={<ChartTooltip />} cursor={{ fill: CURSOR }} isAnimationActive={false} />
                            <Bar dataKey="index" fill={MARK} radius={[0, 4, 4, 0]} maxBarSize={14} activeBar={{ fill: "#ebebeb" }} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartState>
            </div>
        </>
    );
}

function CountryHistory({ selectedCountry }) {
    const inputId = useId();
    const [period, setPeriod] = useState("1w");
    const [country, setCountry] = useState(() => (selectedCountry ? nameToIso3(selectedCountry) ?? "" : ""));
    const [syncedFrom, setSyncedFrom] = useState(selectedCountry);
    if (selectedCountry !== syncedFrom) {
        setSyncedFrom(selectedCountry);
        if (selectedCountry) setCountry(nameToIso3(selectedCountry) ?? "");
    }

    const valid = country.length === 3;
    const query = useFetch(valid ? `${API_URL}/stats/history?country=${country}&period=${period}` : null);
    const data = query.data.map((d) => ({ ...d, time: Date.parse(d.timestamp) }));
    const axis = timeAxis(data);
    const name = valid ? iso3ToName(country) : null;

    return (
        <>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
                <label htmlFor={inputId} className="text-caption text-fg-subtle">Country code</label>
                <input
                    id={inputId}
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
                    placeholder="UKR"
                    maxLength={3}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-6 w-14 rounded-md bg-ink/[0.05] px-2 font-mono text-caption text-fg uppercase placeholder:text-fg-subtle focus:bg-ink/[0.08]"
                />
                {name ? <span className="truncate text-caption text-fg-muted">{name}</span> : null}
                <div className="ms-auto">
                    <Segmented label="Period" options={PERIODS_HISTORY} value={period} onChange={setPeriod} size="sm" />
                </div>
            </div>
            <div className="min-h-0 flex-1">
                {!valid ? (
                    <EmptyState title="Pick a country" body="Select it on the map, or type its three-letter code, such as UKR." />
                ) : (
                    <ChartState query={query} empty={<EmptyState title={`No data for ${name ?? country}`} body="Try a longer period." />}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                                <CartesianGrid vertical={false} stroke={GRID} />
                                <XAxis
                                    dataKey="time"
                                    type="number"
                                    scale="time"
                                    domain={["dataMin", "dataMax"]}
                                    ticks={axis.ticks}
                                    tickFormatter={(t) => formatTick(t, axis.step)}
                                    axisLine={false}
                                    tickLine={false}
                                    minTickGap={24}
                                />
                                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} width={32} />
                                <Tooltip
                                    content={<ChartTooltip formatLabel={formatFull} />}
                                    cursor={{ stroke: "rgba(255,255,255,0.2)", strokeWidth: 1 }}
                                    isAnimationActive={false}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="index"
                                    stroke={MARK}
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 4, fill: "#ebebeb", stroke: "#111111", strokeWidth: 2 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartState>
                )}
            </div>
        </>
    );
}

export default function StatsModule({ selectedCountry, onClose }) {
    const [tab, setTab] = useState("top");

    return (
        <FloatingPanel
            title="Stats"
            icon={ChartNoAxesColumn}
            tools={<Segmented label="View" options={TABS} value={tab} onChange={setTab} size="sm" />}
            onClose={onClose}
            defaultSize={{ width: 540, height: 400 }}
            minSize={{ width: 440, height: 320 }}
            expandedSize={{ width: 760, height: 520 }}
        >
            <div className="flex h-full flex-col gap-3 p-4">
                {tab === "top" ? <TopCountries /> : <CountryHistory selectedCountry={selectedCountry} />}
            </div>
        </FloatingPanel>
    );
}
