import { useEffect, useId, useRef, useState } from "react";
import { HelpCircle } from "lucide-react";
import IconButton from "./ui/iconButton.jsx";

export default function GDELTHelp() {
    const [open, setOpen] = useState(false);
    const popoverId = useId();
    const rootRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e) => {
            if (!rootRef.current?.contains(e.target)) setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    return (
        <div ref={rootRef} className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
            <IconButton
                label="About the news sources"
                icon={HelpCircle}
                aria-expanded={open}
                aria-controls={popoverId}
                onClick={() => setOpen(v => !v)}
            />
            {open && (
                <div
                    id={popoverId}
                    role="region"
                    aria-label="About the news sources"
                    className="absolute end-0 top-10 z-50 w-72 rounded-lg border border-line bg-elevated p-3 text-sm shadow-2xl shadow-black/60"
                >
                    <p className="text-pretty text-fg-muted">
                        <strong className="font-medium text-fg">Wire</strong> aggregates headlines from 50+ international outlets, refreshed every 2 minutes.
                    </p>
                    <p className="mt-2 text-pretty text-fg-muted">
                        <strong className="font-medium text-fg">GDELT</strong> lists articles from the GDELT Project, refreshed every 15 minutes and filtered for geopolitical tension themes such as war, conflict and attacks. Each article carries its average tone: the more negative, the more hostile the coverage.
                    </p>
                </div>
            )}
        </div>
    );
}
