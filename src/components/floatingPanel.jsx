import { useId, useRef, useState } from "react";
import { Maximize2, Minimize2, X } from "lucide-react";
import { IconButton } from "./ui.jsx";

const MARGIN = 8;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), Math.max(min, max));
}

export default function FloatingPanel({
    title,
    icon: Icon,
    status,
    tools,
    onClose,
    defaultPos = { x: 64, y: 12 },
    defaultSize,
    minSize,
    expandedSize,
    children,
}) {
    const titleId = useId();
    const [pos, setPos] = useState(defaultPos);
    const [size, setSize] = useState(defaultSize);
    const [expanded, setExpanded] = useState(false);
    const gesture = useRef(null);

    const current = expanded ? expandedSize : size;

    const onPointerDown = (e) => {
        const kind = e.currentTarget.dataset.gesture;
        if (e.button !== 0) return;
        if (kind === "move" && e.target.closest("button, input, select, a")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        gesture.current = { kind, x: e.clientX, y: e.clientY, pos, size };
    };

    const onPointerMove = (e) => {
        const g = gesture.current;
        if (!g) return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        const parent = e.currentTarget.closest("[data-panel]").offsetParent;
        const bounds = parent?.getBoundingClientRect() ?? { width: window.innerWidth, height: window.innerHeight };
        if (g.kind === "move") {
            setPos({
                x: clamp(g.pos.x + dx, MARGIN, bounds.width - 120),
                y: clamp(g.pos.y + dy, MARGIN, bounds.height - 48),
            });
        } else {
            setSize({
                width: Math.max(minSize.width, g.size.width + dx),
                height: Math.max(minSize.height, g.size.height + dy),
            });
        }
    };

    const endGesture = () => {
        gesture.current = null;
    };

    const gestureHandlers = { onPointerDown, onPointerMove, onPointerUp: endGesture, onPointerCancel: endGesture };

    return (
        <section
            data-panel
            aria-labelledby={titleId}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            className="rise absolute z-40 flex max-h-[calc(100%-16px)] max-w-[calc(100%-16px)] flex-col overflow-hidden rounded-xl bg-surface shadow-overlay"
            style={{ left: pos.x, top: pos.y, width: current.width, height: current.height }}
        >
            <header
                data-gesture="move"
                {...gestureHandlers}
                className="flex h-11 shrink-0 cursor-grab touch-none items-center gap-2 border-b border-line ps-3 pe-2 active:cursor-grabbing"
            >
                {Icon ? <Icon aria-hidden="true" className="size-4 shrink-0 text-fg-muted" strokeWidth={1.75} /> : null}
                <h2 id={titleId} className="text-ui font-semibold text-fg select-none">
                    {title}
                </h2>
                {status}
                <div className="ms-auto flex min-w-0 items-center gap-1">
                    {tools}
                    {expandedSize ? (
                        <IconButton label={expanded ? "Restore size" : "Enlarge"} onClick={() => setExpanded((v) => !v)}>
                            {expanded ? (
                                <Minimize2 aria-hidden="true" className="size-3.5" strokeWidth={2} />
                            ) : (
                                <Maximize2 aria-hidden="true" className="size-3.5" strokeWidth={2} />
                            )}
                        </IconButton>
                    ) : null}
                    <IconButton label="Close" onClick={onClose}>
                        <X aria-hidden="true" className="size-4" strokeWidth={2} />
                    </IconButton>
                </div>
            </header>
            <div className="relative min-h-0 flex-1">{children}</div>
            {minSize && !expanded ? (
                <div
                    aria-hidden="true"
                    data-gesture="resize"
                    {...gestureHandlers}
                    className="absolute right-0 bottom-0 z-10 size-4 cursor-se-resize touch-none"
                >
                    <svg viewBox="0 0 16 16" className="size-full text-fg-subtle">
                        <path d="M14 7 7 14M14 11l-3 3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" fill="none" />
                    </svg>
                </div>
            ) : null}
        </section>
    );
}
