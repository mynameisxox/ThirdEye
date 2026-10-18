import { Video } from "lucide-react";
import StreamWall from "./streamWall.jsx";

const CAMERAS = [
    { id: "ukraine1",                            label: "Ukraine",     location: "Donetsk, Sumy, Kyiv, Kharkiv",                                    country: "Ukraine", flag: "🇺🇦",       videoId: "V_0az0lQ6Ww" },
    { id: "middleeast-iran-israel-syria",        label: "Middle East", location: "Iran, Israel, Syria",                                             country: "Iran",    flag: "🇮🇷 🇮🇱 🇸🇾", videoId: "gmtlJ_m2r5A" },
    { id: "ukraine2",                            label: "Ukraine",     location: "Kharkiv, Donetsk, Kyiv, Sumy",                                    country: "Ukraine", flag: "🇺🇦",       videoId: "11mdFpvFvqU" },
    { id: "middleeast-lebanon-israel-jerusalem", label: "Middle East", location: "Tel Aviv",                                                        country: "Israel",  flag: "🇱🇧 🇮🇱",    videoId: "JkPGuFsbk94" },
    { id: "ukraine3",                            label: "Ukraine",     location: "Kyiv, Odesa, Kharkiv, Kramatorsk, Sloviansk, Donetsk, Dnipro",    country: "Ukraine", flag: "🇺🇦",       videoId: "e2gC37ILQmk" },
    { id: "middleeast-iran-israel-lebanon",      label: "Middle East", location: "Iran, Israel, Lebanon",                                           country: "Lebanon", flag: "🇱🇧 🇮🇷 🇮🇱", videoId: "4E-iFtUM2kk" },
];

export default function CameraModule({ onClose }) {
    return (
        <StreamWall
            title="World cams"
            icon={Video}
            iconClassName="text-signal"
            streams={CAMERAS}
            searchable
            badgeLabel="Live"
            defaultRect={{ x: 64, y: 12, width: 680, height: 480 }}
            onClose={onClose}
        />
    );
}
