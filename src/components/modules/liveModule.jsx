import { Tv } from "lucide-react";
import StreamWall from "./streamWall.jsx";

const CHANNELS = [
    { id: "france24",  label: "France 24",  flag: "🇫🇷", videoId: "l8PMl7tUDIE" },
    { id: "skynews",   label: "Sky News",   flag: "🇬🇧", videoId: "YDvsBbKfLPA" },
    { id: "bloomberg", label: "Bloomberg",  flag: "🇺🇸", videoId: "iEpJwprxDdk" },
    { id: "dw",        label: "DW News",    flag: "🇩🇪", videoId: "LuKwFajn37U" },
    { id: "aljazeera", label: "Al Jazeera", flag: "🇶🇦", videoId: "gCNeDWCI0vo" },
    { id: "euronews",  label: "Euronews",   flag: "🇪🇺", videoId: "pykpO5kQJ98" },
];

export default function LiveModule({ onClose }) {
    return (
        <StreamWall
            title="Live TV"
            icon={Tv}
            streams={CHANNELS}
            badgeLabel="On air"
            defaultRect={{ x: 64, y: 12, width: 640, height: 400 }}
            onClose={onClose}
        />
    );
}
