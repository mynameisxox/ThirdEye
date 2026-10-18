import { useEffect, useId, useRef, useState } from "react";
import { GripHorizontal, Maximize2, Minimize2, X } from "lucide-react";
import IconButton from "./iconButton.jsx";

const MARGIN = 8;
const KEY_STEP = 16;
const ARROWS = {
    ArrowLeft:  [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp:    [0, -1],
    ArrowDown:  [0, 1],
};

function clampRect(rect, bounds, minSize) {
    const width = Math.min(Math.max(rect.width, minSize.width), bounds.width - MARGIN * 2);
    const height = Math.min(Math.max(rect.height, minSize.height), bounds.height - MARGIN * 2);
    return {
        width,
        height,
        x: Math.min(Math.max(rect.x, MARGIN), bounds.width - width - MARGIN),
        y: Math.min(Math.max(rect.y, MARGIN), bounds.height - height - MARGIN),
    };
}

function isInteractive(target) {
    if (target.closest("[data-drag-handle]")) return false;
    return Boolean(target.closest("button, input, select, a"));
}

export default function FloatingPanel({
    title,
    icon: Icon,
    iconClassName = "text-accent",
    badge,
    actions,
    onClose,
    defaultRect,
    minSize = { width: 320, height: 240 },
    resizable = true,
    children,
}) {
    const titleId = useId();
    const panelRef = useRef(null);
    const gesture = useRef(null);
    const [bounds, setBounds] = useState(null);
    const [rect, setRect] = useState(defaultRect);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        const parent = panelRef.current?.offsetParent;
        if (!parent) return;
        const observer = new ResizeObserver(([entry]) => {
            setBounds({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(parent);
        return () => observer.disconnect();
    }, []);

    const measured = bounds !== null;
    useEffect(() => {
        if (measured) panelRef.current.focus({ preventScroll: true });
    }, [measured]);

    const current = !bounds
        ? rect
        : expanded
            ? { x: MARGIN, y: MARGIN, width: bounds.width - MARGIN * 2, height: bounds.height - MARGIN * 2 }
            : clampRect(rect, bounds, minSize);

    const update = (next) => setRect(bounds ? clampRect(next, bounds, minSize) : next);

    const startGesture = (mode) => (e) => {
        if (e.button !== 0 || (mode === "move" && (expanded || isInteractive(e.target)))) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        gesture.current = { mode, x: e.clientX, y: e.clientY, rect: current };
    };

    const onPointerMove = (e) => {
        const g = gesture.current;
        if (!g) return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        update(g.mode === "move"
            ? { ...g.rect, x: g.rect.x + dx, y: g.rect.y + dy }
            : { ...g.rect, width: g.rect.width + dx, height: g.rect.height + dy });
    };

    const endGesture = () => {
        gesture.current = null;
    };

    const onArrowKey = (mode) => (e) => {
        const direction = ARROWS[e.key];
        if (!direction || expanded) return;
        e.preventDefault();
        const step = e.shiftKey ? KEY_STEP * 4 : KEY_STEP;
        const [dx, dy] = direction.map(d => d * step);
        update(mode === "move"
            ? { ...current, x: current.x + dx, y: current.y + dy }
            : { ...current, width: current.width + dx, height: current.height + dy });
    };

    const onKeyDown = (e) => {
        if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
        }
    };

    return (
        <section
            ref={panelRef}
            role="dialog"
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            className="absolute z-40 flex flex-col overflow-hidden rounded-xl border border-line bg-surface/95 shadow-2xl shadow-black/60 backdrop-blur-xl focus-visible:outline-none"
            style={{
                left: current.x,
                top: current.y,
                width: current.width,
                height: current.height,
                visibility: bounds ? "visible" : "hidden",
            }}
        >
            <header
                onPointerDown={startGesture("move")}
                onPointerMove={onPointerMove}
                onPointerUp={endGesture}
                onPointerCancel={endGesture}
                className={`flex shrink-0 touch-none select-none items-center gap-2 border-b border-line py-1.5 ps-1.5 pe-1.5 ${expanded ? "" : "cursor-grab active:cursor-grabbing"}`}
            >
                <IconButton
                    label="Move panel (arrow keys)"
                    icon={GripHorizontal}
                    iconSize={14}
                    onKeyDown={onArrowKey("move")}
                    disabled={expanded}
                    data-drag-handle
                    className="cursor-grab text-fg-subtle disabled:opacity-40"
                />
                {Icon && <Icon size={15} strokeWidth={1.75} className={iconClassName} aria-hidden="true" />}
                <h2 id={titleId} className="font-display text-sm font-semibold uppercase tracking-wider text-fg">
                    {title}
                </h2>
                {badge}
                <div className="ms-auto flex items-center gap-1">
                    {actions}
                    <IconButton
                        label={expanded ? "Restore panel size" : "Expand panel"}
                        icon={expanded ? Minimize2 : Maximize2}
                        iconSize={14}
                        onClick={() => setExpanded(v => !v)}
                    />
                    <IconButton label="Close panel" icon={X} onClick={onClose} />
                </div>
            </header>

            <div className="min-h-0 flex-1">{measured && children}</div>

            {resizable && !expanded && (
                <button
                    type="button"
                    aria-label="Resize panel (arrow keys)"
                    title="Resize panel"
                    onPointerDown={startGesture("resize")}
                    onPointerMove={onPointerMove}
                    onPointerUp={endGesture}
                    onPointerCancel={endGesture}
                    onKeyDown={onArrowKey("resize")}
                    className="absolute end-0 bottom-0 flex size-6 touch-none cursor-se-resize items-end justify-end p-1 text-fg-subtle hover:text-fg"
                >
                    <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true">
                        <path d="M1 9 9 1M5 9l4-4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                    </svg>
                </button>
            )}
        </section>
    );
}
