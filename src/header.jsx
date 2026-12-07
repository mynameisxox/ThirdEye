import { useEffect, useState } from "react";
import { ChevronRight, MapPin, X } from "lucide-react";
import { IconButton } from "./components/ui.jsx";

function Clock() {
    const [time, setTime] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <time dateTime={time.toISOString()} className="tabular text-fg-muted">
            {time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </time>
    );
}

export default function Header({ selectedCountry, onClearCountry }) {
    return (
        <header className="z-50 flex h-12 shrink-0 items-center gap-3 border-b border-line bg-canvas ps-4 pe-3">
            <div className="flex shrink-0 items-center gap-2">
                <img src="/ORAwhite.svg" alt="" className="size-5" />
                <h1 className="text-ui font-bold text-fg">ThirdEye</h1>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-1">
                {selectedCountry ? (
                    <>
                        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-fg-subtle" strokeWidth={2} />
                        <span className="flex h-7 min-w-0 items-center gap-1.5 rounded-lg ps-2 text-ui font-medium text-fg">
                            <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-fg-muted" strokeWidth={1.75} />
                            <span className="truncate" title={selectedCountry}>{selectedCountry}</span>
                        </span>
                        <IconButton label={`Clear ${selectedCountry}`} onClick={onClearCountry} className="size-6 rounded-md">
                            <X aria-hidden="true" className="size-3.5" strokeWidth={2} />
                        </IconButton>
                    </>
                ) : (
                    <span className="hidden truncate text-caption text-fg-subtle sm:inline">Select a country on the map to filter the news</span>
                )}
            </div>
            <div className="flex shrink-0 items-center text-caption">
                <Clock />
            </div>
        </header>
    );
}
