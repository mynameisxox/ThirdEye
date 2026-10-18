import { useId, useState } from "react";
import { ArrowLeft, MonitorPlay, Search } from "lucide-react";
import FloatingPanel from "../ui/floatingPanel.jsx";
import LiveBadge from "../ui/liveBadge.jsx";
import { EmptyState } from "../ui/stateMessage.jsx";

const embedUrl = (id, params) => `https://www.youtube-nocookie.com/embed/${id}?${new URLSearchParams(params)}`;
const thumbnailUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

function matches(stream, query) {
    const q = query.trim().toLowerCase();
    return !q || [stream.label, stream.location, stream.country].some(v => v?.toLowerCase().includes(q));
}

function StreamTile({ stream, preview, onSelect }) {
    return (
        <li className="relative overflow-hidden rounded-lg bg-canvas">
            <button
                type="button"
                onClick={() => onSelect(stream.id)}
                aria-label={`Watch ${stream.label}${stream.location ? `, ${stream.location}` : ""}`}
                className="group block aspect-video w-full focus-visible:-outline-offset-2"
            >
                {preview ? (
                    <iframe
                        src={embedUrl(stream.videoId, { autoplay: 1, mute: 1, controls: 0 })}
                        title={stream.label}
                        tabIndex={-1}
                        className="pointer-events-none size-full"
                        allow="autoplay; encrypted-media"
                    />
                ) : (
                    <img
                        src={thumbnailUrl(stream.videoId)}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover opacity-80 outline outline-1 -outline-offset-1 outline-white/10 transition-opacity duration-150 group-hover:opacity-100"
                    />
                )}
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-linear-to-t from-black/90 to-transparent px-2.5 pt-6 pb-2 text-start">
                    <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-fg" title={stream.label}>
                            {stream.flag} {stream.label}
                        </span>
                        {stream.location && (
                            <span className="block truncate text-xs text-fg-muted" title={stream.location}>{stream.location}</span>
                        )}
                    </span>
                    <MonitorPlay size={16} strokeWidth={1.75} className="shrink-0 text-fg-muted group-hover:text-fg" aria-hidden="true" />
                </span>
            </button>
        </li>
    );
}

export default function StreamWall({ title, icon, iconClassName, streams, searchable, badgeLabel, defaultRect, onClose }) {
    const [focusedId, setFocusedId] = useState(null);
    const [preview, setPreview] = useState(false);
    const [query, setQuery] = useState("");
    const searchId = useId();

    const focused = streams.find(s => s.id === focusedId);
    const visible = streams.filter(s => matches(s, query));

    const actions = focused ? (
        <button
            type="button"
            onClick={() => setFocusedId(null)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-fg-muted hover:bg-white/5 hover:text-fg"
        >
            <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
            All streams
        </button>
    ) : (
        <label className="hidden h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-fg-muted hover:text-fg sm:inline-flex">
            <input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} className="accent-accent" />
            Live previews
        </label>
    );

    return (
        <FloatingPanel
            title={title}
            icon={icon}
            iconClassName={iconClassName}
            badge={<LiveBadge label={badgeLabel} />}
            actions={actions}
            onClose={onClose}
            defaultRect={defaultRect}
            minSize={{ width: 360, height: 280 }}
        >
            {focused ? (
                <div className="relative size-full bg-black">
                    <iframe
                        key={focused.id}
                        src={embedUrl(focused.videoId, { autoplay: 1 })}
                        title={`${focused.label} live stream`}
                        className="size-full"
                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>
            ) : (
                <div className="flex h-full flex-col">
                    {searchable && (
                        <div className="relative shrink-0 border-b border-line p-2">
                            <label htmlFor={searchId} className="sr-only">Search streams</label>
                            <Search size={14} strokeWidth={1.75} className="pointer-events-none absolute start-4.5 top-1/2 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
                            <input
                                id={searchId}
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Country or city, e.g. Kyiv"
                                className="h-8 w-full rounded-md border border-line bg-canvas ps-8 pe-2 text-base text-fg placeholder:text-fg-subtle sm:text-sm"
                            />
                        </div>
                    )}
                    {visible.length ? (
                        <ul className="grid min-h-0 flex-1 auto-rows-min grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2 overflow-y-auto overscroll-contain p-2 scrollbar-thin">
                            {visible.map(stream => (
                                <StreamTile key={stream.id} stream={stream} preview={preview} onSelect={setFocusedId} />
                            ))}
                        </ul>
                    ) : (
                        <EmptyState
                            title={`No streams match “${query}”`}
                            action={
                                <button type="button" onClick={() => setQuery("")} className="rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg hover:bg-white/5">
                                    Clear search
                                </button>
                            }
                        />
                    )}
                </div>
            )}
        </FloatingPanel>
    );
}
