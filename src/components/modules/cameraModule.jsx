import { useState } from "react";
import { ArrowLeft, Cctv, Search } from "lucide-react";
import FloatingPanel from "../floatingPanel.jsx";
import { EmptyState } from "../ui.jsx";
import { autoplayParam } from "../../utils/media.js";

const CAMERAS = [
    { id: "ukraine1", label: "Ukraine", location: "Donetsk, Sumy, Kyiv, Kharkiv", country: "Ukraine", videoId: "V_0az0lQ6Ww" },
    { id: "middleeast-iran-israel-syria", label: "Middle East", location: "Iran, Israel, Syria", videoId: "gmtlJ_m2r5A" },
    { id: "ukraine2", label: "Ukraine", location: "Kharkiv, Donetsk, Kyiv, Sumy", country: "Ukraine", videoId: "11mdFpvFvqU" },
    { id: "middleeast-lebanon-israel-jerusalem", label: "Middle East", location: "Tel Aviv", country: "Israel", videoId: "JkPGuFsbk94" },
    { id: "ukraine3", label: "Ukraine", location: "Kyiv, Odesa, Kharkiv, Kramatorsk, Sloviansk, Donetsk, Dnipro", country: "Ukraine", videoId: "e2gC37ILQmk" },
    { id: "middleeast-iran-israel-lebanon", label: "Middle East", location: "Iran, Israel, Lebanon", videoId: "4E-iFtUM2kk" },
];

function matches(camera, query) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [camera.label, camera.country, camera.location].some((field) => (field || "").toLowerCase().includes(q));
}

export default function CameraModule({ onClose }) {
    const [focused, setFocused] = useState(null);
    const [query, setQuery] = useState("");
    const camera = CAMERAS.find((c) => c.id === focused);
    const visible = CAMERAS.filter((c) => matches(c, query));

    const tools = camera ? (
        <button
            type="button"
            onClick={() => setFocused(null)}
            className="press flex h-7 items-center gap-1.5 rounded-lg px-2 text-ui font-medium text-fg-muted hover:bg-hover hover:text-fg"
        >
            <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={2} />
            All cameras
        </button>
    ) : (
        <label className="relative flex min-w-0 items-center">
            <span className="sr-only">Search cameras</span>
            <Search aria-hidden="true" className="pointer-events-none absolute start-2 size-3.5 text-fg-subtle" strokeWidth={2} />
            <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ukraine, Tel Aviv…"
                className="h-7 w-44 min-w-0 rounded-lg bg-ink/[0.05] ps-7 pe-2 text-ui text-fg placeholder:text-fg-subtle focus:bg-ink/[0.08]"
            />
        </label>
    );

    return (
        <FloatingPanel
            title={camera ? camera.location : "Cameras"}
            icon={camera ? null : Cctv}
            tools={tools}
            onClose={onClose}
            defaultPos={{ x: 64, y: 40 }}
            defaultSize={{ width: 680, height: 480 }}
            minSize={{ width: 480, height: 360 }}
            expandedSize={{ width: 960, height: 640 }}
        >
            {camera ? (
                <iframe
                    title={`${camera.location}, live camera`}
                    src={`https://www.youtube.com/embed/${camera.videoId}?autoplay=1&mute=0&live=1`}
                    className="size-full bg-black"
                    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                />
            ) : visible.length === 0 ? (
                <EmptyState
                    title={`No camera matches “${query.trim()}”`}
                    body="Search by region, country or city."
                />
            ) : (
                <ul className="grid size-full auto-rows-[minmax(140px,1fr)] grid-cols-2 gap-1 overflow-y-auto p-1 scrollbar-thin md:grid-cols-3">
                    {visible.map((c) => (
                        <li key={c.id} className="relative overflow-hidden rounded-lg bg-black outline-1 -outline-offset-1 outline-ink/10">
                            <iframe
                                title={`${c.location} preview`}
                                tabIndex={-1}
                                src={`https://www.youtube.com/embed/${c.videoId}?${autoplayParam()}&mute=1&controls=0`}
                                className="pointer-events-none relative -top-[20%] h-[140%] w-full"
                                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                            />
                            <button
                                type="button"
                                onClick={() => setFocused(c.id)}
                                className="group absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/85 via-black/20 to-transparent p-2 text-start outline-offset-[-2px]"
                            >
                                <span className="line-clamp-2 text-ui font-medium text-fg" title={c.location}>{c.location}</span>
                                <span className="text-caption text-fg-muted">{c.label}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </FloatingPanel>
    );
}
