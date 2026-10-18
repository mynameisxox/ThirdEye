import { AlertTriangle, RotateCw } from "lucide-react";

export function LoadingState({ label }) {
    return (
        <div role="status" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-sm text-fg-muted">
            <span className="size-5 rounded-full border-2 border-line-strong border-t-accent motion-safe:animate-spin" aria-hidden="true" />
            {label}
        </div>
    );
}

export function EmptyState({ title, description, action }) {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-1 p-6 text-center">
            <p className="text-sm font-medium text-fg">{title}</p>
            {description && <p className="max-w-64 text-sm text-pretty text-fg-muted">{description}</p>}
            {action && <div className="mt-3">{action}</div>}
        </div>
    );
}

export function ErrorState({ title, description = "Check your connection and try again.", onRetry }) {
    return (
        <div role="alert" className="flex h-full flex-col items-center justify-center gap-1 p-6 text-center">
            <AlertTriangle size={20} strokeWidth={1.75} className="mb-1 text-danger" aria-hidden="true" />
            <p className="text-sm font-medium text-fg">{title}</p>
            <p className="max-w-64 text-sm text-pretty text-fg-muted">{description}</p>
            {onRetry && (
                <button type="button" onClick={onRetry} className="mt-3 inline-flex items-center gap-2 rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg transition-colors duration-150 hover:bg-white/5">
                    <RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />
                    Try again
                </button>
            )}
        </div>
    );
}
