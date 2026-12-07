import { useState, useEffect, useCallback } from "react";
import { ArrowUpRight, ChevronDown, RotateCw, X } from "lucide-react";
import { nameToIso3 } from "../utils/iso3Converter.jsx";
import GDELTHelp from "./gdeltHelp.jsx";
import { Button, EmptyState, Segmented, Spinner } from "./ui.jsx";

const API_URL = import.meta.env.VITE_API_URL;
const REFRESH_MS = 2 * 60 * 1000;

const SOURCES = [
    { value: "press", label: "Press", title: "Major press agencies" },
    { value: "gdelt", label: "GDELT", title: "Global event database, filtered for tension" },
];

const GDELT_THEMES = [
    { value: "WAR", label: "War" },
    { value: "TERROR", label: "Terror" },
    { value: "ATTACK", label: "Attack" },
    { value: "KILLING", label: "Killing" },
    { value: "ARMEDCONFLICT", label: "Armed conflict" },
    { value: "SEIGE", label: "Siege" },
    { value: "BLOCKADE", label: "Blockade" },
    { value: "WMD", label: "WMD" },
    { value: "DRONES", label: "Drones" },
];

function timeAgo(dateStr, now) {
    if (!dateStr) return null;
    const diff = (now - new Date(dateStr)) / 1000;
    if (diff < 60) return "now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}d`;
}

function formatTone(tone) {
    const value = Math.abs(tone).toFixed(1);
    return tone > 0 ? `+${value}` : tone < 0 ? `−${value}` : value;
}

function matchesCountry(article, countryName) {
    if (!countryName) return true;
    const text = `${article.title} ${article.description || ""}`;
    let iso3 = nameToIso3(countryName);
    if (countryName === "United Kingdom") iso3 = "UK";
    return (
        text.toLowerCase().includes(countryName.toLowerCase()) ||
        text.includes(iso3) ||
        (iso3 ? text.includes(iso3.slice(0, 2)) : false)
    );
}

function ThemeSelect({ value, onChange }) {
    return (
        <label className="flex min-w-0 items-center gap-2">
            <span className="text-caption text-fg-subtle">Theme</span>
            <span className="relative min-w-0">
                <select
                    value={value ?? ""}
                    onChange={(e) => onChange(e.target.value || null)}
                    className="h-7 w-full min-w-0 appearance-none truncate rounded-lg bg-ink/[0.05] ps-2.5 pe-7 text-ui font-medium text-fg hover:bg-ink/[0.08]"
                >
                    <option value="">All themes</option>
                    {GDELT_THEMES.map((theme) => (
                        <option key={theme.value} value={theme.value}>{theme.label}</option>
                    ))}
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-2 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" strokeWidth={2} />
            </span>
        </label>
    );
}

function ArticleRow({ article, gdelt, now }) {
    const ago = timeAgo(article.published_at, now);
    const strongTone = gdelt && article.avg_tone != null && article.avg_tone <= -4;
    return (
        <li>
            <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block px-4 py-3 outline-offset-[-2px] hover:bg-hover"
            >
                <div className="flex items-center gap-2 text-caption">
                    <span className="min-w-0 truncate font-medium text-fg-muted" title={article.source}>{article.source}</span>
                    {ago ? (
                        <>
                            <span aria-hidden="true" className="text-fg-subtle">·</span>
                            <time dateTime={article.published_at} className="shrink-0 tabular text-fg-subtle">{ago}</time>
                        </>
                    ) : null}
                    {gdelt && article.avg_tone != null ? (
                        <span
                            title="Average tone, from −10 (hostile) to +10 (positive)"
                            className={`ms-auto shrink-0 tabular ${strongTone ? "text-danger" : "text-fg-subtle"}`}
                        >
                            Tone {formatTone(article.avg_tone)}
                        </span>
                    ) : null}
                    <ArrowUpRight
                        aria-hidden="true"
                        className={`size-3.5 shrink-0 text-fg-subtle opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${gdelt && article.avg_tone != null ? "" : "ms-auto"}`}
                        strokeWidth={2}
                    />
                </div>
                <p className="mt-1 text-body font-medium text-pretty text-fg">{article.title}</p>
                <span className="sr-only">(opens in a new tab)</span>
            </a>
        </li>
    );
}

