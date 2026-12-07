import { useState } from "react";
import { ArrowLeft, Tv } from "lucide-react";
import FloatingPanel from "../floatingPanel.jsx";
import { autoplayParam } from "../../utils/media.js";

const CHANNELS = [
    { id: "france24", label: "France 24", channelId: "UCQfwfsi5VrQ8yKZ-UWmAEFg" },
    { id: "skynews", label: "Sky News", videoId: "AI-_5-9_pdU" },
    { id: "bloomberg", label: "Bloomberg", channelId: "UCIALMKvObZNtJ6AmdCLP7Lg" },
    { id: "dw", label: "DW News", channelId: "UCknLrEdhRCp1aegoMqRaCZg" },
    { id: "aljazeera", label: "Al Jazeera", channelId: "UCNye-wNBqNL5ZzHSJj3l8Bg" },
    { id: "euronews", label: "Euronews", channelId: "UCSrZ3UV4jOidv8ppoVuvW9Q" },
];

// YouTube's "current live" embed fails on channels running several lives at once (Sky News): those keep a fixed video.
function liveEmbed(channel, params) {
    if (channel.videoId) return `https://www.youtube.com/embed/${channel.videoId}?${params}`;
    return `https://www.youtube.com/embed/live_stream?channel=${channel.channelId}&${params}`;
}

export default function LiveModule({ onClose }) {
    const [focused, setFocused] = useState(null);
    const channel = CHANNELS.find((c) => c.id === focused);

    return (
        <FloatingPanel
            title={channel ? channel.label : "Live TV"}
            icon={channel ? null : Tv}
            tools={
                channel ? (
                    <button
                        type="button"
                        onClick={() => setFocused(null)}
                        className="press flex h-7 items-center gap-1.5 rounded-lg px-2 text-ui font-medium text-fg-muted hover:bg-hover hover:text-fg"
                    >
                        <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={2} />
                        All channels
                    </button>
                ) : null
            }
            onClose={onClose}
            defaultSize={{ width: 640, height: 420 }}
            minSize={{ width: 420, height: 300 }}
            expandedSize={{ width: 960, height: 620 }}
        >
            {channel ? (
                <iframe
                    title={`${channel.label}, live`}
                    src={liveEmbed(channel, "autoplay=1&mute=0")}
                    className="size-full bg-black"
                    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                />
            ) : (
                <ul className="grid size-full grid-cols-2 grid-rows-3 gap-1 p-1 sm:grid-cols-3 sm:grid-rows-2">
                    {CHANNELS.map((c) => (
                        <li key={c.id} className="relative overflow-hidden rounded-lg bg-black outline-1 -outline-offset-1 outline-ink/10">
                            <iframe
                                title={`${c.label} preview`}
                                tabIndex={-1}
                                src={liveEmbed(c, `${autoplayParam()}&mute=1&controls=0`)}
                                className="pointer-events-none size-full"
                                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                            />
                            <button
                                type="button"
                                onClick={() => setFocused(c.id)}
                                className="group absolute inset-0 flex items-end bg-linear-to-t from-black/80 via-transparent to-transparent p-2 text-start outline-offset-[-2px]"
                            >
                                <span className="text-ui font-medium text-fg">{c.label}</span>
                                <span className="ms-auto rounded-md bg-black/60 px-1.5 py-0.5 text-caption text-fg-muted opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                                    Watch with sound
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </FloatingPanel>
    );
}
