import { useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";

export default function GDELTHelp() {
    const [open, setOpen] = useState(false);
    const box = useRef(null);
    const panelId = useId();

    useEffect(() => {
        if (!open) return;
        const onPointer = (e) => !box.current?.contains(e.target) && setOpen(false);
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <div ref={box}>
            <button
                type="button"
                aria-label="About the sources"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((v) => !v)}
                className="press grid size-7 place-items-center rounded-lg text-fg-subtle hover:bg-hover hover:text-fg"
            >
                <Info aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
            <div
                id={panelId}
                hidden={!open}
                className="rise absolute inset-x-0 top-full z-50 mt-2 rounded-xl bg-raised p-3 text-ui text-pretty text-fg-muted shadow-overlay"
            >
                <p>
                    <b className="font-semibold text-fg">Press</b> Curated news from major press agencies, refreshed every 2 minutes.
                </p>
                <p className="mt-2">
                    <b className="font-semibold text-fg">GDELT</b> The global event database, refreshed every 15 minutes. Articles are kept
                    when they match tension themes such as war, conflict or attacks, and come with their average tone, from −10 (hostile)
                    to +10 (positive).
                </p>
            </div>
        </div>
    );
}