export default function NewsTracker({ selectedCountry, onClearCountry }) {
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [lastUpdate, setLastUpdate] = useState(null);
    const [now, setNow] = useState(() => Date.now());
    const [source, setSource] = useState("press");
    const [selectedTheme, setSelectedTheme] = useState(null);
    const gdelt = source === "gdelt";

    const fetchNews = useCallback(async () => {
        setLoading(true);
        try {
            let url = `${API_URL}/news/feed?limit=500`;
            if (gdelt) {
                url = `${API_URL}/news/gdelt?limit=500`;
                if (selectedTheme) url += `&theme=${selectedTheme}`;
            }
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setArticles(Array.isArray(data) ? data : []);
            setLastUpdate(new Date());
            setFailed(false);
        } catch (e) {
            console.error("Failed to fetch news:", e);
            setFailed(true);
        } finally {
            setNow(Date.now());
            setLoading(false);
        }
    }, [gdelt, selectedTheme]);

    useEffect(() => {
        fetchNews();
        const interval = setInterval(fetchNews, REFRESH_MS);
        return () => clearInterval(interval);
    }, [fetchNews]);

    useEffect(() => {
        const tick = setInterval(() => setNow(Date.now()), 15000);
        return () => clearInterval(tick);
    }, []);

    const changeSource = (value) => {
        setArticles([]);
        setSelectedTheme(null);
        setSource(value);
    };

    const changeTheme = (value) => {
        setArticles([]);
        setSelectedTheme(value);
    };

    const filtered = selectedCountry ? articles.filter(a => matchesCountry(a, selectedCountry)) : articles;
    const updated = lastUpdate ? timeAgo(lastUpdate, now) : null;

    let status;
    if (failed) {
        status = <span className="flex items-center gap-1.5 text-danger"><span aria-hidden="true" className="size-1.5 rounded-full bg-danger" />Update failed</span>;
    } else if (loading && !lastUpdate) {
        status = <span className="flex items-center gap-1.5"><Spinner className="size-3" />Connecting</span>;
    } else {
        status = (
            <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                Live · updated <span className="tabular">{updated === "now" ? "just now" : `${updated} ago`}</span>
            </span>
        );
    }

    let body;
    if (failed && articles.length === 0) {
        body = (
            <EmptyState
                title="Unable to load the news"
                body="The ThirdEye API did not answer. Check your connection, then try again."
                action={<Button icon={RotateCw} onClick={fetchNews}>Try again</Button>}
            />
        );
    } else if (loading && articles.length === 0) {
        body = <EmptyState busy title={gdelt ? "Loading GDELT articles" : "Loading the news"} />;
    } else if (filtered.length === 0) {
        body = selectedCountry ? (
            <EmptyState
                title={`No articles mention ${selectedCountry}`}
                body="Pick another country on the map, or show every article."
                action={<Button icon={X} onClick={onClearCountry}>Show every article</Button>}
            />
        ) : (
            <EmptyState title="No articles yet" body="New articles show up here as soon as they are published." />
        );
    } else {
        body = (
            <ul className="divide-y divide-line">
                {filtered.map((article, i) => (
                    <ArticleRow key={article.id ?? i} article={article} gdelt={gdelt} now={now} />
                ))}
            </ul>
        );
    }

    return (
        <div className="flex h-full flex-col overflow-hidden bg-canvas">
            <div className="flex shrink-0 flex-col gap-3 border-b border-line px-4 pt-3 pb-3">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-body font-semibold text-fg">News</h2>
                    <div className="flex items-center gap-2 text-caption text-fg-subtle">
                        <span role="status" className="sr-only">{failed ? "Unable to update the news" : ""}</span>
                        {status}
                        {failed && articles.length > 0 ? (
                            <button type="button" onClick={fetchNews} className="press rounded-md px-1.5 py-0.5 font-medium text-fg hover:bg-hover">
                                Retry
                            </button>
                        ) : null}
                    </div>
                </div>
                <div className="relative flex flex-wrap items-center gap-2">
                    <Segmented label="Source" options={SOURCES} value={source} onChange={changeSource} />
                    <GDELTHelp />
                    {gdelt ? (
                        <div className="ms-auto min-w-0">
                            <ThemeSelect value={selectedTheme} onChange={changeTheme} />
                        </div>
                    ) : null}
                </div>
            </div>

            <div className="relative min-h-0 flex-1 overflow-y-auto scrollbar-thin" aria-busy={loading || undefined}>
                {body}
            </div>

            <div className="flex shrink-0 items-center justify-between border-t border-line px-4 py-2 text-caption text-fg-subtle">
                <span className="tabular">
                    {selectedCountry && filtered.length !== articles.length
                        ? `${filtered.length} of ${articles.length} articles`
                        : `${articles.length} ${articles.length === 1 ? "article" : "articles"}`}
                </span>
                <span className="flex items-center gap-1.5">
                    {loading && lastUpdate ? <Spinner className="size-3" /> : null}
                    Refreshes every 2 min
                </span>
            </div>
        </div>
    );
}
