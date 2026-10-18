import { useId, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import GDELTHelp from "./gdeltHelp.jsx";
import LiveBadge from "./ui/liveBadge.jsx";
import IconButton from "./ui/iconButton.jsx";
import { EmptyState, ErrorState, LoadingState } from "./ui/stateMessage.jsx";
import { usePolling } from "../hooks/usePolling.js";
import { useNow } from "../hooks/useNow.js";
import { getJSON } from "../utils/api.js";
import { formatDateTime, timeAgo } from "../utils/format.js";
import { mentionsCountry } from "../utils/countryMatch.js";
import { COUNTRY_NAMES } from "../utils/world.js";

const REFRESH_MS = 2 * 60 * 1000;
const LIMIT = 500;

const FEEDS = [
    { id: "wire",  label: "Wire" },
    { id: "gdelt", label: "GDELT" },
];

const GDELT_THEMES = [
    { value: "WAR",           label: "War" },
    { value: "TERROR",        label: "Terror" },
    { value: "ATTACK",        label: "Attack" },
    { value: "KILLING",       label: "Killing" },
    { value: "ARMEDCONFLICT", label: "Armed conflict" },
    { value: "SEIGE",         label: "Siege" },
    { value: "BLOCKADE",      label: "Blockade" },
    { value: "WMD",           label: "WMD" },
    { value: "DRONES",        label: "Drones" },
];

const COUNTRY_SET = new Set(COUNTRY_NAMES);

function newsPath(feed, theme) {
    if (feed === "wire") return `/news/feed?limit=${LIMIT}`;
    return `/news/gdelt?limit=${LIMIT}${theme ? `&theme=${theme}` : ""}`;
}

function toneClass(tone) {
    if (tone <= -4) return "text-danger";
    if (tone <= -1) return "text-accent";
    return "text-signal";
}

function Segmented({ label, options, value, onChange }) {
    return (
        <div role="group" aria-label={label} className="grid grid-cols-2 gap-1 rounded-lg bg-canvas p-1">
            {options.map(o => (
                <button
                    key={o.id}
                    type="button"
                    aria-pressed={value === o.id}
                    onClick={() => onChange(o.id)}
                    className={`rounded-md px-3 py-1 text-sm font-medium transition-colors duration-150 ${value === o.id
                        ? "bg-elevated text-fg shadow-sm"
                        : "text-fg-muted hover:text-fg"}`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

function CountryFilter({ value, onChange }) {
    const listId = useId();
    const inputId = useId();
    const [draft, setDraft] = useState(value ?? "");
    const [synced, setSynced] = useState(value);

    if (value !== synced) {
        setSynced(value);
        setDraft(value ?? "");
    }

    const onInput = (next) => {
        setDraft(next);
        if (!next) onChange(null);
        else if (COUNTRY_SET.has(next)) onChange(next);
    };

    return (
        <div className="relative min-w-0 flex-1">
            <label htmlFor={inputId} className="sr-only">Filter by country</label>
            <Search size={14} strokeWidth={1.75} className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
            <input
                id={inputId}
                type="search"
                list={listId}
                value={draft}
                onChange={(e) => onInput(e.target.value)}
                placeholder="Country, e.g. Ukraine"
                autoComplete="off"
                className={`h-8 w-full rounded-md border bg-canvas ps-8 pe-8 text-base text-fg placeholder:text-fg-subtle sm:text-sm [&::-webkit-search-cancel-button]:hidden ${value ? "border-accent/60" : "border-line"}`}
            />
            <datalist id={listId}>
                {COUNTRY_NAMES.map(name => <option key={name} value={name} />)}
            </datalist>
            {value && (
                <IconButton
                    label={`Clear country filter (${value})`}
                    icon={X}
                    iconSize={14}
                    onClick={() => onInput("")}
                    className="absolute end-0 top-0"
                />
            )}
        </div>
    );
}

function ArticleRow({ article, isGdelt, now }) {
    const source = article.source || "Unknown source";
    return (
        <li>
            <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block border-b border-line px-4 py-3 transition-colors duration-150 hover:bg-white/[0.03] focus-visible:-outline-offset-2"
            >
                <div className="mb-1 flex items-center gap-2 text-xs">
                    <span className={`min-w-0 truncate font-medium uppercase tracking-wide ${isGdelt ? "text-signal" : "text-accent"}`} title={source}>
                        {source}
                    </span>
                    {isGdelt && article.avg_tone != null && (
                        <span
                            className={`shrink-0 font-mono tabular-nums ${toneClass(article.avg_tone)}`}
                            title="Average tone. Negative values indicate hostile coverage."
                        >
                            Tone {article.avg_tone > 0 ? "+" : ""}{article.avg_tone.toFixed(1)}
                        </span>
                    )}
                    {article.published_at && (
                        <time
                            dateTime={article.published_at}
                            title={formatDateTime(article.published_at)}
                            className="ms-auto shrink-0 font-mono text-fg-subtle tabular-nums"
                        >
                            {timeAgo(article.published_at, now)}
                        </time>
                    )}
                </div>
                <p className="text-sm leading-snug font-medium text-pretty text-fg">{article.title}</p>
            </a>
        </li>
    );
}

export default function NewsTracker({ selectedCountry, onCountryChange }) {
    const [feed, setFeed] = useState("wire");
    const [theme, setTheme] = useState("");
    const themeId = useId();
    const now = useNow(15000);
    const isGdelt = feed === "gdelt";
    const path = newsPath(feed, isGdelt ? theme : "");

    const news = usePolling(path, signal => getJSON(path, { signal }), { interval: REFRESH_MS });
    const articles = useMemo(() => (Array.isArray(news.data) ? news.data : []), [news.data]);
    const visible = useMemo(
        () => articles.filter(a => mentionsCountry(`${a.title} ${a.description ?? ""}`, selectedCountry)),
        [articles, selectedCountry],
    );

    let body;
    if (news.loading) {
        body = <LoadingState label={isGdelt ? "Loading GDELT articles…" : "Loading headlines…"} />;
    } else if (news.error && !articles.length) {
        body = <ErrorState title="Unable to load the news feed" onRetry={news.retry} />;
    } else if (!visible.length) {
        body = selectedCountry ? (
            <EmptyState
                title={`No articles mention ${selectedCountry}`}
                description="Try another country or clear the filter to see every headline."
                action={
                    <button type="button" onClick={() => onCountryChange(null)} className="rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg hover:bg-white/5">
                        Clear country filter
                    </button>
                }
            />
        ) : (
            <EmptyState title="No articles yet" description="New headlines appear here as soon as the feed updates." />
        );
    } else {
        body = (
            <ul aria-label="Articles">
                {visible.map((article, i) => (
                    <ArticleRow key={article.id ?? i} article={article} isGdelt={isGdelt} now={now} />
                ))}
            </ul>
        );
    }

    return (
        <section aria-labelledby="news-title" className="flex h-full min-h-0 flex-col bg-surface">
            <div className="flex shrink-0 flex-col gap-3 border-b border-line p-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                        <h2 id="news-title" className="font-display text-base font-semibold uppercase tracking-wider text-fg">
                            News
                        </h2>
                        <LiveBadge tone={isGdelt ? "signal" : "live"} />
                    </div>
                    <GDELTHelp />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Segmented label="Source" options={FEEDS} value={feed} onChange={setFeed} />
                    {isGdelt && (
                        <>
                            <label htmlFor={themeId} className="sr-only">Theme</label>
                            <select
                                id={themeId}
                                value={theme}
                                onChange={(e) => setTheme(e.target.value)}
                                className="h-8 rounded-md border border-line bg-canvas px-2 text-base text-fg sm:text-sm"
                            >
                                <option value="">All themes</option>
                                {GDELT_THEMES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                        </>
                    )}
                </div>
                <CountryFilter value={selectedCountry} onChange={onCountryChange} />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin">{body}</div>

            <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-fg-subtle">
                <span className="tabular-nums">
                    {selectedCountry ? `${visible.length} of ${articles.length}` : articles.length} articles
                </span>
                <span aria-live="polite">
                    {news.error && articles.length
                        ? <span className="text-danger">Refresh failed, showing cached results</span>
                        : news.updatedAt ? `Updated ${timeAgo(news.updatedAt, now)} · every 2 min` : "Connecting…"}
                </span>
            </footer>
        </section>
    );
}
